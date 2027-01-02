import mongoose, { Schema } from "mongoose";
import { env } from "../config/env";

/**
 * Radha Travels — Long-Term Optimized MongoDB Atlas Schema Architecture
 *
 * Optimization principles:
 * 1. Compact Short Field Keys (3 chars default, 4+ chars on collision) to cut
 *    per-document BSON overhead across millions of records on Atlas M0/sharded tiers:
 *      nam=name, con=contact/phone, pac=package, eml=email, cit=city, not=notes,
 *      src=source, sta=status, cat=category, rte=route, pax=passengers, dur=durationSec,
 *      bdy=body/message, err=errorMessage, typ=type, red=read, url=secureUrl, fld=folder,
 *      cap=caption, wid=width, hgt=height, byt=bytes, tok=shareToken, gst=isGst,
 *      sum=summary, sid=sessionId, shk=shardKey, crt=createdAt, upd=updatedAt
 *    Collision-safe 4-char extensions:
 *      titl, slgn, seot, seod, toci, dura, vehi, prcl, advl, tier, stop, pick,
 *      bene, excl, guid, itin, cons, pblg, tcal, mcal, lcal, prio, cnam, ccon,
 *      cbat, cbnt, clid, aqid, rtyp, invn, gstn, ints, itms, subt, cgst, sgst,
 *      igst, gtot, paid, actr, actn, modl, snam, akey, ourl, whid, wurl, wevt,
 *      wsec, pnam, auto, lcon
 * 2. Shard-Ready Keys (`shk`) + Shard-Aligned Compound Indexes on every collection.
 * 3. Independent per-document rolling 30d TTL Auto-Cleanup Indexes on high-volume
 *    logs (`cal`, `msg`, `ntf`, `aud`) + integer paise money math.
 * 4. ZERO binary images/PDFs in MongoDB.
 */

const BASE_OPTS = {
  timestamps: { createdAt: "crt", updatedAt: "upd" },
  versionKey: false,
} as const;

// 1. Packages (`pac`) — Shard key: { shk: 1, slg: 1 }
const packageTierSchema = new Schema(
  {
    lbl: { type: String, required: true },
    prc: { type: String, required: true },
    not: { type: String, default: undefined },
  },
  { _id: false }
);

const packageItinerarySchema = new Schema(
  {
    day: { type: String, required: true },
    titl: { type: String, required: true },
    pts: { type: [String], default: [] },
  },
  { _id: false }
);

const packagePickupScheduleSchema = new Schema(
  {
    lbl: { type: String, required: true },
    pts: { type: [String], default: [] },
  },
  { _id: false }
);

const packageSchema = new Schema(
  {
    shk: { type: String, required: true }, // normalized category shard bucket
    pid: { type: String, required: true }, // id
    slg: { type: String, required: true }, // slug
    titl: { type: String, required: true }, // title
    loc: { type: String, required: true }, // locationName
    slgn: { type: String, required: true }, // slogan
    seot: { type: String, required: true }, // seoTitle
    seod: { type: String, required: true }, // seoDescription
    cat: {
      type: String,
      enum: ["Pilgrim", "Konkan", "Leisure", "Monsoon Trip"],
      required: true,
    },
    from: { type: String, required: true }, // fromCity
    toci: { type: String, required: true }, // toCity
    dura: { type: String, required: true }, // duration
    vehi: { type: String, required: true }, // vehicle
    prcl: { type: String, required: true }, // priceLabel
    advl: { type: String, default: undefined }, // advanceLabel
    tier: { type: [packageTierSchema], default: [] }, // pricingTiers
    stop: { type: [String], default: [] }, // routeStops
    pick: { type: [String], default: undefined }, // pickupPoints
    psch: { type: [packagePickupScheduleSchema], default: undefined }, // pickupSchedules
    img: { type: String, required: true }, // image
    bene: { type: [String], default: [] }, // benefits
    excl: { type: [String], default: [] }, // exclusions
    guid: { type: [String], default: [] }, // guidelines
    itin: { type: [packageItinerarySchema], default: [] }, // itinerary
    cons: { type: [String], default: [] }, // contactNumbers
    pblg: { type: Boolean, default: true }, // publishedOnGrid
  },
  { ...BASE_OPTS, collection: "pac" }
);
packageSchema.index({ shk: 1, slg: 1 }, { unique: true });
packageSchema.index({ pid: 1 }, { unique: true });
packageSchema.index({ cat: 1, pblg: 1 });
packageSchema.index({ from: 1, toci: 1 });

