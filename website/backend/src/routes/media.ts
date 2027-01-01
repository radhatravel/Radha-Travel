import { v2 as cloudinary } from "cloudinary";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import {
  cacheGetJson,
  cacheInvalidatePrefix,
  cacheSetJson,
} from "../db/redis";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore, type MediaAssetRecord } from "../services/dataStore";

const MEDIA_CACHE_TTL_SEC = 600;

export const mediaRouter = Router();

function getMissingCloudinaryVars(): string[] {
  const missing: string[] = [];
  if (!env.cloudinaryCloudName) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!env.cloudinaryApiKey) missing.push("CLOUDINARY_API_KEY");
  if (!env.cloudinaryApiSecret) missing.push("CLOUDINARY_API_SECRET");
  return missing;
}

function ensureCloudinaryConfigured(): boolean {
  if (getMissingCloudinaryVars().length > 0) return false;
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
  return true;
}

/**
 * Reports whether Cloudinary CDN credentials are ready (never exposes API secret).
 */
mediaRouter.get("/status", (_req, res) => {
  const missing = getMissingCloudinaryVars();
  res.json({
    ok: true,
    configured: missing.length === 0,
    cloudNameSet: Boolean(env.cloudinaryCloudName),
    apiKeySet: Boolean(env.cloudinaryApiKey),
    apiSecretSet: Boolean(env.cloudinaryApiSecret),
    missing,
    folder: env.cloudinaryFolder,
  });
});

/**
 * Generates a short-lived Cloudinary signed upload payload using the official `cloudinary` SDK.
 * Browser uploads images DIRECTLY to Cloudinary CDN, then calls POST /api/media to persist
 * only secureUrl + publicId in MongoDB `med`.
 */
