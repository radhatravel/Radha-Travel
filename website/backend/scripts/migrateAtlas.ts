import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { env } from "../src/config/env";
import {
  AuditLogModel,
  CallLogModel,
  CustomerModel,
  InvoiceModel,
  LeadModel,
  MediaAssetModel,
  MessageLogModel,
  NotificationModel,
  PackageModel,
  WhatsappBotSessionModel,
} from "../src/db/models";
import { mapPackageToBson, type PackageRecord } from "../src/services/dataStore";
import { PACKAGES_DATA } from "../../frontend/src/data/packagesData";

async function main() {
  const packagesOnly = process.argv.includes("--packages-only");
  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not configured in website/backend/.env");
  }

  await mongoose.connect(env.mongodbUri, {
    dbName: env.mongodbDbName,
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 10000,
  });

  const client = mongoose.connection.getClient();
  const admin = client.db().admin();
  const db = client.db(env.mongodbDbName);

  if (!packagesOnly) {
    // 1. Drop MongoDB Atlas sample demo DB (`sample_mflix`) if present
    const dbsBefore = await admin.listDatabases();
    for (const dbInfo of dbsBefore.databases) {
      if (dbInfo.name === "sample_mflix") {
        await client.db("sample_mflix").dropDatabase();
        console.log("[migrate] Dropped demo database: sample_mflix");
      }
    }

    // 2. Clean all legacy / demo collections in radha_travels
    const existingCols = await db.listCollections().toArray();
    const legacyOrDemoCols = [
      "customers",
      "leads",
      "calllogs",
      "messagelogs",
      "notifications",
      "mediaassets",
      "invoices",
      "auditlogs",
      "whatsappbotsessions",
      "cus",
      "led",
      "cal",
      "msg",
      "ntf",
      "med",
      "inv",
      "aud",
    ];
    for (const col of existingCols) {
      if (legacyOrDemoCols.includes(col.name)) {
        await db.collection(col.name).deleteMany({}).catch(() => {});
        if (
          [
            "customers",
            "leads",
            "calllogs",
            "messagelogs",
            "notifications",
            "mediaassets",
            "invoices",
            "auditlogs",
            "whatsappbotsessions",
          ].includes(col.name)
        ) {
          await db.collection(col.name).drop().catch(() => {});
          console.log(`[migrate] Dropped legacy collection: ${col.name}`);
        } else {
          console.log(`[migrate] Cleared demo data from collection: ${col.name}`);
        }
      }
    }
  }

  // 3. Sync optimized short-key + shard-ready indexes on all 10 collections
  const models = [
    PackageModel,
    CustomerModel,
    LeadModel,
    CallLogModel,
    MessageLogModel,
    NotificationModel,
    MediaAssetModel,
    InvoiceModel,
    AuditLogModel,
    WhatsappBotSessionModel,
  ];
  for (const Model of models) {
    await Model.syncIndexes();
  }
  console.log(`[migrate] Synced indexes across ${models.length} collections.`);

  // 4. Upsert real tour packages from PACKAGES_DATA as-is into compact `pac` collection
  const packageSlugs: string[] = [];
  for (const pkg of PACKAGES_DATA as PackageRecord[]) {
    const bson = mapPackageToBson(pkg);
    await PackageModel.findOneAndUpdate(
      { slg: pkg.slug },
      { $set: bson },
      { upsert: true, new: true }
    );
    packageSlugs.push(pkg.slug);
  }
  await PackageModel.deleteMany({ slg: { $nin: packageSlugs } });
  console.log(
    `[migrate] Seeded ${PACKAGES_DATA.length} tour packages intact into 'pac'.`
  );

  // 5. Preserve active WhatsApp bot session (no demo calls/customers/messages) in `was` & clean store.json
  if (!packagesOnly) {
    const storeFile = path.resolve(process.cwd(), "data", "store.json");
    let existingWaSessions: Array<Record<string, unknown>> = [];
    if (fs.existsSync(storeFile)) {
      try {
        const raw = JSON.parse(fs.readFileSync(storeFile, "utf8")) as {
          whatsappSessions?: Array<Record<string, unknown>>;
        };
        existingWaSessions = raw.whatsappSessions ?? [];
      } catch {
        existingWaSessions = [];
      }
    }

    for (const s of existingWaSessions) {
      if (typeof s.sessionName === "string" && s.sessionName) {
        await WhatsappBotSessionModel.findOneAndUpdate(
          { snam: s.sessionName },
          {
            $set: {
              shk: "wa-bot",
              snam: s.sessionName,
              sid: s.sessionId ?? null,
              akey: s.apiKey ?? env.openwaApiKey,
              ourl: s.openwaUrl ?? env.openwaUrl,
              whid: s.webhookId ?? null,
              wurl: s.webhookUrl ?? null,
              wevt: Array.isArray(s.webhookEvents) ? s.webhookEvents : [],
              wsec: s.webhookSecret ?? env.openwaWebhookSecret,
              sta: s.status ?? "created",
              con: s.phone ?? null,
              pnam: s.pushName ?? null,
              auto: s.autoRestart !== false,
              lcon: s.lastConnectedAt ? new Date(String(s.lastConnectedAt)) : null,
            },
          },
          { upsert: true }
        );
      }
    }

    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    fs.writeFileSync(
      storeFile,
      JSON.stringify(
        {
          packages: PACKAGES_DATA,
          customers: [],
          leads: [],
          callLogs: [],
          messageLogs: [],
          notifications: [],
          mediaAssets: [],
          invoices: [],
          whatsappSessions: existingWaSessions,
        },
        null,
        2
      ),
      "utf8"
    );
    console.log("[migrate] Cleaned local fallback store.json (kept packages + WA bot session only).");
  }

  // 6. Print final DB verification summary
  const dbsAfter = await admin.listDatabases();
  console.log(
    "FINAL_DBS:",
    JSON.stringify(
      dbsAfter.databases.map((d) => ({ name: d.name, sizeOnDisk: d.sizeOnDisk }))
    )
  );
  const colsAfter = await db.listCollections().toArray();
  for (const col of colsAfter) {
    const cnt = await db.collection(col.name).countDocuments();
    const idxs = await db.collection(col.name).indexes();
    console.log(
      `COL ${col.name}: count=${cnt}, indexes=${JSON.stringify(idxs.map((i) => i.key))}`
    );
  }
  const samplePac = await db.collection("pac").findOne({});
  console.log(
    "SAMPLE_PAC_KEYS:",
    samplePac ? Object.keys(samplePac).join(",") : "none"
  );

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[migrate] Failed:", err);
  process.exit(1);
});
