import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import {
  CuratedGoogleReviewModel,
  GoogleBusinessSessionModel,
} from "../db/models";
import { isMongoConnected } from "../db/mongo";
import { cacheGetJson, cacheInvalidatePrefix, cacheSetJson } from "../db/redis";
import { requireCrmAdminIfConfigured } from "../middleware/auth";

export const reviewsRouter = Router();

const GOOGLE_REVIEWS_CACHE_TTL_SEC = 6 * 60 * 60; // 6 hours
const OAUTH_STATE_TTL_SEC = 10 * 60; // 10 minutes
const DEFAULT_MAPS_URL =
  "https://www.google.com/maps/place/?q=place_id:ChIJnwBHwoTpwjsRjcsWto8wWwc";
const GBP_SCOPE = "https://www.googleapis.com/auth/business.manage";

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorPhotoUrl?: string;
  authorProfileUrl?: string;
  rating: number;
  comment: string;
  relativeTime?: string;
  publishTime?: string;
  googleMapsUri?: string;
}

export interface GooglePlaceReviewsPayload {
  ok: boolean;
  source:
    | "google_gbp_oauth"
    | "google_places_new"
    | "featurable_temp"
    | "google_curated_temp"
    | "unconfigured"
    | "error";
  cached: boolean;
  placeId: string;
  displayName: string;
  rating: number;
  userRatingCount: number;
  reviewSummary?: string;
  reviewSummaryDisclosure?: string;
  generativeSummary?: string;
  googleMapsUri: string;
  reviewsUri: string;
  writeAReviewUri: string;
  reviews: GoogleReviewItem[];
  reviewsLimit: number;
  temporaryCuratedCount?: number;
  featurableConfigured?: boolean;
  featurableWidgetId?: string;
  featurableStatusMessage?: string;
  gbpOauthConfigured: boolean;
  gbpConnected: boolean;
  gbpAccountName?: string;
  gbpLocationName?: string;
  gbpStatusMessage?: string;
  fetchedAt: string;
  message?: string;
}

const memoryCuratedReviews = new Map<string, GoogleReviewItem[]>();

async function loadCuratedReviews(
  placeId: string,
  limit: number
): Promise<GoogleReviewItem[]> {
  if (isMongoConnected()) {
    try {
      const docs = await CuratedGoogleReviewModel.find({
        shk: "grev",
        pid: placeId,
      })
        .sort({ srt: 1, upd: -1 })
        .limit(limit)
        .lean<
          Array<{
            _id: unknown;
            nam: string;
            rat: number;
            txt: string;
            tim?: string;
            url?: string | null;
            crt?: Date;
          }>
        >();
      return docs.map((d) => ({
        id: String(d._id),
        authorName: d.nam,
        rating: d.rat,
        comment: d.txt,
        relativeTime: d.tim || "Google Review",
        publishTime: d.crt ? new Date(d.crt).toISOString() : undefined,
        googleMapsUri: d.url || DEFAULT_MAPS_URL,
      }));
    } catch (err) {
      console.warn("[reviews/curated] Mongo read failed:", err);
    }
  }
  return (memoryCuratedReviews.get(placeId) || []).slice(0, limit);
}

interface StoredGbpAuth {
  rtok: string | null;
  atok: string | null;
  aexp: Date | null;
  accn: string | null;
  locn: string | null;
  lref: Date | null;
  err: string | null;
  fwid?: string | null;
  fak?: string | null;
}

const memoryGbpStore = new Map<string, StoredGbpAuth>();