// 2. Customers (`cus`) — Shard key: { shk: 1, con: 1 } (phone prefix bucket + unique contact)
const customerSchema = new Schema(
  {
    shk: { type: String, required: true },
    nam: { type: String, required: true, trim: true },
    con: { type: String, required: true },
    eml: { type: String, default: null },
    cit: { type: String, default: null },
    not: { type: String, default: null },
    src: { type: String, default: "CALL" },
    tcal: { type: Number, default: 0 },
    mcal: { type: Number, default: 0 },
    lcal: { type: Date, default: null },
  },
  { ...BASE_OPTS, collection: "cus" }
);
customerSchema.index({ con: 1 }, { unique: true });
customerSchema.index({ shk: 1, con: 1 });
customerSchema.index({ lcal: -1 });
customerSchema.index({ eml: 1 }, { sparse: true });

// 3. Leads (`led`) — Shard key: { shk: 1, cid: 1, crt: -1 }
const leadSchema = new Schema(
  {
    shk: { type: String, required: true },
    cid: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    titl: { type: String, required: true },
    rte: { type: String, default: null },
    pax: { type: Number, default: 1 },
    sta: { type: String, default: "NEW" },
    src: { type: String, default: "CALL_MISSED" },
    prio: { type: String, default: "HIGH" },
    not: { type: String, default: null },
  },
  { ...BASE_OPTS, collection: "led" }
);
leadSchema.index({ shk: 1, cid: 1, crt: -1 });
leadSchema.index({ sta: 1, prio: 1, crt: -1 });

// 4. CallLogs (`cal`) — Shard key: { shk: 1, occ: -1 } (YYYYMM bucket)
const callLogSchema = new Schema(
  {
    shk: { type: String, required: true },
    cid: { type: Schema.Types.ObjectId, ref: "Customer", default: null },
    con: { type: String, required: true },
    cnam: { type: String, default: null },
    ccon: { type: String, default: null },
    sta: {
      type: String,
      enum: ["MISSED", "ANSWERED", "REJECTED"],
      required: true,
    },
    src: {
      type: String,
      enum: ["MACRODROID", "CLOUD_TELEPHONY", "SIMULATOR"],
      default: "MACRODROID",
    },
    dur: { type: Number, default: 0 },
    ncb: { type: Boolean, default: false },
    cbd: { type: Boolean, default: false },
    cbat: { type: Date, default: null },
    cbnt: { type: String, default: null },
    occ: { type: Date, default: Date.now },
  },
  { ...BASE_OPTS, collection: "cal" }
);
callLogSchema.index({ shk: 1, occ: -1 });
callLogSchema.index({ con: 1, occ: -1 });
callLogSchema.index({ sta: 1, ncb: 1, cbd: 1, occ: -1 });
callLogSchema.index(
  { occ: 1 },
  { expireAfterSeconds: Math.max(1, env.callLogTtlDays) * 86400 }
);

// 5. MessageLogs (`msg`) — Shard key: { shk: 1, crt: -1 } (YYYYMM bucket)
const messageLogSchema = new Schema(
  {
    shk: { type: String, required: true },
    cid: { type: Schema.Types.ObjectId, ref: "Customer", default: null },
    clid: { type: Schema.Types.ObjectId, ref: "CallLog", default: null },
    con: { type: String, required: true },
    dir: { type: String, enum: ["OUTBOUND", "INBOUND"], default: "OUTBOUND" },
    cat: {
      type: String,
      enum: [
        "CUSTOMER_MISSED_CALL",
        "CUSTOMER_ANSWERED_CALL",
        "OWNER_MISSED_ALERT",
        "EBILL_DELIVERY",
        "MANUAL_TEST",
        "WEBHOOK_RECEIVED",
        "WEBHOOK_SENT",
      ],
      required: true,
    },
    bdy: { type: String, required: true },
    sta: {
      type: String,
      enum: ["QUEUED", "SENT", "SKIPPED_COOLDOWN", "SKIPPED_DEDUP", "FAILED"],
      default: "QUEUED",
    },
    aqid: { type: String, default: null },
    err: { type: String, default: null },
  },
  { ...BASE_OPTS, collection: "msg" }
);
messageLogSchema.index({ shk: 1, crt: -1 });
messageLogSchema.index({ con: 1, cat: 1, crt: -1 });
messageLogSchema.index({ dir: 1, crt: -1 });
messageLogSchema.index(
  { crt: 1 },
  { expireAfterSeconds: Math.max(1, env.messageLogTtlDays) * 86400 }
);

