import { Router } from "express";
import {
  cacheGetJson,
  cacheInvalidatePrefix,
  cacheSetJson,
} from "../db/redis";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore, type PackageRecord } from "../services/dataStore";

export const packagesRouter = Router();
const PACKAGES_CACHE_TTL_SEC = 900;

packagesRouter.get("/", async (req, res) => {
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const publishedOnly = req.query.publishedOnly === "true";
  const cacheKey = `pac:list:${category || "all"}:${publishedOnly}`;

  const cached = await cacheGetJson<PackageRecord[]>(cacheKey);
  res.setHeader(
    "Cache-Control",
    "public, max-age=60, stale-while-revalidate=300"
  );
  if (cached) {
    res.json({ ok: true, cached: true, count: cached.length, items: cached });
    return;
  }

  const items = await dataStore.listPackages({ category, publishedOnly });
  await cacheSetJson(cacheKey, items, PACKAGES_CACHE_TTL_SEC);
  res.json({ ok: true, cached: false, count: items.length, items });
});

packagesRouter.get("/:slug", async (req, res) => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const cacheKey = `pac:slug:${slug}`;

  const cached = await cacheGetJson<PackageRecord>(cacheKey);
  res.setHeader(
    "Cache-Control",
    "public, max-age=60, stale-while-revalidate=300"
  );
  if (cached) {
    res.json({ ok: true, cached: true, item: cached });
    return;
  }

  const pkg = await dataStore.getPackageBySlug(slug);
  if (!pkg) {
    res.status(404).json({ ok: false, error: "Package not found" });
    return;
  }
  await cacheSetJson(cacheKey, pkg, PACKAGES_CACHE_TTL_SEC);
  res.json({ ok: true, cached: false, item: pkg });
});

packagesRouter.put(
  "/:slug",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
    const body = (req.body ?? {}) as Partial<PackageRecord>;
    if (!body.title || !body.locationName) {
      res
        .status(400)
        .json({ ok: false, error: "title and locationName are required" });
      return;
    }
    const saved = await dataStore.upsertPackage({
      ...(body as PackageRecord),
      id: body.id || slug,
      slug,
    });
    await cacheInvalidatePrefix("pac:");
    res.json({ ok: true, item: saved });
  }
);
