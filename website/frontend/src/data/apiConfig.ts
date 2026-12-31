/**
 * Shared Backend API configuration for Radha Travels Frontend & CRM.
 * Set `VITE_API_URL` in Cloudflare Pages → Settings → Environment variables
 * (and redeploy) so production builds point to your live Render backend URL.
 */
const DEFAULT_DEV_API = "http://localhost:4000";
const DEFAULT_PROD_API = "https://radha-travel-backend.onrender.com";

const isLocalHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

const FALLBACK_API =
  import.meta.env.PROD && !isLocalHost ? DEFAULT_PROD_API : DEFAULT_DEV_API;

export const API_BASE = (
  import.meta.env.VITE_API_URL || FALLBACK_API
).replace(/\/+$/, "");

export const ADMIN_KEY = (import.meta.env.VITE_CRM_ADMIN_KEY || "").trim();

export function buildAdminHeaders(
  extra?: Record<string, string>,
  includeJsonContentType = false
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJsonContentType) {
    headers["Content-Type"] = "application/json";
  }
  if (ADMIN_KEY) {
    headers["x-admin-key"] = ADMIN_KEY;
  }
  if (extra) {
    Object.assign(headers, extra);
  }
  return headers;
}
