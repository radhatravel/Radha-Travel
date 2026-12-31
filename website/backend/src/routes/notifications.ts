import { Router } from "express";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore } from "../services/dataStore";
import {
  notificationBus,
  type BroadcastEvent,
} from "../services/notificationBus";

export const notificationsRouter = Router();

notificationsRouter.get("/", requireCrmAdminIfConfigured, async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const data = await dataStore.listNotifications(limit);
  res.json({ ok: true, ...data });
});

// Real-time Server-Sent Events (SSE) stream for the CRM Notification Bell
notificationsRouter.get(
  "/stream",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (event: BroadcastEvent) => {
      res.write(`event: ${event.type}\n`);
      res.write(`data: ${JSON.stringify(event.payload)}\n\n`);
    };

    const initial = await dataStore.listNotifications(10);
    res.write(`event: init\n`);
    res.write(`data: ${JSON.stringify(initial)}\n\n`);

    const onEvent = (event: BroadcastEvent) => send(event);
    notificationBus.on("event", onEvent);

    const heartbeat = setInterval(() => {
      res.write(`: heartbeat\n\n`);
    }, 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      notificationBus.off("event", onEvent);
      res.end();
    });
  }
);

notificationsRouter.patch(
  "/:id/read",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const updated = await dataStore.markNotificationRead(String(req.params.id));
    if (!updated) {
      res.status(404).json({ ok: false, error: "Notification not found" });
      return;
    }
    res.json({ ok: true, notification: updated });
  }
);

notificationsRouter.post(
  "/read-all",
  requireCrmAdminIfConfigured,
  async (_req, res) => {
    const updatedCount = await dataStore.markAllNotificationsRead();
    res.json({ ok: true, updatedCount });
  }
);