// 6. Notifications (`ntf`) — Shard key: { shk: 1, crt: -1 }, TTL expiry
const notificationSchema = new Schema(
  {
    shk: { type: String, required: true },
    typ: {
      type: String,
      enum: ["MISSED_CALL", "NEW_LEAD", "WHATSAPP_STATUS", "SYSTEM"],
      required: true,
    },
    titl: { type: String, required: true },
    bdy: { type: String, required: true },
    con: { type: String, default: null },
    clid: { type: Schema.Types.ObjectId, ref: "CallLog", default: null },
    red: { type: Boolean, default: false },
    crt: { type: Date, default: Date.now },
  },
  { versionKey: false, collection: "ntf" }
);
notificationSchema.index({ shk: 1, crt: -1 });
notificationSchema.index({ red: 1, crt: -1 });
notificationSchema.index(
  { crt: 1 },
  { expireAfterSeconds: Math.max(1, env.notificationsTtlDays) * 86400 }
);

// 7. MediaAssets (`med`) — Shard key: { shk: 1, pid: 1 }
const mediaAssetSchema = new Schema(
  {
    shk: { type: String, required: true },
    pid: { type: String, required: true },
    url: { type: String, required: true },
    fld: { type: String, default: "radha-travels" },
    rtyp: { type: String, default: "image" },
    cat: {
      type: String,
      enum: ["package", "vehicle", "gallery", "blog", "offer", "misc"],
      default: "gallery",
    },
    cap: { type: String, default: "" },
    wid: { type: Number, default: null },
    hgt: { type: Number, default: null },
    byt: { type: Number, default: null },
  },
  { ...BASE_OPTS, collection: "med" }
);
mediaAssetSchema.index({ pid: 1 }, { unique: true });
mediaAssetSchema.index({ shk: 1, crt: -1 });

