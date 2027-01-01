import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { connectMongo, disconnectMongo, isMongoConnected } from "./db/mongo";
import { ensureRollingTtlIndexes } from "./db/models";
import { connectRedis, disconnectRedis, isRedisConnected } from "./db/redis";
import { callsRouter } from "./routes/calls";
import { crmRouter } from "./routes/crm";
import { healthRouter } from "./routes/health";
import { invoicesRouter } from "./routes/invoices";
import { mediaRouter } from "./routes/media";
import { notificationsRouter } from "./routes/notifications";
import { packagesRouter } from "./routes/packages";
import { reviewsRouter } from "./routes/reviews";
import { webhooksRouter } from "./routes/webhooks";
import { whatsappRouter } from "./routes/whatsapp";
import { startOpenwaAutoSync } from "./services/openwaManager";

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalizedOrigin = origin.replace(/\/+$/, "");
      const allowed =
        env.corsOrigins.includes("*") ||
        env.corsOrigins.includes(normalizedOrigin) ||
        normalizedOrigin === env.frontendUrl ||
        normalizedOrigin === "https://radha-travel.pages.dev" ||
        normalizedOrigin.endsWith(".pages.dev") ||
        normalizedOrigin.endsWith(".workers.dev") ||
        normalizedOrigin === "https://radhatravel.in" ||
        normalizedOrigin === "https://www.radhatravel.in" ||
        normalizedOrigin.startsWith("http://localhost:") ||
        normalizedOrigin.startsWith("http://127.0.0.1:");
      callback(null, allowed);
    },
    credentials: true,
  })
);

app.use(
  express.json({
    limit: "8mb",
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "Radha Travels Unified Backend & CRM API",
    database: isMongoConnected() ? "mongodb-atlas" : "local-json-store",
    cache: isRedisConnected() ? "upstash-redis" : "in-memory-fallback",
    media: "cloudinary-direct-signed-upload",
    ebills: "zero-storage-printable-web-page",
    endpoints: [
      "GET /ping",
      "GET /health",
      "POST /api/webhooks/calls",
      "POST /api/webhooks/calls/simulate",
      "POST /api/webhooks/whatsapp",
      "GET /api/calls",
      "GET /api/notifications",
      "GET /api/notifications/stream",
      "GET /api/whatsapp/status",
      "GET /api/whatsapp/qr",
      "GET /api/whatsapp/session-config",
      "POST /api/whatsapp/ensure-session",
      "POST /api/whatsapp/send-test",
      "GET /api/whatsapp/messages",
      "GET /api/packages",
      "GET /api/packages/:slug",
      "POST /api/media/signature",
      "GET /api/media",
      "POST /api/invoices",
      "GET /api/invoices/public/:shareToken",
      "POST /api/invoices/:shareToken/share-whatsapp",
      "GET /api/crm/overview",
      "GET /api/reviews/google",
    ],
  });
});

app.use("/", healthRouter);
app.use("/api/webhooks", webhooksRouter);
app.use("/api/calls", callsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/whatsapp", whatsappRouter);
app.use("/api/packages", packagesRouter);
app.use("/api/media", mediaRouter);
app.use("/api/invoices", invoicesRouter);
app.use("/api/crm", crmRouter);
app.use("/api/reviews", reviewsRouter);

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: "Route not found" });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[backend] Unhandled route error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Internal server error",
      });
    }
  }
);

process.on("unhandledRejection", (reason) => {
  console.error("[backend] Unhandled promise rejection (kept alive):", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[backend] Uncaught exception (kept alive):", err);
});

async function bootstrap() {
  await Promise.all([connectMongo(), connectRedis()]);
  if (isMongoConnected()) {
    await ensureRollingTtlIndexes();
  }
  const server = app.listen(env.port, () => {
    console.log(
      `[backend] Radha Travels API listening on http://localhost:${env.port}`
    );
    console.log(`[backend] WhatsApp Agent bridge -> ${env.whatsappAgentUrl}`);
    console.log(
      `[backend] DB -> ${isMongoConnected() ? "MongoDB Atlas" : "Local JSON store (data/store.json)"}`
    );
    console.log(
      `[backend] Redis -> ${isRedisConnected() ? "Connected (Upstash TLS)" : "In-memory fallback"}`
    );
    startOpenwaAutoSync();
  });

  const shutdown = async () => {
    await Promise.all([disconnectMongo(), disconnectRedis()]);
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
}

void bootstrap();