interface PlacesNewApiResponse {
  id?: string;
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  googleMapsLinks?: {
    reviewsUri?: string;
    writeAReviewUri?: string;
  };
  reviewSummary?: {
    text?: { text?: string };
    disclosureText?: { text?: string };
  };
  generativeSummary?: {
    overview?: { text?: string };
  };
  reviews?: Array<{
    name?: string;
    rating?: number;
    relativePublishTimeDescription?: string;
    publishTime?: string;
    text?: { text?: string };
    originalText?: { text?: string };
    googleMapsUri?: string;
    authorAttribution?: {
      displayName?: string;
      photoUri?: string;
      uri?: string;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface GbpReviewApiItem {
  reviewId?: string;
  name?: string;
  reviewer?: {
    displayName?: string;
    profilePhotoUrl?: string;
  };
  starRating?: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE" | string;
  comment?: string;
  createTime?: string;
  updateTime?: string;
}

interface GbpReviewsListResponse {
  reviews?: GbpReviewApiItem[];
  averageRating?: number;
  totalReviewCount?: number;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBackendBaseUrl(req: Request): string {
  const host = (req.get("host") || "").trim();
  const hostname = (req.hostname || "").toLowerCase();
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return `http://${host || `localhost:${env.port}`}`;
  }
  return env.publicBackendUrl;
}

function isOauthConfigured(): boolean {
  return Boolean(env.googleOauthClientId && env.googleOauthClientSecret);
}

async function loadGbpSession(placeId: string): Promise<StoredGbpAuth | null> {
  if (isMongoConnected()) {
    try {
      const doc = await GoogleBusinessSessionModel.findOne({ pid: placeId }).lean<{
        rtok?: string | null;
        atok?: string | null;
        aexp?: Date | null;
        accn?: string | null;
        locn?: string | null;
        lref?: Date | null;
        err?: string | null;
        fwid?: string | null;
        fak?: string | null;
      } | null>();
      if (doc) {
        const mapped: StoredGbpAuth = {
          rtok: doc.rtok ?? null,
          atok: doc.atok ?? null,
          aexp: doc.aexp ? new Date(doc.aexp) : null,
          accn: doc.accn ?? null,
          locn: doc.locn ?? null,
          lref: doc.lref ? new Date(doc.lref) : null,
          err: doc.err ?? null,
          fwid: doc.fwid ?? null,
          fak: doc.fak ?? null,
        };
        memoryGbpStore.set(placeId, mapped);
        return mapped;
      }
    } catch (err) {
      console.warn("[reviews/gbp] Failed loading Mongo session:", err);
    }
  }

  const mem = memoryGbpStore.get(placeId);
  if (mem) return mem;

  if (env.googleGbpRefreshToken || env.featurableWidgetId) {
    return {
      rtok: env.googleGbpRefreshToken || null,
      atok: null,
      aexp: null,
      accn: env.googleGbpAccountId || null,
      locn: env.googleGbpLocationId || null,
      lref: null,
      err: null,
      fwid: env.featurableWidgetId || null,
      fak: env.featurableApiKey || null,
    };
  }
  return null;
}

async function saveGbpSession(
  placeId: string,
  patch: Partial<StoredGbpAuth>
): Promise<StoredGbpAuth> {
  const existing = (await loadGbpSession(placeId)) || {
    rtok: null,
    atok: null,
    aexp: null,
    accn: null,
    locn: null,
    lref: null,
    err: null,
    fwid: null,
    fak: null,
  };
  const next: StoredGbpAuth = {
    rtok: patch.rtok !== undefined ? patch.rtok : existing.rtok,
    atok: patch.atok !== undefined ? patch.atok : existing.atok,
    aexp: patch.aexp !== undefined ? patch.aexp : existing.aexp,
    accn: patch.accn !== undefined ? patch.accn : existing.accn,
    locn: patch.locn !== undefined ? patch.locn : existing.locn,
    lref: patch.lref !== undefined ? patch.lref : existing.lref,
    err: patch.err !== undefined ? patch.err : existing.err,
    fwid: patch.fwid !== undefined ? patch.fwid : existing.fwid ?? null,
    fak: patch.fak !== undefined ? patch.fak : existing.fak ?? null,
  };
  memoryGbpStore.set(placeId, next);

  if (isMongoConnected()) {
    try {
      await GoogleBusinessSessionModel.findOneAndUpdate(
        { pid: placeId },
        {
          $set: {
            shk: "gbp",
            pid: placeId,
            rtok: next.rtok,
            atok: next.atok,
            aexp: next.aexp,
            accn: next.accn,
            locn: next.locn,
            lref: next.lref,
            err: next.err,
            fwid: next.fwid ?? null,
            fak: next.fak ?? null,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    } catch (err) {
      console.warn("[reviews/gbp] Failed saving Mongo session:", err);
    }
  }
  return next;
}

function mapStarRating(star?: string): number {
  switch ((star || "").toUpperCase()) {
    case "FIVE":
      return 5;
    case "FOUR":
      return 4;
    case "THREE":
      return 3;
    case "TWO":
      return 2;
    case "ONE":
      return 1;
    default:
      return 5;
  }
}

function formatRelativeDate(iso?: string): string {
  if (!iso) return "Google Maps";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "Google Maps";
  const diffMs = Math.max(0, Date.now() - ts);
  const days = Math.floor(diffMs / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "1 week ago";
  if (weeks < 5) return `${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return "1 month ago";
  if (months < 12) return `${months} months ago`;
  return new Date(ts).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

async function getValidGbpAccessToken(
  placeId: string,
  session: StoredGbpAuth
): Promise<string | null> {
  if (
    session.atok &&
    session.aexp &&
    session.aexp.getTime() > Date.now() + 60_000
  ) {
    return session.atok;
  }

  const refreshToken = session.rtok || env.googleGbpRefreshToken;
  if (!refreshToken || !isOauthConfigured()) {
    return null;
  }

  const body = new URLSearchParams({
    client_id: env.googleOauthClientId,
    client_secret: env.googleOauthClientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(8000),
  });

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    const errText =
      data.error_description ||
      data.error ||
      `OAuth token refresh failed (HTTP ${res.status})`;
    await saveGbpSession(placeId, { err: errText });
    throw new Error(errText);
  }

  const expiresAt = new Date(
    Date.now() + Math.max(300, Number(data.expires_in || 3600)) * 1000
  );
  await saveGbpSession(placeId, {
    atok: data.access_token,
    aexp: expiresAt,
    err: null,
  });
  return data.access_token;
}

async function discoverGbpAccountAndLocation(
  accessToken: string,
  placeId: string,
  session: StoredGbpAuth
): Promise<{ accountName: string; locationName: string }> {
  let accountName = (env.googleGbpAccountId || session.accn || "").trim();
  if (accountName && !accountName.startsWith("accounts/")) {
    accountName = `accounts/${accountName}`;
  }

  if (!accountName) {
    const accRes = await fetch(
      "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      }
    );
    const accJson = (await accRes.json()) as {
      accounts?: Array<{ name?: string; accountName?: string }>;
      error?: { code?: number; message?: string; status?: string };
    };
    if (!accRes.ok || accJson.error) {
      throw new Error(
        accJson.error?.message ||
          `Failed listing GBP accounts (HTTP ${accRes.status})`
      );
    }
    const firstAcc = accJson.accounts?.[0]?.name;
    if (!firstAcc) {
      throw new Error("No Google Business Profile account found for this user.");
    }
    accountName = firstAcc;
  }

  let locationName = (env.googleGbpLocationId || session.locn || "").trim();
  if (locationName && !locationName.startsWith("locations/") && !locationName.includes("/locations/")) {
    locationName = `locations/${locationName}`;
  }

  if (!locationName) {
    const locRes = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=name,title,metadata`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      }
    );
    const locJson = (await locRes.json()) as {
      locations?: Array<{
        name?: string;
        title?: string;
        metadata?: { placeId?: string };
      }>;
      error?: { code?: number; message?: string; status?: string };
    };
    if (!locRes.ok || locJson.error) {
      throw new Error(
        locJson.error?.message ||
          `Failed listing GBP locations (HTTP ${locRes.status})`
      );
    }
    const list = locJson.locations || [];
    const matched =
      list.find((loc) => loc.metadata?.placeId === placeId) ||
      list.find((loc) => /radha/i.test(loc.title || "")) ||
      list[0];
    if (!matched?.name) {
      throw new Error("No Google Business Profile location found under account.");
    }
    locationName = matched.name;
  }

  await saveGbpSession(placeId, {
    accn: accountName,
    locn: locationName,
  });

  return { accountName, locationName };
}

function buildV4LocationPath(accountName: string, locationName: string): string {
  const cleanAcc = accountName.startsWith("accounts/")
    ? accountName
    : `accounts/${accountName}`;
  if (locationName.startsWith("accounts/")) {
    return locationName;
  }
  const cleanLoc = locationName.startsWith("locations/")
    ? locationName
    : `locations/${locationName}`;
  return `${cleanAcc}/${cleanLoc}`;
}

async function fetchLatestGbpReviews(
  placeId: string,
  mapsFallbackUri: string,
  limit: number
): Promise<{
  reviews: GoogleReviewItem[];
  averageRating?: number;
  totalReviewCount?: number;
  accountName?: string;
  locationName?: string;
  statusMessage?: string;
} | null> {
  const session = await loadGbpSession(placeId);
  if (!session || (!session.rtok && !env.googleGbpRefreshToken)) {
    return null;
  }
  if (!isOauthConfigured()) {
    return {
      reviews: [],
      statusMessage:
        "GBP refresh token exists, but GOOGLE_OAUTH_CLIENT_ID / SECRET are missing.",
    };
  }

  try {
    const accessToken = await getValidGbpAccessToken(placeId, session);
    if (!accessToken) return null;

    const { accountName, locationName } = await discoverGbpAccountAndLocation(
      accessToken,
      placeId,
      session
    );
    const v4Path = buildV4LocationPath(accountName, locationName);
    const endpoint = `https://mybusiness.googleapis.com/v4/${v4Path}/reviews?pageSize=25&orderBy=updateTime%20desc`;

    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(9000),
    });
    const data = (await res.json()) as GbpReviewsListResponse;

    if (!res.ok || data.error) {
      const msg =
        data.error?.message ||
        `Google Business Profile API returned HTTP ${res.status}`;
      await saveGbpSession(placeId, { err: msg });
      return {
        reviews: [],
        accountName,
        locationName,
        statusMessage: msg,
      };
    }

    const sorted = [...(data.reviews || [])].sort((a, b) => {
      const ta = new Date(a.updateTime || a.createTime || 0).getTime();
      const tb = new Date(b.updateTime || b.createTime || 0).getTime();
      return tb - ta;
    });

    // Prefer reviews with customer written feedback first, capped strictly to `limit` (default 7)
    const withComments = sorted.filter((item) => Boolean(item.comment?.trim()));
    const pool = withComments.length >= limit ? withComments : sorted;

    const mapped: GoogleReviewItem[] = pool.slice(0, limit).map((item, idx) => {
      const rating = mapStarRating(item.starRating);
      const comment =
        (item.comment || "").trim() || `Rated ${rating}/5 stars on Google Maps.`;
      const ts = item.updateTime || item.createTime;
      return {
        id: item.reviewId || item.name || `gbp-review-${idx}`,
        authorName: item.reviewer?.displayName || "Google Customer",
        authorPhotoUrl: item.reviewer?.profilePhotoUrl || undefined,
        rating,
        comment,
        relativeTime: formatRelativeDate(ts),
        publishTime: ts || undefined,
        googleMapsUri: mapsFallbackUri,
      };
    });

    await saveGbpSession(placeId, { lref: new Date(), err: null });

    return {
      reviews: mapped,
      averageRating: data.averageRating,
      totalReviewCount: data.totalReviewCount,
      accountName,
      locationName,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "GBP reviews request failed";
    await saveGbpSession(placeId, { err: msg });
    return {
      reviews: [],
      accountName: session.accn || undefined,
      locationName: session.locn || undefined,
      statusMessage: msg,
    };
  }
}

interface FeaturableRawReview {
  id?: string;
  reviewId?: string;
  authorName?: string;
  reviewer?: {
    displayName?: string;
    profilePhotoUrl?: string;
  };
  rating?: number;
  starRating?: string;
  text?: string;
  comment?: string;
  relativeTimeDescription?: string;
  createTime?: string;
  updateTime?: string;
  time?: number;
  googleMapsUri?: string;
}

interface FeaturableApiResponse {
  success?: boolean;
  averageRating?: number;
  totalReviewCount?: number;
  profileUrl?: string;
  reviews?: FeaturableRawReview[];
  widget?: {
    averageRating?: number;
    totalReviewCount?: number;
    profileUrl?: string;
    reviews?: FeaturableRawReview[];
  };
  error?: string;
  message?: string;
}

async function fetchFeaturableReviews(
  widgetId: string,
  apiKey: string,
  fallbackUri: string,
  limit: number
): Promise<{
  reviews: GoogleReviewItem[];
  averageRating?: number;
  totalReviewCount?: number;
  profileUrl?: string;
  statusMessage?: string;
}> {
  const cleanId = widgetId.trim();
  if (!cleanId) return { reviews: [] };

  const endpoints = apiKey
    ? [
        `https://featurable.com/api/v2/widgets/${encodeURIComponent(cleanId)}`,
        `https://featurable.com/api/v1/widgets/${encodeURIComponent(cleanId)}`,
      ]
    : [
        `https://featurable.com/api/v1/widgets/${encodeURIComponent(cleanId)}`,
        `https://featurable.com/api/v2/widgets/${encodeURIComponent(cleanId)}`,
      ];

  let lastErr = "";
  for (const endpoint of endpoints) {
    try {
      const headers: Record<string, string> = { Accept: "application/json" };
      if (apiKey) headers["X-API-Key"] = apiKey;

      const res = await fetch(endpoint, {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        lastErr = `Featurable returned HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as FeaturableApiResponse;
      const rawList = data.reviews || data.widget?.reviews || [];
      if (!Array.isArray(rawList)) {
        lastErr = data.message || data.error || "Invalid Featurable payload.";
        continue;
      }

      const mapped = rawList
        .map<GoogleReviewItem | null>((item, idx) => {
          const comment = (item.comment || item.text || "").trim();
          const rating =
            typeof item.rating === "number"
              ? item.rating
              : mapStarRating(item.starRating);
          if (!comment && !rating) return null;
          const tsIso =
            item.updateTime ||
            item.createTime ||
            (typeof item.time === "number"
              ? new Date(item.time * 1000).toISOString()
              : undefined);
          return {
            id: item.reviewId || item.id || `featurable-${idx}`,
            authorName:
              item.reviewer?.displayName ||
              item.authorName ||
              "Google Reviewer",
            authorPhotoUrl: item.reviewer?.profilePhotoUrl || undefined,
            rating: Math.max(1, Math.min(5, Math.round(rating || 5))),
            comment: comment || `Rated ${rating}/5 stars on Google Maps.`,
            relativeTime:
              item.relativeTimeDescription ||
              (tsIso ? formatRelativeDate(tsIso) : "Google Maps"),
            publishTime: tsIso,
            googleMapsUri:
              item.googleMapsUri ||
              data.profileUrl ||
              data.widget?.profileUrl ||
              fallbackUri,
          };
        })
        .filter((x): x is GoogleReviewItem => x !== null)
        .sort((a, b) => {
          const ta = a.publishTime ? new Date(a.publishTime).getTime() : 0;
          const tb = b.publishTime ? new Date(b.publishTime).getTime() : 0;
          return tb - ta;
        })
        .slice(0, limit);

      return {
        reviews: mapped,
        averageRating: data.averageRating ?? data.widget?.averageRating,
        totalReviewCount: data.totalReviewCount ?? data.widget?.totalReviewCount,
        profileUrl: data.profileUrl ?? data.widget?.profileUrl,
      };
    } catch (err) {
      lastErr =
        err instanceof Error ? err.message : "Failed reaching Featurable API";
    }
  }

  return {
    reviews: [],
    statusMessage: lastErr || "Unable to fetch Featurable widget reviews.",
  };
}

function buildFallbackPayload(
  source: "unconfigured" | "error",
  message: string,
  extra?: Partial<GooglePlaceReviewsPayload>
): GooglePlaceReviewsPayload {
  return {
    ok: false,
    source,
    cached: false,
    placeId: env.googlePlaceId,
    displayName: "Radha Travel",
    rating: 0,
    userRatingCount: 0,
    googleMapsUri: DEFAULT_MAPS_URL,
    reviewsUri: DEFAULT_MAPS_URL,
    writeAReviewUri: DEFAULT_MAPS_URL,
    reviews: [],
    reviewsLimit: env.googleReviewsLimit,
    gbpOauthConfigured: isOauthConfigured(),
    gbpConnected: false,
    fetchedAt: new Date().toISOString(),
    message,
    ...extra,
  };
}

/**
 * GET /api/reviews/google/oauth/status
 * Shows OAuth configuration and live GBP connection state without exposing tokens.
 */
reviewsRouter.get("/google/oauth/status", async (_req: Request, res: Response) => {
  const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
  const session = await loadGbpSession(placeId);
  res.json({
    ok: true,
    placeId,
    oauthConfigured: isOauthConfigured(),
    gbpConnected: Boolean(session?.rtok || env.googleGbpRefreshToken),
    accountName: session?.accn || env.googleGbpAccountId || null,
    locationName: session?.locn || env.googleGbpLocationId || null,
    lastSyncedAt: session?.lref ? session.lref.toISOString() : null,
    lastError: session?.err || null,
    reviewsLimit: env.googleReviewsLimit,
  });
});

/**
 * GET /api/reviews/google/oauth/start
 * Starts Google Business Profile OAuth flow so owner can authorize live review reads.
 */
reviewsRouter.get("/google/oauth/start", async (req: Request, res: Response) => {
  if (!isOauthConfigured()) {
    res.status(400).json({
      ok: false,
      error:
        "GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET must be set on backend.",
    });
    return;
  }

  const returnToRaw = String(req.query.returnTo || `${env.frontendUrl}/admin`).trim();
  const returnTo = /^https?:\/\//i.test(returnToRaw)
    ? returnToRaw
    : `${env.frontendUrl}/admin`;
  const backendBase = getBackendBaseUrl(req);
  const redirectUri = `${backendBase}/api/reviews/google/oauth/callback`;
  const state = crypto.randomBytes(20).toString("hex");

  await cacheSetJson(
    `reviews:oauth:state:${state}`,
    { returnTo, redirectUri },
    OAUTH_STATE_TTL_SEC
  );

  const authParams = new URLSearchParams({
    client_id: env.googleOauthClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GBP_SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
  if (req.query.mode === "json") {
    res.json({ ok: true, authUrl, redirectUri });
    return;
  }
  res.redirect(authUrl);
});

/**
 * GET /api/reviews/google/oauth/callback
 * Exchanges OAuth code for refresh token, discovers Radha Travel location, stores in MongoDB.
 */
reviewsRouter.get(
  "/google/oauth/callback",
  async (req: Request, res: Response) => {
    const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
    const errorParam = String(req.query.error || "").trim();
    const code = String(req.query.code || "").trim();
    const state = String(req.query.state || "").trim();

    const stateData = state
      ? await cacheGetJson<{ returnTo: string; redirectUri: string }>(
          `reviews:oauth:state:${state}`
        )
      : null;

    const returnTo = stateData?.returnTo || `${env.frontendUrl}/admin`;
    const redirectUri =
      stateData?.redirectUri ||
      `${getBackendBaseUrl(req)}/api/reviews/google/oauth/callback`;

    if (errorParam) {
      res.status(400).send(
        `<!doctype html><html><body style="font-family:sans-serif;padding:24px;max-width:560px;margin:auto"><h2>Google Authorization Cancelled</h2><p>${escapeHtml(
          errorParam
        )}</p><a href="${escapeHtml(returnTo)}">Return to Admin</a></body></html>`
      );
      return;
    }

    if (!code || !stateData) {
      res.status(400).send(
        `<!doctype html><html><body style="font-family:sans-serif;padding:24px;max-width:560px;margin:auto"><h2>Invalid or Expired OAuth State</h2><p>Please restart Google Business connection from your Admin panel.</p><a href="${escapeHtml(
          returnTo
        )}">Return to Admin</a></body></html>`
      );
      return;
    }

    try {
      const tokenBody = new URLSearchParams({
        code,
        client_id: env.googleOauthClientId,
        client_secret: env.googleOauthClientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      });

      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenBody.toString(),
        signal: AbortSignal.timeout(9000),
      });
      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };

      if (!tokenRes.ok || !tokenJson.access_token) {
        throw new Error(
          tokenJson.error_description ||
            tokenJson.error ||
            `Token exchange failed (HTTP ${tokenRes.status})`
        );
      }

      const existing = await loadGbpSession(placeId);
      const refreshToken = tokenJson.refresh_token || existing?.rtok || null;
      const accessExp = new Date(
        Date.now() + Math.max(300, Number(tokenJson.expires_in || 3600)) * 1000
      );

      let saved = await saveGbpSession(placeId, {
        rtok: refreshToken,
        atok: tokenJson.access_token,
        aexp: accessExp,
        err: null,
      });

      let discoveryNote = "Connected cleanly.";
      try {
        const discovered = await discoverGbpAccountAndLocation(
          tokenJson.access_token,
          placeId,
          saved
        );
        saved = await loadGbpSession(placeId) || saved;
        discoveryNote = `Linked ${discovered.accountName} / ${discovered.locationName}.`;
      } catch (discErr) {
        const dMsg =
          discErr instanceof Error
            ? discErr.message
            : "Location discovery pending GBP quota approval.";
        await saveGbpSession(placeId, { err: dMsg });
        discoveryNote = `Token saved, pending GBP API access/discovery: ${dMsg}`;
      }

      await cacheInvalidatePrefix("reviews:google:");

      res.status(200).send(
        `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Google Business Connected</title></head>
  <body style="font-family:system-ui,-apple-system,sans-serif;padding:32px;max-width:560px;margin:40px auto;border:1px solid #e2e8f0;border-radius:16px">
    <h2 style="color:#06214c;margin-top:0">Google Business Profile Connected</h2>
    <p style="color:#334155;font-size:14px;line-height:1.6">${escapeHtml(
      discoveryNote
    )}</p>
    <p style="margin-top:20px">
      <a href="${escapeHtml(
        returnTo
      )}" style="display:inline-block;background:#06214c;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px">
        Return to Radha Admin
      </a>
    </p>
    <script>setTimeout(function(){ window.location.href = ${JSON.stringify(
      returnTo
    )}; }, 2200);</script>
  </body>
</html>`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OAuth callback failed";
      await saveGbpSession(placeId, { err: msg });
      res.status(500).send(
        `<!doctype html><html><body style="font-family:sans-serif;padding:24px;max-width:560px;margin:auto"><h2>Connection Error</h2><p>${escapeHtml(
          msg
        )}</p><a href="${escapeHtml(returnTo)}">Return to Admin</a></body></html>`
      );
    }
  }
);

