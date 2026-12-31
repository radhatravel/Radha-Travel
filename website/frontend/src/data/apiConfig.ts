/**
 * Shared Backend API configuration for Radha Travels Frontend & CRM.
 * Set `VITE_API_URL` in Cloudflare Pages → Settings → Environment variables
 * (and redeploy) so production builds point to your live Render backend URL.
 */
const DEFAULT_DEV_API = "http://localhost:4000";

export const API_BASE = (
  import.meta.env.VITE_API_URL || DEFAULT_DEV_API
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
