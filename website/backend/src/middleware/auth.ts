import type { NextFunction, Request, Response } from "express";
import { timingSafeEqual } from "crypto";
import { env } from "../config/env";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the shared secret header/query sent by MacroDroid or Cloud Telephony.
 * Supports: x-webhook-secret, x-api-key, Authorization: Bearer <secret>, or ?secret=<secret>
 * (query param fallback is handy for simple MacroDroid webhook URLs).
 */
export function requireWebhookSecret(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const expected = env.callWebhookSecret;
  if (!expected) {
    next();
    return;
  }

  const headerSecret =
    (typeof req.headers["x-webhook-secret"] === "string"
      ? req.headers["x-webhook-secret"]
      : "") ||
    (typeof req.headers["x-api-key"] === "string"
      ? req.headers["x-api-key"]
      : "") ||
    (typeof req.headers.authorization === "string" &&
    req.headers.authorization.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : "") ||
    (typeof req.query.secret === "string" ? req.query.secret : "");

  if (!headerSecret || !safeCompare(headerSecret.trim(), expected)) {
    res.status(401).json({
      ok: false,
      error: "Unauthorized webhook request. Missing or invalid webhook secret.",
    });
    return;
  }

  next();
}

/**
 * Optional CRM Admin API key guard for sensitive proxy endpoints (e.g. QR / logout / test send).
 * If CRM_ADMIN_API_KEY is empty in dev, requests are allowed through so local testing works immediately.
 */
export function requireCrmAdminIfConfigured(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!env.crmAdminApiKey) {
    next();
    return;
  }

  const provided =
    (typeof req.headers["x-admin-key"] === "string"
      ? req.headers["x-admin-key"]
      : "") ||
    (typeof req.headers.authorization === "string" &&
    req.headers.authorization.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : "") ||
    (typeof req.query.adminKey === "string" ? req.query.adminKey : "");

  if (!provided || !safeCompare(provided.trim(), env.crmAdminApiKey)) {
    res.status(401).json({
      ok: false,
      error: "Unauthorized CRM admin request.",
    });
    return;
  }

  next();
}