/**
 * POST /api/reviews/google/oauth/disconnect
 * Clears stored GBP OAuth tokens & resets review cache.
 */
reviewsRouter.post(
  "/google/oauth/disconnect",
  async (_req: Request, res: Response) => {
    const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
    await saveGbpSession(placeId, {
      rtok: null,
      atok: null,
      aexp: null,
      accn: null,
      locn: null,
      err: null,
    });
    await cacheInvalidatePrefix("reviews:google:");
    res.json({ ok: true });
  }
);

/**
 * GET /api/reviews/curated
 * Lists temporary curated Google reviews (MongoDB `crv`) shown while GBP API quota is pending.
 */
reviewsRouter.get("/curated", async (_req: Request, res: Response) => {
  const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
  const items = await loadCuratedReviews(placeId, 20);
  res.json({ ok: true, count: items.length, items });
});

/**
 * POST /api/reviews/curated
 * Adds one review or bulk `items[]` (capped at latest 7) into MongoDB `crv`,
 * invalidating the cached `/api/reviews/google` response.
 */
reviewsRouter.post(
  "/curated",
  requireCrmAdminIfConfigured,
  async (req: Request, res: Response) => {
    const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
    const body = req.body as {
      replaceAll?: boolean;
      items?: Array<{
        authorName?: string;
        rating?: number;
        comment?: string;
        relativeTime?: string;
        googleMapsUri?: string;
        routeTaken?: string;
        sortOrder?: number;
      }>;
      authorName?: string;
      rating?: number;
      comment?: string;
      relativeTime?: string;
      googleMapsUri?: string;
      routeTaken?: string;
      sortOrder?: number;
    };

    const rawItems = Array.isArray(body.items) ? body.items : [body];
    const cleaned = rawItems
      .map((item, idx) => ({
        nam: String(item.authorName || "").trim(),
        rat: Math.max(1, Math.min(5, Math.round(Number(item.rating || 5)))),
        txt: String(item.comment || "").trim(),
        tim: String(item.relativeTime || "Google Review").trim() || "Google Review",
        url: String(item.googleMapsUri || "").trim() || null,
        rte:
          String(item.routeTaken || "Google Verified Review").trim() ||
          "Google Verified Review",
        srt:
          typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)
            ? item.sortOrder
            : idx + 1,
      }))
      .filter((x) => x.nam.length > 0 && x.txt.length > 0);

    if (cleaned.length === 0) {
      res.status(400).json({
        ok: false,
        error: "Please provide authorName and comment for each review.",
      });
      return;
    }

    if (isMongoConnected()) {
      if (body.replaceAll) {
        await CuratedGoogleReviewModel.deleteMany({ shk: "grev", pid: placeId });
      }
      const docs = await CuratedGoogleReviewModel.insertMany(
        cleaned.map((item) => ({
          shk: "grev",
          pid: placeId,
          ...item,
        }))
      );
      await cacheInvalidatePrefix("reviews:google:");
      const items = await loadCuratedReviews(placeId, 20);
      res.status(201).json({ ok: true, inserted: docs.length, items });
      return;
    }

    const prev = body.replaceAll ? [] : memoryCuratedReviews.get(placeId) || [];
    const inserted: GoogleReviewItem[] = cleaned.map((item, idx) => ({
      id: `mem-curated-${Date.now()}-${idx}`,
      authorName: item.nam,
      rating: item.rat,
      comment: item.txt,
      relativeTime: item.tim,
      googleMapsUri: item.url || DEFAULT_MAPS_URL,
    }));
    const next = [...inserted, ...prev];
    memoryCuratedReviews.set(placeId, next);
    await cacheInvalidatePrefix("reviews:google:");
    res.status(201).json({ ok: true, inserted: inserted.length, items: next });
  }
);

