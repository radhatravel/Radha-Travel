import { timingSafeEqual } from "crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { z } from "zod";
import { env } from "./config/env";
import { BaileysEngine } from "./engines/baileysEngine";
import { MockEngine } from "./engines/mockEngine";
import { OpenWaEngine } from "./engines/openwaEngine";
import type { WhatsAppEngine } from "./engines/types";
import { AntiBanQueue } from "./services/antiBanQueue";

function createEngine(): WhatsAppEngine {
  switch (env.engine) {
    case "openwa":
      return new OpenWaEngine();
    case "mock":
      return new MockEngine();
    case "baileys":
    default:
      return new BaileysEngine();
  }
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function requireInternalKey(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const key =
    (typeof req.headers["x-internal-api-key"] === "string"
      ? req.headers["x-internal-api-key"]
      : "") ||
    (typeof req.query.key === "string" ? req.query.key : "");

  if (!key || !safeCompare(key.trim(), env.internalApiKey)) {
    res.status(401).json({
      ok: false,
      error: "Unauthorized. Missing or invalid x-internal-api-key.",
    });
    return;
  }
  next();
}

const engine = createEngine();
const queue = new AntiBanQueue(engine);
const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Ultra-lightweight endpoint for UptimeRobot (point your 5-min monitor here!)
app.get("/ping", (_req, res) => {
  res.status(200).json({ ok: true, engine: engine.name, status: engine.getStatus() });
});

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "Radha Travels WhatsApp Agent (Render #2)",
    engine: engine.name,
    status: engine.getStatus(),
    keepAliveEndpoint: "GET /ping",
  });
});

app.get("/health", requireInternalKey, (_req, res) => {
  const qr = engine.getQr();
  const stats = queue.getStats();
  res.json({
    ok: true,
    engine: engine.name,
    status: engine.getStatus(),
    phoneNumber: engine.getPhoneNumber(),
    hasQr: Boolean(qr.qrDataUrl),
    ...stats,
  });
});

app.get("/qr", requireInternalKey, (_req, res) => {
  res.json({
    ok: true,
    engine: engine.name,
    ...engine.getQr(),
  });
});

// Simple browser page to scan QR directly if needed (protected with ?key=INTERNAL_API_KEY)
app.get("/qr/page", requireInternalKey, (_req, res) => {
  const qr = engine.getQr();
  const status = engine.getStatus();
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="8" />
  <title>Radha Travels WhatsApp Pairing</title>
  <style>
    body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #06214c; color: #fff; }
    .card { background: #fff; color: #06214c; padding: 28px; border-radius: 18px; text-align: center; width: 360px; box-shadow: 0 20px 60px rgba(0,0,0,.35); }
    img { border-radius: 12px; border: 2px solid #e2e8f0; width: 260px; height: 260px; }
    .pill { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #fef7dc; color: #06214c; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Radha Travels WA Agent</h2>
    <p><span class="pill">${engine.name.toUpperCase()} • ${status.toUpperCase()}</span></p>
    ${
      status === "connected"
        ? `<p>✅ Connected as <strong>+${engine.getPhoneNumber() || "linked"}</strong></p>`
        : qr.qrDataUrl
          ? `<img src="${qr.qrDataUrl}" alt="WhatsApp QR" /><p>Scan using WhatsApp → Linked Devices</p>`
          : `<p>Waiting for QR code... Page auto-refreshes every 8s.</p>`
    }
  </div>
</body>
</html>`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(html);
});

const sendMessageSchema = z.object({
  to: z.string().min(8),
  message: z.string().min(1).max(4000),
  category: z.string().default("GENERAL"),
  eventKey: z.string().optional(),
  skipCooldown: z.boolean().optional(),
  priority: z.enum(["high", "normal"]).optional(),
});

app.post("/send-message", requireInternalKey, (req, res) => {
  const parsed = sendMessageSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: "Invalid /send-message payload",
      details: parsed.error.flatten(),
    });
    return;
  }

  const result = queue.enqueueText(parsed.data);
  res.status(result.ok ? 202 : 429).json(result);
});

const sendFileSchema = z.object({
  to: z.string().min(8),
  fileUrlOrBase64: z.string().min(5),
  fileName: z.string().min(1),
  caption: z.string().optional(),
  category: z.string().optional(),
});

app.post("/send-file", requireInternalKey, (req, res) => {
  const parsed = sendFileSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: "Invalid /send-file payload",
      details: parsed.error.flatten(),
    });
    return;
  }

  const result = queue.enqueueFile(parsed.data);
  res.status(result.ok ? 202 : 400).json(result);
});

app.post("/logout", requireInternalKey, async (_req, res) => {
  await engine.logout();
  void engine.start();
  res.json({ ok: true, message: "Session reset. Fresh QR will generate shortly." });
});

process.on("unhandledRejection", (reason) => {
  console.error("[whatsapp-agent] Unhandled promise rejection (kept alive):", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[whatsapp-agent] Uncaught exception (kept alive):", err);
});

app.listen(env.port, () => {
  console.log(
    `[whatsapp-agent] Listening on http://localhost:${env.port} (engine=${engine.name})`
  );
  void engine.start();

  // Optional self-ping if user supplies SELF_PING_URL alongside UptimeRobot
  if (env.selfPingUrl) {
    setInterval(() => {
      fetch(env.selfPingUrl).catch(() => {});
    }, 10 * 60 * 1000);
  }
});
