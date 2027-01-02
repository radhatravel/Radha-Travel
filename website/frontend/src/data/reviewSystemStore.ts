export interface PublicReview {
  id: string;
  authorName: string;
  routeTaken: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  timeAgo: string;
  avatarUrl?: string;
  keywordsUsed?: string[];
  generatedBy?: "gemini" | "local" | "manual";
  profileUrl?: string;
}

import { API_BASE, buildAdminHeaders } from "./apiConfig";

export type KeywordCategory = "trip" | "fleet" | "experience";

export interface ReviewKeyword {
  id: string;
  label: string;
  category: KeywordCategory;
  enabled: boolean;
}

export type ReviewTone = "warm" | "pilgrimage" | "corporate";

export interface ReviewAdminConfig {
  geminiApiKey: string;
  geminiModel: string;
  businessAnchor: string;
  tone: ReviewTone;
  backendGenerateUrl: string;
  keywords: ReviewKeyword[];
}

export const GOOGLE_PROFILE_URL =
  "https://www.google.com/maps/place/Radha+Travel/@18.5194551,73.9770114,1164m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3bc2e984c247009f:0x75b308fb616cb8d!8m2!3d18.51945!4d73.9795863!16s%2Fg%2F11xt9dz_tt?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D";

export const REVIEWS_STORAGE_KEY = "radha_google_reviews_mock_v1";
export const ADMIN_CONFIG_STORAGE_KEY = "radha_review_admin_config_v1";
export const REVIEW_STORE_EVENT = "radha-review-store-updated";

export const DEFAULT_KEYWORDS: ReviewKeyword[] = [
  { id: "kw-ujjain", label: "Ujjain Trip", category: "trip", enabled: true },
  { id: "kw-goa", label: "Goa Tour", category: "trip", enabled: true },
  { id: "kw-ashtavinayak", label: "Ashtavinayak Darshan", category: "trip", enabled: true },
  { id: "kw-girnar", label: "Girnar & Somnath", category: "trip", enabled: true },
  { id: "kw-kashi", label: "Ayodhya & Kashi Yatra", category: "trip", enabled: true },
  { id: "kw-urbania", label: "AC Force Urbania", category: "fleet", enabled: true },
  { id: "kw-sleeper", label: "AC Sleeper Bus", category: "fleet", enabled: true },
  { id: "kw-mono", label: "Mono Bus", category: "fleet", enabled: true },
  { id: "kw-great", label: "Great Experience", category: "experience", enabled: true },
  { id: "kw-clean", label: "Clean & Hygienic Vehicle", category: "experience", enabled: true },
  { id: "kw-driver", label: "Polite & Safe Driver", category: "experience", enabled: true },
  { id: "kw-pickup", label: "On-Time Pune Pickup", category: "experience", enabled: true },
  { id: "kw-billing", label: "Transparent Billing", category: "experience", enabled: true },
  { id: "kw-family", label: "Family Friendly", category: "experience", enabled: true },
];

export const DEFAULT_ADMIN_CONFIG: ReviewAdminConfig = {
  geminiApiKey: "",
  geminiModel: "gemini-2.5-flash",
  businessAnchor: "Radha Travels, Hadapsar, Pune",
  tone: "warm",
  backendGenerateUrl: "",
  keywords: DEFAULT_KEYWORDS,
};

export const INITIAL_MOCK_REVIEWS: PublicReview[] = [
  {
    id: "mock-g-1",
    authorName: "Rohan Kulkarni",
    routeTaken: "Ujjain Trip",
    rating: 5,
    comment:
      "Booked AC Sleeper seats from Hadapsar for our Ujjain trip. Departure was on time at 2 AM, the AC cabin stayed cool throughout, and the driver handled both jyotirlinga stops calmly.",
    timeAgo: "5 days ago",
    avatarUrl: "/images/reviews/reviewer-1.webp",
    keywordsUsed: ["Ujjain Trip", "AC Sleeper Bus", "On-Time Pune Pickup"],
  },
  {
    id: "mock-g-2",
    authorName: "Sneha Deshmukh",
    routeTaken: "Goa Tour",
    rating: 5,
    comment:
      "Had a great experience with Radha Travels on our Pune to Goa tour in the 17-seater AC Force Urbania. Clean vehicle, polite driver, and transparent billing with zero hidden charges.",
    timeAgo: "2 weeks ago",
    avatarUrl: "/images/reviews/reviewer-2.webp",
    keywordsUsed: ["Goa Tour", "AC Force Urbania", "Great Experience"],
  },
  {
    id: "mock-g-3",
    authorName: "Amit Joshi",
    routeTaken: "Ashtavinayak Darshan",
    rating: 5,
    comment:
      "Smooth 2-day Ashtavinayak Darshan with our family. Quick WhatsApp updates from Akshay and team before departure, punctual Pune pickup, and courteous service throughout.",
    timeAgo: "3 weeks ago",
    avatarUrl: "/images/reviews/reviewer-3.webp",
    keywordsUsed: ["Ashtavinayak Darshan", "Family Friendly"],
  },
  {
    id: "mock-g-4",
    authorName: "Priya Patil",
    routeTaken: "AC Force Urbania",
    rating: 5,
    comment:
      "Hired an AC Force Urbania from Hadapsar, Pune for an outstation family function. Driver arrived early and vehicle cleanliness and seating comfort were excellent.",
    timeAgo: "1 month ago",
    keywordsUsed: ["AC Force Urbania", "Clean & Hygienic Vehicle"],
  },
];