/**
 * DELETE /api/reviews/curated/:id
 * Removes a temporary curated review from MongoDB `crv` and refreshes cache.
 */
reviewsRouter.delete(
  "/curated/:id",
  requireCrmAdminIfConfigured,
  async (req: Request, res: Response) => {
    const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (isMongoConnected()) {
      await CuratedGoogleReviewModel.findByIdAndDelete(id).catch(() => null);
    } else {
      const prev = memoryCuratedReviews.get(placeId) || [];
      memoryCuratedReviews.set(
        placeId,
        prev.filter((item) => item.id !== id)
      );
    }
    await cacheInvalidatePrefix("reviews:google:");
    const items = await loadCuratedReviews(placeId, 20);
    res.json({ ok: true, items });
  }
);

/**
 * POST /api/reviews/featurable/config
 * Saves temporary Featurable Widget ID (+ optional API key) in MongoDB `gbs`.
 */
reviewsRouter.post(
  "/featurable/config",
  requireCrmAdminIfConfigured,
  async (req: Request, res: Response) => {
    const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
    const body = req.body as { widgetId?: string; apiKey?: string };
    const widgetId = String(body.widgetId || "").trim();
    const apiKey =
      body.apiKey !== undefined ? String(body.apiKey || "").trim() : undefined;

    await saveGbpSession(placeId, {
      fwid: widgetId || null,
      ...(apiKey !== undefined ? { fak: apiKey || null } : {}),
    });
    await cacheInvalidatePrefix("reviews:google:");
    res.json({ ok: true, featurableWidgetId: widgetId || null });
  }
);