mediaRouter.post("/signature", requireCrmAdminIfConfigured, (req, res) => {
  if (!ensureCloudinaryConfigured()) {
    const missing = getMissingCloudinaryVars();
    res.status(503).json({
      ok: false,
      error: `Cloudinary is not fully configured. Missing: ${missing.join(", ")}`,
      missing,
    });
    return;
  }

  const category =
    typeof req.body?.category === "string"
      ? req.body.category.replace(/[^a-z0-9_-]/gi, "").toLowerCase() || "gallery"
      : "gallery";
  const folder = `${env.cloudinaryFolder}/${category}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = cloudinary.utils.api_sign_request(
    { folder, timestamp },
    env.cloudinaryApiSecret
  );

  res.json({
    ok: true,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
  });
});

const serverUploadSchema = z.object({
  file: z.string().min(1),
  category: z
    .enum(["package", "vehicle", "gallery", "blog", "offer", "misc"])
    .default("gallery"),
  caption: z.string().max(300).default(""),
});

/**
 * Server-side Cloudinary SDK upload endpoint (base64 data URI -> Cloudinary CDN -> MongoDB `med`).
 */
mediaRouter.post("/upload", requireCrmAdminIfConfigured, async (req, res) => {
  if (!ensureCloudinaryConfigured()) {
    const missing = getMissingCloudinaryVars();
    res.status(503).json({
      ok: false,
      error: `Cloudinary is not fully configured. Missing: ${missing.join(", ")}`,
      missing,
    });
    return;
  }

  const parsed = serverUploadSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: "Invalid image upload payload" });
    return;
  }

  const folder = `${env.cloudinaryFolder}/${parsed.data.category}`;
  try {
    const uploaded = await cloudinary.uploader.upload(parsed.data.file, {
      folder,
      resource_type: "image",
    });

    const asset = await dataStore.saveMediaAsset({
      publicId: uploaded.public_id,
      secureUrl: uploaded.secure_url,
      folder,
      resourceType: uploaded.resource_type || "image",
      category: parsed.data.category,
      caption: parsed.data.caption,
      width: typeof uploaded.width === "number" ? uploaded.width : null,
      height: typeof uploaded.height === "number" ? uploaded.height : null,
      bytes: typeof uploaded.bytes === "number" ? uploaded.bytes : null,
    });

    await cacheInvalidatePrefix("med:");
    res.status(201).json({ ok: true, asset });
  } catch (err: unknown) {
    const e = err as { message?: string; error?: { message?: string } };
    const message =
      (err instanceof Error && err.message) ||
      e?.error?.message ||
      e?.message ||
      "Cloudinary upload failed";
    res.status(502).json({ ok: false, error: message });
  }
});

const registerMediaSchema = z.object({
  publicId: z.string().min(1),
  secureUrl: z.string().url(),
  folder: z.string().default(env.cloudinaryFolder),
  resourceType: z.string().default("image"),
  category: z
    .enum(["package", "vehicle", "gallery", "blog", "offer", "misc"])
    .default("gallery"),
  caption: z.string().max(300).default(""),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  bytes: z.number().int().positive().nullable().optional(),
});

mediaRouter.post("/", requireCrmAdminIfConfigured, async (req, res) => {
  const parsed = registerMediaSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: "Invalid media asset payload" });
    return;
  }

  const asset = await dataStore.saveMediaAsset({
    ...parsed.data,
    width: parsed.data.width ?? null,
    height: parsed.data.height ?? null,
    bytes: parsed.data.bytes ?? null,
  });
  await cacheInvalidatePrefix("med:");
  res.status(201).json({ ok: true, asset });
});

/**
 * Public read endpoint so GallerySection / GalleryPage display Cloudinary CDN photos cleanly.
 */
mediaRouter.get("/", async (req, res) => {
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const limitRaw = Number(req.query.limit);
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.min(Math.floor(limitRaw), 200)
      : 100;
  const cacheKey = `med:list:${category || "all"}:${limit}`;

  res.setHeader("Cache-Control", "no-store, max-age=0");
  const cached = await cacheGetJson<MediaAssetRecord[]>(cacheKey);
  if (cached) {
    res.json({ ok: true, cached: true, items: cached });
    return;
  }

  const items = await dataStore.listMediaAssets(category, limit);
  await cacheSetJson(cacheKey, items, MEDIA_CACHE_TTL_SEC);
  res.json({ ok: true, cached: false, items });
});

async function handleDeleteMedia(idOrPublicId: string, fallbackPublicId?: string) {
  const deleted = await dataStore.deleteMediaAsset(idOrPublicId, fallbackPublicId);
  await cacheInvalidatePrefix("med:");

  const publicId = deleted?.publicId || fallbackPublicId || idOrPublicId;
  let cloudinaryDeleted = false;

  if (ensureCloudinaryConfigured() && publicId) {
    try {
      const destroyRes = await cloudinary.uploader.destroy(publicId, {
        resource_type: deleted?.resourceType || "image",
      });
      cloudinaryDeleted =
        destroyRes?.result === "ok" || destroyRes?.result === "not found";
    } catch {
      cloudinaryDeleted = false;
    }
  }

  return { deleted, cloudinaryDeleted };
}

mediaRouter.delete("/", requireCrmAdminIfConfigured, async (req, res) => {
  const rawId =
    (typeof req.query.id === "string" && req.query.id) ||
    (typeof req.body?.id === "string" && req.body.id) ||
    (typeof req.query.publicId === "string" && req.query.publicId) ||
    (typeof req.body?.publicId === "string" && req.body.publicId) ||
    "";
  const rawPublicId =
    (typeof req.query.publicId === "string" && req.query.publicId) ||
    (typeof req.body?.publicId === "string" && req.body.publicId) ||
    "";

  if (!rawId.trim() && !rawPublicId.trim()) {
    res.status(400).json({ ok: false, error: "Media id or publicId required" });
    return;
  }

  const { deleted, cloudinaryDeleted } = await handleDeleteMedia(
    (rawId || rawPublicId).trim(),
    rawPublicId.trim() || undefined
  );
  if (!deleted && !cloudinaryDeleted) {
    res.status(404).json({ ok: false, error: "Media asset not found" });
    return;
  }
  res.json({ ok: true, deleted, cloudinaryDeleted });
});

mediaRouter.delete("/:id", requireCrmAdminIfConfigured, async (req, res) => {
  const rawId = decodeURIComponent(String(req.params.id ?? "")).trim();
  if (!rawId) {
    res.status(400).json({ ok: false, error: "Media id or publicId required" });
    return;
  }

  const { deleted, cloudinaryDeleted } = await handleDeleteMedia(rawId);
  if (!deleted) {
    res.status(404).json({ ok: false, error: "Media asset not found" });
    return;
  }
  res.json({ ok: true, deleted, cloudinaryDeleted });
});
