import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore } from "../services/dataStore";
import { notificationBus } from "../services/notificationBus";
import {
  enqueueWhatsappMessage,
  getWhatsappAgentHealth,
  getWhatsappAgentQr,
  logoutWhatsappAgent,
} from "../services/whatsappBridge";
import { ensureOpenwaSessionAndWebhook } from "../services/openwaManager";
import { normalizePhone } from "../utils/phone";

export const whatsappRouter = Router();

whatsappRouter.get("/status", requireCrmAdminIfConfigured, async (_req, res) => {
  const health = await getWhatsappAgentHealth();
  res.json({
    ...health,
    agentUrlConfigured: Boolean(env.whatsappAgentUrl),
    ownerAlertPhoneConfigured: Boolean(normalizePhone(env.ownerAlertPhone)),
    predefinedCallNumbers: env.predefinedCallNumbers,
  });
});

whatsappRouter.get("/qr", requireCrmAdminIfConfigured, async (_req, res) => {
  const qr = await getWhatsappAgentQr();
  res.status(qr.ok ? 200 : 502).json(qr);
});

const sendTestSchema = z.object({
  to: z.string().min(8),
  message: z.string().min(1).max(1500),
});

whatsappRouter.post(
  "/send-test",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const parsed = sendTestSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: "Provide valid 'to' phone number and 'message'.",
      });
      return;
    }

    const toPhone = normalizePhone(parsed.data.to);
    if (!toPhone) {
      res.status(400).json({ ok: false, error: "Invalid phone number format." });
      return;
    }

    const result = await enqueueWhatsappMessage({
      to: toPhone,
      message: parsed.data.message,
      category: "MANUAL_TEST",
      skipCooldown: true,
      priority: "high",
    });

    const log = await dataStore.createMessageLog({
      customerId: null,
      callLogId: null,
      toPhone,
      category: "MANUAL_TEST",
      body: parsed.data.message,
      status: result.status,
      agentQueueId: result.queueId ?? null,
      errorMessage: result.error ?? result.reason ?? null,
    });
    notificationBus.publish("message", log);

    res.status(result.ok ? 200 : 502).json({
      ok: result.ok,
      result,
      messageLog: log,
    });
  }
);

whatsappRouter.post(
  "/logout",
  requireCrmAdminIfConfigured,
  async (_req, res) => {
    const result = await logoutWhatsappAgent();
    res.status(result.ok ? 200 : 502).json(result);
  }
);

whatsappRouter.get("/messages", requireCrmAdminIfConfigured, async (req, res) => {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  res.json({
    ok: true,
    items: await dataStore.listMessageLogs(limit),
  });
});

whatsappRouter.get(
  "/session-config",
  requireCrmAdminIfConfigured,
  async (_req, res) => {
    const config = await dataStore.getWhatsappSessionConfig(
      env.openwaDefaultSession
    );
    res.json({
      ok: Boolean(config),
      config,
    });
  }
);

whatsappRouter.post(
  "/ensure-session",
  requireCrmAdminIfConfigured,
  async (_req, res) => {
    const result = await ensureOpenwaSessionAndWebhook({ startIfDown: true });
    res.status(result.ok ? 200 : 502).json(result);
  }
);
