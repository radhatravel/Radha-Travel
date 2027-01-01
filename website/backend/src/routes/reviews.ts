import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import { cacheGetJson, cacheSetJson } from "../db/redis";

export const reviewsRouter = Router();

const GOOGLE_REVIEWS_CACHE_TTL_SEC = 6 * 60 * 60; // 6 hours
const DEFAULT_MAPS_URL =
  "https://www.google.com/maps/place/?q=place_id:ChIJnwBHwoTpwjsRjcsWto8wWwc";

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
  source: "google_places_new" | "unconfigured" | "error";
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
  fetchedAt: string;
  message?: string;
}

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

function buildFallbackPayload(
  source: "unconfigured" | "error",
  message: string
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
    fetchedAt: new Date().toISOString(),
    message,
  };
}

/**
 * GET /api/reviews/google
 * Fetches live rating, review count, AI review summary, attribution links,
 * and any returned individual Google reviews via Places API (New),
 * cached for 6 hours in Redis / in-memory store.
 */
reviewsRouter.get("/google", async (req: Request, res: Response) => {
  const forceRefresh =
    req.query.refresh === "1" || req.query.refresh === "true";
  const placeId = env.googlePlaceId || "ChIJnwBHwoTpwjsRjcsWto8wWwc";
  const cacheKey = `reviews:google:${placeId}`;

  if (!forceRefresh) {
    const cached = await cacheGetJson<GooglePlaceReviewsPayload>(cacheKey);
    if (cached && cached.ok) {
      res.json({ ...cached, cached: true });
      return;
    }
  }

  if (!env.googlePlacesApiKey) {
    res.json(
      buildFallbackPayload(
        "unconfigured",
        "GOOGLE_PLACES_API_KEY is not configured on backend."
      )
    );
    return;
  }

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
      const errMsg =
        data.error?.message || `Google Places API returned HTTP ${response.status}`;
      console.warn(`[reviews/google] Upstream error (${response.status}): ${errMsg}`);
      res.json(buildFallbackPayload("error", errMsg));
      return;
    }

    const mappedReviews: GoogleReviewItem[] = (data.reviews || []).reduce<
      GoogleReviewItem[]
    >((acc, item, idx) => {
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
        googleMapsUri: item.googleMapsUri || data.googleMapsUri || undefined,
      });
      return acc;
    }, []);

    const googleMapsUri = data.googleMapsUri || DEFAULT_MAPS_URL;
    const payload: GooglePlaceReviewsPayload = {
      ok: true,
      source: "google_places_new",
      cached: false,
      placeId: data.id || placeId,
      displayName: data.displayName?.text || "Radha Travel",
      rating: typeof data.rating === "number" ? data.rating : 0,
      userRatingCount:
        typeof data.userRatingCount === "number" ? data.userRatingCount : 0,
      reviewSummary: data.reviewSummary?.text?.text?.trim() || undefined,
      reviewSummaryDisclosure:
        data.reviewSummary?.disclosureText?.text?.trim() || undefined,
      generativeSummary:
        data.generativeSummary?.overview?.text?.trim() || undefined,
      googleMapsUri,
      reviewsUri: data.googleMapsLinks?.reviewsUri || googleMapsUri,
      writeAReviewUri:
        data.googleMapsLinks?.writeAReviewUri || googleMapsUri,
      reviews: mappedReviews,
      fetchedAt: new Date().toISOString(),
    };

    await cacheSetJson(cacheKey, payload, GOOGLE_REVIEWS_CACHE_TTL_SEC);
    res.json(payload);
  } catch (err) {
    const errMsg =
      err instanceof Error ? err.message : "Failed to reach Google Places API";
    console.warn(`[reviews/google] Request failed: ${errMsg}`);
    res.json(buildFallbackPayload("error", errMsg));
  }
});
