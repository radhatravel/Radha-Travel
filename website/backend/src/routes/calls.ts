import { Router } from "express";
import { z } from "zod";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore, type CallStatus } from "../services/dataStore";

export const callsRouter = Router();

callsRouter.get("/", requireCrmAdminIfConfigured, async (req, res) => {
  const rawStatus =
    typeof req.query.status === "string"
      ? req.query.status.toUpperCase()
      : undefined;
  const status: CallStatus | undefined =
    rawStatus === "MISSED" ||
    rawStatus === "ANSWERED" ||
    rawStatus === "REJECTED"
      ? rawStatus
      : undefined;
  const pendingCallback = req.query.pendingCallback === "true";
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));

  const [items, stats] = await Promise.all([
    dataStore.listCallLogs({ status, pendingCallback, limit }),
    dataStore.getOverviewStats(),
  ]);
  res.json({ ok: true, items, stats });
});

const callbackSchema = z.object({
  done: z.boolean().default(true),
  note: z.string().max(500).optional(),
});

callsRouter.patch(
  "/:id/callback",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const parsed = callbackSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "Invalid callback payload" });
      return;
    }

    const updated = await dataStore.markCallbackDone(
      String(req.params.id),
      parsed.data.done,
      parsed.data.note
    );
    if (!updated) {
      res.status(404).json({ ok: false, error: "Call log not found" });
      return;
    }

    res.json({ ok: true, callLog: updated });
  }
);