function notifyStoreUpdate() {
  window.dispatchEvent(new Event(REVIEW_STORE_EVENT));
}

export function loadAdminConfig(): ReviewAdminConfig {
  try {
    const raw = window.localStorage.getItem(ADMIN_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ReviewAdminConfig>;
    return {
      ...DEFAULT_ADMIN_CONFIG,
      ...parsed,
      keywords:
        Array.isArray(parsed.keywords) && parsed.keywords.length > 0
          ? parsed.keywords
          : DEFAULT_KEYWORDS,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export function saveAdminConfig(config: ReviewAdminConfig) {
  try {
    window.localStorage.setItem(ADMIN_CONFIG_STORAGE_KEY, JSON.stringify(config));
    notifyStoreUpdate();
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPublicReviews(): PublicReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return INITIAL_MOCK_REVIEWS;
    const parsed = JSON.parse(raw) as PublicReview[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_MOCK_REVIEWS;
    }
    const avatarById = new Map(
      INITIAL_MOCK_REVIEWS.map((item) => [item.id, item.avatarUrl])
    );
    return parsed.map((item) => {
      const rawAvatar = item.avatarUrl || avatarById.get(item.id);
      const avatarUrl = rawAvatar?.replace(
        /(\/images\/reviews\/reviewer-\d+)\.jpg$/i,
        "$1.webp"
      );
      return {
        ...item,
        avatarUrl,
      };
    });
  } catch {
    return INITIAL_MOCK_REVIEWS;
  }
}

export function savePublicReviews(reviews: PublicReview[]) {
  try {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    notifyStoreUpdate();
  } catch {
    // Ignore storage quota errors
  }
}

const ANGLES = [
  "Focus on travel comfort, smooth highway driving, and hassle-free darshan or sightseeing.",
  "Highlight punctuality from Hadapsar Pune, clean vehicle cabin, and clear pricing.",
  "Emphasize warm group coordination by Akshay and team and memorable family travel.",
  "Keep it crisp, conversational, and enthusiastic like a genuine Google Maps local guide review.",
  "Mention reliable AC performance, comfortable pushback/sleeper seating, and safe driving.",
];

const OPENERS = [
  "Had a wonderful trip with Radha Travels from Pune.",
  "Recently travelled with Radha Travels (Hadapsar, Pune) and genuinely loved the service.",
  "Our group booked with Radha Travels in Pune and everything went seamlessly from pickup to drop.",
  "Truly impressed by Radha Travels Pune on our recent journey.",
  "One of the smoothest bus and Urbania bookings we have done from Hadapsar, Pune.",
];

const CLOSERS = [
  "Would happily book with Akshay and team again for future yatras.",
  "Highly recommended for families and group tours starting from Pune.",
  "Clear billing with zero surprises—definitely our go-to travels in Pune.",
  "Thank you Radha Travels for making the whole trip relaxed and memorable.",
];

function composeUniqueLocalSeoReview(
  keywords: string[],
  rating: number,
  tone: ReviewTone,
  businessAnchor: string
): string {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const list = keywords.length > 0 ? keywords : ["Great Experience", "AC Force Urbania"];
  const joined =
    list.length === 1
      ? list[0]
      : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;

  const toneLine =
    tone === "pilgrimage"
      ? `Everything for our ${joined.toLowerCase()} was coordinated peacefully without any rush.`
      : tone === "corporate"
      ? `The team appreciated ${joined.toLowerCase()}, punctual reporting, and accurate billing.`
      : `Standout highlights were ${joined.toLowerCase()} throughout the journey with ${businessAnchor}.`;

  const ratingNote =
    rating >= 5
      ? pick(CLOSERS)
      : "Good value and dependable coordination from pickup to return.";

  return `${pick(OPENERS)} ${toneLine} ${ratingNote}`.trim();
}

export interface GenerateReviewResult {
  text: string;
  source: "gemini" | "backend" | "local";
  warning?: string;
}

/**
 * Generates a fresh, unique SEO-friendly review from selected keywords.
 * Priority: Backend Proxy URL -> Direct Gemini API Key (Admin) -> Varied Local SEO Composer fallback.
 */
export async function generateSeoReview(params: {
  keywords: string[];
  rating: number;
  authorName?: string;
  config: ReviewAdminConfig;
}): Promise<GenerateReviewResult> {
  const { keywords, rating, authorName, config } = params;
  const effectiveKeywords =
    keywords.length > 0 ? keywords : ["Great Experience", "Radha Travels Pune"];
  const angle = ANGLES[Math.floor(Math.random() * ANGLES.length)];
  const variationToken = Math.floor(1000 + Math.random() * 9000);

  const prompt = [
    `Write ONE fresh, authentic, human-sounding Google Maps customer review for "${config.businessAnchor}".`,
    `Rating: ${rating} out of 5 stars.`,
    authorName?.trim() ? `Reviewer name context: ${authorName.trim()}.` : "",
    `Tone style: ${config.tone}.`,
    `Creative angle (#${variationToken}): ${angle}`,
    `Must naturally include these selected keywords/phrases for local SEO: ${effectiveKeywords.join(", ")}.`,
    `Rules:`,
    `- 38 to 65 words, single natural paragraph.`,
    `- Sound like a real passenger from Pune/Maharashtra (no hashtags, no emojis, no exclamation spam, no quotation marks, no AI buzzwords).`,
    `- Mention Radha Travels or Pune naturally once.`,
    `- Return ONLY the review text.`,
  ]
    .filter(Boolean)
    .join("\n");

  // 1. Backend proxy mode (recommended for production)
  if (config.backendGenerateUrl.trim()) {
    try {
      const res = await fetch(config.backendGenerateUrl.trim(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keywords: effectiveKeywords,
          rating,
          authorName,
          tone: config.tone,
          prompt,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { review?: string; text?: string };
        const text = (data.review || data.text || "").trim();
        if (text) return { text, source: "backend" };
      }
    } catch {
      // Fall through cleanly
    }
  }

  // 2. Direct Gemini API mode (configured in Admin Panel)
  const apiKey = config.geminiApiKey.trim();
  if (apiKey) {
    const model = config.geminiModel || "gemini-2.5-flash";
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.95,
            topP: 0.92,
            maxOutputTokens: 160,
          },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        return {
          text: composeUniqueLocalSeoReview(
            effectiveKeywords,
            rating,
            config.tone,
            config.businessAnchor
          ),
          source: "local",
          warning: `Gemini API returned HTTP ${res.status}. Used instant offline SEO composer (${errBody.slice(0, 80)}).`,
        };
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const generated =
        json.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join(" ")
          .replace(/^["“]|["”]$/g, "")
          .trim() ?? "";

      if (generated) {
        return { text: generated, source: "gemini" };
      }
    } catch (err) {
      return {
        text: composeUniqueLocalSeoReview(
          effectiveKeywords,
          rating,
          config.tone,
          config.businessAnchor
        ),
        source: "local",
        warning: `Could not reach Gemini API (${err instanceof Error ? err.message : "network error"}). Used offline SEO composer.`,
      };
    }
  }

  // 3. Instant SEO Composer fallback when no API key is configured yet
  return {
    text: composeUniqueLocalSeoReview(
      effectiveKeywords,
      rating,
      config.tone,
      config.businessAnchor
    ),
    source: "local",
  };
}

export async function testGeminiApiKey(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return { ok: false, message: "Please paste a Gemini API key first." };
  }
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model || "gemini-2.5-flash"
    )}:generateContent?key=${encodeURIComponent(cleanKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Reply strictly with OK" }] }],
        generationConfig: { maxOutputTokens: 8 },
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        message: `Gemini API check failed (HTTP ${res.status}). Check key & restrictions.`,
      };
    }
    return {
      ok: true,
      message: `Connected cleanly to ${model || "gemini-2.5-flash"}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Network error testing key: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }
}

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

export interface GooglePlaceSummaryData {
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
  reviewsLimit?: number;
  temporaryCuratedCount?: number;
  featurableConfigured?: boolean;
  featurableWidgetId?: string;
  featurableStatusMessage?: string;
  gbpOauthConfigured?: boolean;
  gbpConnected?: boolean;
  gbpAccountName?: string;
  gbpLocationName?: string;
  gbpStatusMessage?: string;
  fetchedAt: string;
  message?: string;
}

export async function saveFeaturableWidgetConfig(
  widgetId: string,
  apiKey?: string
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/reviews/featurable/config`, {
      method: "POST",
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify({ widgetId, apiKey }),
    });
    if (res.ok) {
      cachedGooglePlaceData = null;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export interface CreateCuratedReviewInput {
  authorName: string;
  rating: number;
  comment: string;
  relativeTime?: string;
  googleMapsUri?: string;
}

export async function fetchCuratedGoogleReviews(): Promise<GoogleReviewItem[]> {
  try {
    const res = await fetch(`${API_BASE}/api/reviews/curated`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; items?: GoogleReviewItem[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function createCuratedGoogleReview(
  input: CreateCuratedReviewInput
): Promise<GoogleReviewItem[] | null> {
  try {
    const res = await fetch(`${API_BASE}/api/reviews/curated`, {
      method: "POST",
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify(input),
    });
    if (!res.ok) return null;
    cachedGooglePlaceData = null;
    const data = (await res.json()) as { items?: GoogleReviewItem[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function deleteCuratedGoogleReview(
  id: string
): Promise<GoogleReviewItem[] | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/reviews/curated/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: buildAdminHeaders(),
      }
    );
    if (!res.ok) return null;
    cachedGooglePlaceData = null;
    const data = (await res.json()) as { items?: GoogleReviewItem[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return null;
  }
}

export function getGoogleBusinessConnectUrl(returnTo?: string): string {
  const target = returnTo || (typeof window !== "undefined" ? window.location.href : "");
  return `${API_BASE}/api/reviews/google/oauth/start${
    target ? `?returnTo=${encodeURIComponent(target)}` : ""
  }`;
}

export async function disconnectGoogleBusiness(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/reviews/google/oauth/disconnect`, {
      method: "POST",
    });
    if (res.ok) {
      cachedGooglePlaceData = null;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

let cachedGooglePlaceData: GooglePlaceSummaryData | null = null;
let googlePlacePromise: Promise<GooglePlaceSummaryData | null> | null = null;

export async function fetchGooglePlaceReviews(
  forceRefresh = false
): Promise<GooglePlaceSummaryData | null> {
  if (!forceRefresh && cachedGooglePlaceData?.ok) {
    return cachedGooglePlaceData;
  }
  if (!forceRefresh && googlePlacePromise) {
    return googlePlacePromise;
  }

  const run = async (): Promise<GooglePlaceSummaryData | null> => {
    try {
      const url = `${API_BASE}/api/reviews/google${forceRefresh ? "?refresh=1" : ""}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const data = (await res.json()) as GooglePlaceSummaryData;
      if (data && data.ok) {
        cachedGooglePlaceData = data;
      }
      return data;
    } catch {
      return null;
    } finally {
      googlePlacePromise = null;
    }
  };

  googlePlacePromise = run();
  return googlePlacePromise;
}

export function mergeGoogleAndLocalReviews(
  googleReviews: GoogleReviewItem[] | undefined,
  localReviews: PublicReview[],
  excludeMock = false
): PublicReview[] {
  const effectiveLocal = excludeMock
    ? localReviews.filter((item) => !item.id.startsWith("mock-g-"))
    : localReviews;

  if (!googleReviews || googleReviews.length === 0) {
    return effectiveLocal;
  }
  const seen = new Set<string>();
  const mappedGoogle: PublicReview[] = googleReviews.map((item) => {
    const key = `${item.authorName.toLowerCase()}::${item.comment.slice(0, 48).toLowerCase()}`;
    seen.add(key);
    return {
      id: item.id,
      authorName: item.authorName,
      avatarUrl: item.authorPhotoUrl,
      rating: Math.max(1, Math.min(5, Math.round(item.rating || 5))) as 1 | 2 | 3 | 4 | 5,
      routeTaken: "Google Verified Review",
      comment: item.comment,
      timeAgo: item.relativeTime || "Google Maps",
      profileUrl: item.googleMapsUri || item.authorProfileUrl,
      keywordsUsed: ["Google Maps", "Verified Yatri"],
    };
  });

  const filteredLocal = effectiveLocal.filter((localItem) => {
    const key = `${localItem.authorName.toLowerCase()}::${localItem.comment.slice(0, 48).toLowerCase()}`;
    return !seen.has(key);
  });

  return [...mappedGoogle, ...filteredLocal];
}
