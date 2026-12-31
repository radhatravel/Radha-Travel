import { Router } from "express";
import { isMongoConnected } from "../db/mongo";
import { pingRedis } from "../db/redis";
import { dataStore } from "../services/dataStore";

export const healthRouter = Router();

// Ultra-lightweight endpoint for UptimeRobot (keeps Render #1 warm)
healthRouter.get("/ping", (_req, res) => {
  res.status(200).json({ ok: true, service: "radha-travels-backend" });
});

healthRouter.get("/health", async (_req, res) => {
  const redis = await pingRedis();
  res.status(200).json({
    ok: true,
    service: "radha-travels-backend",
    db: isMongoConnected() ? "mongodb-atlas" : "local-json-store",
    redis,
    uptimeSec: Math.floor(process.uptime()),
    stats: await dataStore.getOverviewStats(),
    timestamp: new Date().toISOString(),
  });
});
