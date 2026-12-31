import { createHmac, timingSafeEqual } from "crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { env } from "../config/env";
import {
  requireCrmAdminIfConfigured,
  requireWebhookSecret,
} from "../middleware/auth";
import { processIncomingCallEvent } from "../services/callProcessor";
import { dataStore } from "../services/dataStore";
import { notificationBus } from "../services/notificationBus";
import { normalizePhone } from "../utils/phone";

export const webhooksRouter = Router();

function safeVerifySignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  secret: string
): boolean {
  if (!secret) return true;
  if (!signatureHeader || !rawBody) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  const bufA = Buffer.from(expected);
  const bufB = Buffer.from(signatureHeader.trim());
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractPhoneDigits(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const bare = raw.split("@")[0] ?? raw;
  return normalizePhone(bare) || bare.replace(/[^\d+]/g, "");
}

/**
 * POST /api/webhooks/whatsapp
 * Receives OpenWA webhook events (message.received, message.sent, session.status, etc.),
 * persists send/receive message logs & session status to DB, and publishes live notifications.
 */
webhooksRouter.post("/whatsapp", async (req: Request, res) => {
  const savedConfig = await dataStore.getWhatsappSessionConfig(
    env.openwaDefaultSession
  );
  const secret = savedConfig?.webhookSecret || env.openwaWebhookSecret;
  const sig =
    typeof req.headers["x-openwa-signature"] === "string"
      ? req.headers["x-openwa-signature"]
      : undefined;

  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (sig && !safeVerifySignature(rawBody, sig, secret)) {
    res.status(401).json({ ok: false, error: "Invalid webhook signature" });
    return;
  }

  const body = (req.body ?? {}) as {
    event?: string;
    sessionId?: string;
    deliveryId?: string;
    timestamp?: string;
    data?: Record<string, unknown>;
  };

  const event = String(
    body.event ||
      (typeof req.headers["x-openwa-event"] === "string"
        ? req.headers["x-openwa-event"]
        : "") ||
      "unknown"
  );
  const data = body.data && typeof body.data === "object" ? body.data : {};

  if (event === "message.received" || event === "message.sent") {
    const isInbound = event === "message.received";
    const peerRaw = isInbound
      ? data.from ?? data.sender ?? data.chatId ?? data.author
      : data.to ?? data.chatId ?? data.recipient;
    const peerPhone = extractPhoneDigits(peerRaw) || "unknown";
    const msgBody = String(
      data.body ?? data.text ?? data.caption ?? `[${String(data.type || "message")}]`
    ).slice(0, 1500);
    const messageId =
      typeof data.messageId === "string"
        ? data.messageId
        : typeof data.id === "string"
          ? data.id
          : body.deliveryId ?? null;

    if (!isInbound && peerPhone !== "unknown") {
      await dataStore.markLatestQueuedMessageSent(peerPhone);
    }

    const log = await dataStore.createMessageLog({
      customerId: null,
      callLogId: null,
      toPhone: peerPhone,
      direction: isInbound ? "INBOUND" : "OUTBOUND",
      category: isInbound ? "WEBHOOK_RECEIVED" : "WEBHOOK_SENT",
      body: msgBody,
      status: "SENT",
      agentQueueId: messageId,
      errorMessage: null,
    });
    notificationBus.publish("message", log);

    res.status(200).json({ ok: true, event, loggedId: log.id });
    return;
  }

  if (
    event === "session.status" ||
    event === "session.authenticated" ||
    event === "session.disconnected"
  ) {
    const status = String(
      data.status ||
        (event === "session.authenticated"
          ? "ready"
          : event === "session.disconnected"
            ? "disconnected"
            : savedConfig?.status || "unknown")
    );
    const phone =
      typeof data.phone === "string" && data.phone ? data.phone : savedConfig?.phone;
    const pushName =
      typeof data.pushName === "string" && data.pushName
        ? data.pushName
        : savedConfig?.pushName;

    await dataStore.upsertWhatsappSessionConfig({
      sessionName: savedConfig?.sessionName || env.openwaDefaultSession,
      sessionId: body.sessionId || savedConfig?.sessionId || null,
      apiKey: savedConfig?.apiKey || env.openwaApiKey,
      openwaUrl: savedConfig?.openwaUrl || env.openwaUrl,
      status,
      phone: phone ?? null,
      pushName: pushName ?? null,
      lastConnectedAt:
        status === "ready"
          ? new Date().toISOString()
          : savedConfig?.lastConnectedAt ?? null,
    });

    notificationBus.publish("whatsapp_status", {
      sessionId: body.sessionId || savedConfig?.sessionId || null,
      sessionName: savedConfig?.sessionName || env.openwaDefaultSession,
      status,
      phone: phone ?? null,
    });

    res.status(200).json({ ok: true, event, status });
    return;
  }

  res.status(200).json({ ok: true, event, received: true });
});

const callEventSchema = z
  .object({
    callerPhone: z.string().optional(),
    phone: z.string().optional(),
    from: z.string().optional(),
    number: z.string().optional(),
    callerName: z.string().optional(),
    name: z.string().optional(),
    calledNumber: z.string().optional(),
    to: z.string().optional(),
    simNumber: z.string().optional(),
    status: z.string().optional(),
    event: z.string().optional(),
    type: z.string().optional(),
    durationSec: z.union([z.number(), z.string()]).optional(),
    duration: z.union([z.number(), z.string()]).optional(),
    timestamp: z.string().optional(),
    source: z.string().optional(),
  })
  .passthrough();

/**
 * POST /api/webhooks/calls
 * Called by Android MacroDroid (or Exotel / MyOperator / Twilio).
 * Requires `x-webhook-secret` header (or `?secret=...` query param).
 */
webhooksRouter.post("/calls", requireWebhookSecret, async (req, res) => {
  const parsed = callEventSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: "Invalid call webhook payload",
      details: parsed.error.flatten(),
    });
    return;
  }

  const result = await processIncomingCallEvent(parsed.data);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.status(200).json(result);
});

/**
 * POST /api/webhooks/calls/simulate
 * Handy for testing missed/answered call flows from the CRM UI without making a real phone call.
 */
webhooksRouter.post(
  "/calls/simulate",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const parsed = callEventSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: "Invalid simulation payload",
      });
      return;
    }

    const result = await processIncomingCallEvent({
      ...parsed.data,
      source: "SIMULATOR",
    });
    res.status(result.ok ? 200 : 400).json(result);
  }
);
