import dotenv from "dotenv";

dotenv.config();

function parseCsvList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function parseCloudinaryUrl(raw: string | undefined) {
  const value = (raw || "").trim();
  const match = value.match(/^cloudinary:\/\/([^:]+):([^@]+)@([^/?#]+)$/i);
  if (!match) {
    return { apiKey: "", apiSecret: "", cloudName: "" };
  }
  return {
    apiKey: decodeURIComponent(match[1]),
    apiSecret: decodeURIComponent(match[2]),
    cloudName: decodeURIComponent(match[3]),
  };
}

const parsedCloudinary = parseCloudinaryUrl(process.env.CLOUDINARY_URL);
const resolvedFrontendUrl = (
  process.env.FRONTEND_URL ||
  process.env.BUSINESS_WEBSITE ||
  "https://radha-travel.pages.dev"
)
  .trim()
  .replace(/\/+$/, "");

export const env = {
  port: parsePositiveInt(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  frontendUrl: resolvedFrontendUrl,
  corsOrigins: Array.from(
    new Set([
      ...parseCsvList(
        process.env.CORS_ORIGIN ||
          "http://localhost:5173,http://localhost:4173,https://radha-travel.pages.dev"
      ).map((u) => u.replace(/\/+$/, "")),
      resolvedFrontendUrl,
    ])
  ),

  // MongoDB Atlas M0 (512 MB Free Forever)
  mongodbUri: (process.env.MONGODB_URI || "").trim(),
  mongodbDbName: (process.env.MONGODB_DB_NAME || "radha_travels").trim(),
  // Independent per-document rolling TTL retention in days (not calendar-month wipes)
  callLogTtlDays: parsePositiveInt(
    process.env.CALL_LOG_TTL_DAYS || process.env.CALL_RAW_PAYLOAD_TTL_DAYS,
    30
  ),
  messageLogTtlDays: parsePositiveInt(process.env.MESSAGE_LOG_TTL_DAYS, 30),
  notificationsTtlDays: parsePositiveInt(process.env.NOTIFICATIONS_TTL_DAYS, 30),
  auditLogTtlDays: parsePositiveInt(process.env.AUDIT_LOG_TTL_DAYS, 30),

  // Upstash / Managed Redis Cache & Cooldowns
  redisUrl: (process.env.REDIS_URL || "").trim(),
  redisTls: String(process.env.REDIS_TLS || "").toLowerCase() === "true",

  // Cloudinary (Free Forever image CDN)
  cloudinaryCloudName: (
    process.env.CLOUDINARY_CLOUD_NAME || parsedCloudinary.cloudName
  ).trim(),
  cloudinaryApiKey: (
    process.env.CLOUDINARY_API_KEY || parsedCloudinary.apiKey
  ).trim(),
  cloudinaryApiSecret: (
    process.env.CLOUDINARY_API_SECRET || parsedCloudinary.apiSecret
  ).trim(),
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || "radha-travels").trim(),

  // Google Places API (New) & Google Business Profile OAuth
  googlePlacesApiKey: (process.env.GOOGLE_PLACES_API_KEY || "").trim(),
  googlePlaceId: (
    process.env.GOOGLE_PLACE_ID || "ChIJnwBHwoTpwjsRjcsWto8wWwc"
  ).trim(),
  googleOauthClientId: (process.env.GOOGLE_OAUTH_CLIENT_ID || "").trim(),
  googleOauthClientSecret: (
    process.env.GOOGLE_OAUTH_CLIENT_SECRET || ""
  ).trim(),
  googleGbpRefreshToken: (process.env.GOOGLE_GBP_REFRESH_TOKEN || "").trim(),
  googleGbpAccountId: (process.env.GOOGLE_GBP_ACCOUNT_ID || "").trim(),
  googleGbpLocationId: (process.env.GOOGLE_GBP_LOCATION_ID || "").trim(),
  googleReviewsLimit: Math.min(
    15,
    Math.max(1, parsePositiveInt(process.env.GOOGLE_REVIEWS_LIMIT, 7))
  ),
  featurableWidgetId: (process.env.FEATURABLE_WIDGET_ID || "").trim(),
  featurableApiKey: (process.env.FEATURABLE_API_KEY || "").trim(),

  // Secrets
  jwtSecret: process.env.JWT_SECRET || "dev-jwt-secret-change-in-production",
  crmAdminApiKey: (process.env.CRM_ADMIN_API_KEY || "").trim(),
  callWebhookSecret:
    process.env.CALL_WEBHOOK_SECRET || "radha-call-webhook-secret-change-me",
  internalApiKey:
    process.env.INTERNAL_API_KEY || "radha-wa-internal-key-change-me",

  // WhatsApp Agent (Render #2)
  whatsappAgentUrl: (
    process.env.WHATSAPP_AGENT_URL || "http://localhost:4100"
  ).replace(/\/+$/, ""),
  whatsappRequestTimeoutMs: parsePositiveInt(
    process.env.WHATSAPP_REQUEST_TIMEOUT_MS,
    12000
  ),

  // OpenWA Direct Persistence & Webhook Sync
  openwaUrl: (process.env.OPENWA_URL || "http://localhost:2785").replace(
    /\/+$/,
    ""
  ),
  openwaApiKey: (process.env.OPENWA_API_KEY || "").trim(),
  openwaDefaultSession: (
    process.env.OPENWA_DEFAULT_SESSION || "radha-travels-bot"
  ).trim(),
  openwaWebhookSecret: (
    process.env.OPENWA_WEBHOOK_SECRET ||
    process.env.CALL_WEBHOOK_SECRET ||
    "radha-wa-webhook-secret"
  ).trim(),
  publicBackendUrl: (
    process.env.PUBLIC_BACKEND_URL ||
    `http://localhost:${parsePositiveInt(process.env.PORT, 4000)}`
  ).replace(/\/+$/, ""),

  // Call & Owner Alerts
  predefinedCallNumbers: parseCsvList(process.env.PREDEFINED_CALL_NUMBERS),
  ownerAlertPhone: (process.env.OWNER_ALERT_PHONE || "").trim(),

  // Business Info (used in WA templates & printable E-Bills)
  businessName: process.env.BUSINESS_NAME || "Radha Travels",
  businessPhone: process.env.BUSINESS_PHONE || "+91 98765 43210",
  businessWebsite:
    (process.env.BUSINESS_WEBSITE || resolvedFrontendUrl).replace(/\/+$/, ""),
  businessGstin: (process.env.BUSINESS_GSTIN || "").trim(),

  // Anti-ban & dedup windows
  customerAutoReplyCooldownMs: parsePositiveInt(
    process.env.CUSTOMER_AUTO_REPLY_COOLDOWN_MS,
    30 * 60 * 1000
  ),
  duplicateCallWindowMs: parsePositiveInt(
    process.env.DUPLICATE_CALL_WINDOW_MS,
    30 * 1000
  ),
  ownerAlertDedupMs: parsePositiveInt(
    process.env.OWNER_ALERT_DEDUP_MS,
    2 * 60 * 1000
  ),
} as const;