/**
 * GET /api/reviews/google
 * Fetches live rating, review count, AI review summary, attribution links,
 * and latest 6-7 reviews (priority: Live GBP OAuth -> Places API -> Temporary Featurable -> Temporary MongoDB curated),
 * cached for 6 hours in Redis / in-memory store.
 */
reviewsRouter.get("/google", async (req: Request, res: Response) => {
  const forceRefresh =
    req.query.refresh === "1" || req.query.refresh === "true";
  const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
  const limit = env.googleReviewsLimit;
  const cacheKey = `reviews:google:${placeId}:v2`;

  if (!forceRefresh) {
    const cached = await cacheGetJson<GooglePlaceReviewsPayload>(cacheKey);
    if (cached && cached.ok) {
      res.json({ ...cached, cached: true });
      return;
    }
  }

  let placesData: PlacesNewApiResponse | null = null;
  let placesErrMsg = "";

  if (env.googlePlacesApiKey) {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(
      placeId
    )}`;
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "X-Goog-Api-Key": env.googlePlacesApiKey,
          "X-Goog-FieldMask":
            "id,displayName,rating,userRatingCount,reviews,reviewSummary,generativeSummary,googleMapsUri,googleMapsLinks",
        },
        signal: AbortSignal.timeout(8000),
      });
      const data = (await response.json()) as PlacesNewApiResponse;
      if (!response.ok || data.error) {
        placesErrMsg =
          data.error?.message ||
          `Google Places API returned HTTP ${response.status}`;
        console.warn(
          `[reviews/google] Upstream Places warning (${response.status}): ${placesErrMsg}`
        );
      } else {
        placesData = data;
      }
    } catch (err) {
      placesErrMsg =
        err instanceof Error ? err.message : "Failed to reach Google Places API";
      console.warn(`[reviews/google] Places request failed: ${placesErrMsg}`);
    }
  }

  const googleMapsUri = placesData?.googleMapsUri || DEFAULT_MAPS_URL;
  const reviewsUri = placesData?.googleMapsLinks?.reviewsUri || googleMapsUri;
  const writeAReviewUri =
    placesData?.googleMapsLinks?.writeAReviewUri || googleMapsUri;

  const gbpResult = await fetchLatestGbpReviews(placeId, reviewsUri, limit);
  const gbpSession = await loadGbpSession(placeId);
  const gbpConnected = Boolean(gbpSession?.rtok || env.googleGbpRefreshToken);
  const featurableWidgetId = (
    gbpSession?.fwid ||
    env.featurableWidgetId ||
    ""
  ).trim();
  const featurableApiKey = (
    gbpSession?.fak ||
    env.featurableApiKey ||
    ""
  ).trim();

  const placesMappedReviews: GoogleReviewItem[] = (placesData?.reviews || [])
    .reduce<GoogleReviewItem[]>((acc, item, idx) => {
      const comment = (
        item.text?.text ||
        item.originalText?.text ||
        ""
      ).trim();
      if (!comment && !item.rating) return acc;
      acc.push({
        id: item.name || `google-review-${idx}`,
        authorName: item.authorAttribution?.displayName || "Google User",
        authorPhotoUrl: item.authorAttribution?.photoUri || undefined,
        authorProfileUrl: item.authorAttribution?.uri || undefined,
        rating: typeof item.rating === "number" ? item.rating : 5,
        comment,
        relativeTime: item.relativePublishTimeDescription || undefined,
        publishTime: item.publishTime || undefined,
        googleMapsUri:
          item.googleMapsUri || placesData?.googleMapsUri || undefined,
      });
      return acc;
    }, [])
    .slice(0, limit);

  const liveReviews =
    gbpResult && gbpResult.reviews.length > 0
      ? gbpResult.reviews.slice(0, limit)
      : placesMappedReviews;

  // Temporary Bridge: Featurable -> MongoDB Curated `crv`, BOTH automatically replaced once live GBP API approves (>0)
  const featurableResult =
    liveReviews.length === 0 && featurableWidgetId
      ? await fetchFeaturableReviews(
          featurableWidgetId,
          featurableApiKey,
          reviewsUri,
          limit
        )
      : { reviews: [] };

  const curatedReviews =
    liveReviews.length === 0 && featurableResult.reviews.length === 0
      ? await loadCuratedReviews(placeId, limit)
      : [];

  const finalReviews =
    liveReviews.length > 0
      ? liveReviews
      : featurableResult.reviews.length > 0
        ? featurableResult.reviews
        : curatedReviews;

  const finalRating =
    typeof placesData?.rating === "number" && placesData.rating > 0
      ? placesData.rating
      : typeof gbpResult?.averageRating === "number"
        ? gbpResult.averageRating
        : typeof featurableResult.averageRating === "number"
          ? featurableResult.averageRating
          : 0;

  const finalCount =
    typeof placesData?.userRatingCount === "number" &&
    placesData.userRatingCount > 0
      ? placesData.userRatingCount
      : typeof gbpResult?.totalReviewCount === "number"
        ? gbpResult.totalReviewCount
        : typeof featurableResult.totalReviewCount === "number"
          ? featurableResult.totalReviewCount
          : 0;

  if (!placesData && finalReviews.length === 0) {
    res.json(
      buildFallbackPayload(
        !env.googlePlacesApiKey && !gbpConnected && !featurableWidgetId
          ? "unconfigured"
          : "error",
        gbpResult?.statusMessage ||
          featurableResult.statusMessage ||
          placesErrMsg ||
          "Google Places / GBP credentials are not configured on backend.",
        {
          gbpConnected,
          featurableConfigured: Boolean(featurableWidgetId),
          featurableWidgetId: featurableWidgetId || undefined,
          featurableStatusMessage: featurableResult.statusMessage,
          gbpAccountName: gbpResult?.accountName || gbpSession?.accn || undefined,
          gbpLocationName: gbpResult?.locationName || gbpSession?.locn || undefined,
          gbpStatusMessage: gbpResult?.statusMessage || gbpSession?.err || undefined,
        }
      )
    );
    return;
  }

  const resolvedSource: GooglePlaceReviewsPayload["source"] =
    gbpResult && gbpResult.reviews.length > 0
      ? "google_gbp_oauth"
      : placesMappedReviews.length > 0
        ? "google_places_new"
        : featurableResult.reviews.length > 0
          ? "featurable_temp"
          : curatedReviews.length > 0
            ? "google_curated_temp"
            : "google_places_new";

  const payload: GooglePlaceReviewsPayload = {
    ok: true,
    source: resolvedSource,
    cached: false,
    placeId: placesData?.id || placeId,
    displayName: placesData?.displayName?.text || "Radha Travel",
    rating: finalRating,
    userRatingCount: finalCount,
    reviewSummary: placesData?.reviewSummary?.text?.text?.trim() || undefined,
    reviewSummaryDisclosure:
      placesData?.reviewSummary?.disclosureText?.text?.trim() || undefined,
    generativeSummary:
      placesData?.generativeSummary?.overview?.text?.trim() || undefined,
    googleMapsUri,
    reviewsUri,
    writeAReviewUri,
    reviews: finalReviews,
    reviewsLimit: limit,
    temporaryCuratedCount: curatedReviews.length,
    featurableConfigured: Boolean(featurableWidgetId),
    featurableWidgetId: featurableWidgetId || undefined,
    featurableStatusMessage: featurableResult.statusMessage,
    gbpOauthConfigured: isOauthConfigured(),
    gbpConnected,
    gbpAccountName: gbpResult?.accountName || gbpSession?.accn || undefined,
    gbpLocationName: gbpResult?.locationName || gbpSession?.locn || undefined,
    gbpStatusMessage: gbpResult?.statusMessage || gbpSession?.err || undefined,
    fetchedAt: new Date().toISOString(),
  };

  await cacheSetJson(cacheKey, payload, GOOGLE_REVIEWS_CACHE_TTL_SEC);
  res.json(payload);
});
