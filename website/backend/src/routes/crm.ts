import { Router } from "express";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore } from "../services/dataStore";

export const crmRouter = Router();

crmRouter.get("/overview", requireCrmAdminIfConfigured, async (_req, res) => {
  res.json({
    ok: true,
    stats: await dataStore.getOverviewStats(),
  });
});

crmRouter.get("/customers", requireCrmAdminIfConfigured, async (_req, res) => {
  res.json({
    ok: true,
    items: await dataStore.listCustomers(),
  });
});

crmRouter.get("/leads", requireCrmAdminIfConfigured, async (_req, res) => {
  res.json({
    ok: true,
    items: await dataStore.listLeads(),
  });
});