// 8. Invoices (`inv`) — Shard key: { shk: 1, invn: 1 }
const invoiceLineItemSchema = new Schema(
  {
    desc: { type: String, required: true },
    hsn: { type: String, default: "9964" },
    qty: { type: Number, required: true, min: 1 },
    uprc: { type: Number, required: true, min: 0 },
    gstr: { type: Number, default: 0, min: 0, max: 28 },
    ltot: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new Schema(
  {
    shk: { type: String, required: true },
    invn: { type: String, required: true },
    tok: { type: String, required: true },
    nam: { type: String, required: true },
    con: { type: String, required: true },
    eml: { type: String, default: null },
    gstn: { type: String, default: null },
    rte: { type: String, default: null },
    tdt: { type: String, default: null },
    gst: { type: Boolean, default: true },
    ints: { type: Boolean, default: false },
    itms: { type: [invoiceLineItemSchema], default: [] },
    subt: { type: Number, required: true },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    gtot: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    sta: {
      type: String,
      enum: ["ISSUED", "PARTIAL", "PAID", "CANCELLED"],
      default: "ISSUED",
    },
    not: { type: String, default: null },
  },
  { ...BASE_OPTS, collection: "inv" }
);
invoiceSchema.index({ invn: 1 }, { unique: true });
invoiceSchema.index({ tok: 1 }, { unique: true });
invoiceSchema.index({ shk: 1, crt: -1 });
invoiceSchema.index({ con: 1, crt: -1 });

// 9. AuditLogs (`aud`) — Shard key: { shk: 1, crt: -1 }, TTL expiry
const auditLogSchema = new Schema(
  {
    shk: { type: String, required: true },
    actr: { type: String, default: "system" },
    actn: { type: String, required: true },
    modl: { type: String, required: true },
    sum: { type: String, required: true },
    crt: { type: Date, default: Date.now },
  },
  { versionKey: false, collection: "aud" }
);
auditLogSchema.index({ shk: 1, crt: -1 });
auditLogSchema.index(
  { crt: 1 },
  { expireAfterSeconds: Math.max(1, env.auditLogTtlDays) * 86400 }
);

// 10. WhatsappBotSessions (`was`) — Shard key: { shk: 1, snam: 1 }
const whatsappBotSessionSchema = new Schema(
  {
    shk: { type: String, required: true },
    snam: { type: String, required: true },
    sid: { type: String, default: null },
    akey: { type: String, required: true },
    ourl: { type: String, required: true },
    whid: { type: String, default: null },
    wurl: { type: String, default: null },
    wevt: { type: [String], default: [] },
    wsec: { type: String, default: null },
    sta: { type: String, default: "created" },
    con: { type: String, default: null },
    pnam: { type: String, default: null },
    auto: { type: Boolean, default: true },
    lcon: { type: Date, default: null },
  },
  { ...BASE_OPTS, collection: "was" }
);
whatsappBotSessionSchema.index({ snam: 1 }, { unique: true });
whatsappBotSessionSchema.index({ shk: 1, upd: -1 });

// 11. GoogleBusinessSessions (`gbs`) — Shard key: { shk: 1, pid: 1 }
const googleBusinessSessionSchema = new Schema(
  {
    shk: { type: String, required: true },
    pid: { type: String, required: true },
    rtok: { type: String, default: null },
    atok: { type: String, default: null },
    aexp: { type: Date, default: null },
    accn: { type: String, default: null },
    locn: { type: String, default: null },
    lref: { type: Date, default: null },
    err: { type: String, default: null },
    fwid: { type: String, default: null },
    fak: { type: String, default: null },
  },
  { ...BASE_OPTS, collection: "gbs" }
);
googleBusinessSessionSchema.index({ pid: 1 }, { unique: true });
googleBusinessSessionSchema.index({ shk: 1, upd: -1 });

// 12. CuratedGoogleReviews (`crv`) — Temporary 6-7 real Google review links/texts until GBP API quota unlocks; Shard key: { shk: 1, pid: 1 }
const curatedGoogleReviewSchema = new Schema(
  {
    shk: { type: String, required: true },
    pid: { type: String, required: true },
    nam: { type: String, required: true },
    rat: { type: Number, required: true, min: 1, max: 5, default: 5 },
    txt: { type: String, required: true },
    tim: { type: String, default: "Google Review" },
    url: { type: String, default: null },
    rte: { type: String, default: "Google Verified Review" },
    srt: { type: Number, default: 0 },
  },
  { ...BASE_OPTS, collection: "crv" }
);
curatedGoogleReviewSchema.index({ shk: 1, pid: 1, srt: 1, upd: -1 });

export const PackageModel =
  mongoose.models.Package || mongoose.model("Package", packageSchema);
export const CustomerModel =
  mongoose.models.Customer || mongoose.model("Customer", customerSchema);
export const LeadModel =
  mongoose.models.Lead || mongoose.model("Lead", leadSchema);
export const CallLogModel =
  mongoose.models.CallLog || mongoose.model("CallLog", callLogSchema);
export const MessageLogModel =
  mongoose.models.MessageLog || mongoose.model("MessageLog", messageLogSchema);
export const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
export const MediaAssetModel =
  mongoose.models.MediaAsset || mongoose.model("MediaAsset", mediaAssetSchema);
export const InvoiceModel =
  mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
export const WhatsappBotSessionModel =
  mongoose.models.WhatsappBotSession ||
  mongoose.model("WhatsappBotSession", whatsappBotSessionSchema);
export const GoogleBusinessSessionModel =
  mongoose.models.GoogleBusinessSession ||
  mongoose.model("GoogleBusinessSession", googleBusinessSessionSchema);
export const CuratedGoogleReviewModel =
  mongoose.models.CuratedGoogleReview ||
  mongoose.model("CuratedGoogleReview", curatedGoogleReviewSchema);

/**
 * Ensures rolling per-document TTL indexes (`cal`, `msg`, `ntf`, `aud`) exist
 * and updates existing Atlas TTL intervals in-place via `collMod` without
 * throwing `IndexOptionsConflict`.
 */
export async function ensureRollingTtlIndexes(): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) return;

  const ttlSpecs: Array<{
    collection: string;
    field: string;
    expireAfterSeconds: number;
  }> = [
    {
      collection: "cal",
      field: "occ",
      expireAfterSeconds: Math.max(1, env.callLogTtlDays) * 86400,
    },
    {
      collection: "msg",
      field: "crt",
      expireAfterSeconds: Math.max(1, env.messageLogTtlDays) * 86400,
    },
    {
      collection: "ntf",
      field: "crt",
      expireAfterSeconds: Math.max(1, env.notificationsTtlDays) * 86400,
    },
    {
      collection: "aud",
      field: "crt",
      expireAfterSeconds: Math.max(1, env.auditLogTtlDays) * 86400,
    },
  ];

  for (const spec of ttlSpecs) {
    try {
      const colExists = await db
        .listCollections({ name: spec.collection })
        .hasNext();
      if (!colExists) {
        await db.createCollection(spec.collection);
      }

      const col = db.collection(spec.collection);
      const indexes = await col.indexes();
      const existing = indexes.find((idx) => {
        const keys = idx.key ? Object.keys(idx.key) : [];
        return keys.length === 1 && keys[0] === spec.field;
      });

      if (existing) {
        if (existing.expireAfterSeconds !== spec.expireAfterSeconds) {
          await db.command({
            collMod: spec.collection,
            index: {
              keyPattern: { [spec.field]: 1 },
              expireAfterSeconds: spec.expireAfterSeconds,
            },
          });
        }
      } else {
        await col.createIndex(
          { [spec.field]: 1 },
          { expireAfterSeconds: spec.expireAfterSeconds }
        );
      }
    } catch (err) {
      console.warn(
        `[mongo] Failed to sync TTL index on "${spec.collection}.${spec.field}":`,
        err
      );
    }
  }
}
