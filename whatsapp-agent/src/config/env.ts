import dotenv from "dotenv";
import path from "path";

dotenv.config();

function parseIntOr(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

const rawEngine = (process.env.WA_ENGINE || "baileys").trim().toLowerCase();
const engine: "baileys" | "openwa" | "mock" =
  rawEngine === "openwa" || rawEngine === "mock" ? rawEngine : "baileys";

export const env = {
  port: parseIntOr(process.env.PORT, 4100),
  nodeEnv: process.env.NODE_ENV || "development",
  internalApiKey:
    process.env.INTERNAL_API_KEY || "radha-wa-internal-key-change-me",

  engine,
  sessionDir: path.resolve(process.env.SESSION_DIR || "./auth_info"),
  mongodbUri: (process.env.MONGODB_URI || "").trim(),
  mongodbDbName: (process.env.MONGODB_DB_NAME || "radha_travels").trim(),
  waSessionId: (process.env.WA_SESSION_ID || "radha_primary").trim(),

  openwaUrl: (process.env.OPENWA_URL || "").replace(/\/+$/, ""),
  openwaApiKey: (process.env.OPENWA_API_KEY || "").trim(),

  // Anti-ban algorithm parameters
  minSendDelayMs: parseIntOr(process.env.MIN_SEND_DELAY_MS, 4000),
  maxSendDelayMs: parseIntOr(process.env.MAX_SEND_DELAY_MS, 10000),
  recipientCooldownMs: parseIntOr(process.env.RECIPIENT_COOLDOWN_MS, 30 * 60 * 1000),
  dedupWindowMs: parseIntOr(process.env.DEDUP_WINDOW_MS, 60 * 1000),
  maxPerHour: parseIntOr(process.env.MAX_PER_HOUR, 40),
  maxPerDay: parseIntOr(process.env.MAX_PER_DAY, 200),
  maxRetries: parseIntOr(process.env.MAX_RETRIES, 2),

  selfPingUrl: (process.env.SELF_PING_URL || "").trim(),
} as const;
