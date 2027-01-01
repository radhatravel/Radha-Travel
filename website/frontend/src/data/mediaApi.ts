import { API_BASE, buildAdminHeaders } from "./apiConfig";
import type { CrmGalleryItem } from "./crmContentData";

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  return buildAdminHeaders(extra);
}

export interface CloudinaryStatus {
  configured: boolean;
  cloudNameSet: boolean;
  apiKeySet: boolean;
  apiSecretSet: boolean;
  missing: string[];
  folder: string;
}

interface MediaAssetDto {
  id: string;
  publicId: string;
  secureUrl: string;
  folder: string;
  resourceType: string;
  category: string;
  caption: string;
  width: number | null;
  height: number | null;
  bytes: number | null;
  createdAt: string;
}

function mapMediaAssetToGalleryItem(asset: MediaAssetDto): CrmGalleryItem {
  return {
    id: asset.id || asset.publicId,
    publicId: asset.publicId,
    title: asset.caption || "Trip Photo",
    category: "Pilgrimage",
    location: "India",
    image: asset.secureUrl,
    featured: true,
    storage: "cloudinary",
  };
}

function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => {
    window.clearTimeout(timer);
  });
}

export async function fetchCloudinaryStatus(): Promise<CloudinaryStatus | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/api/media/status`, {
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      configured?: boolean;
      cloudNameSet?: boolean;
      apiKeySet?: boolean;
      apiSecretSet?: boolean;
      missing?: string[];
      folder?: string;
    };
    if (!data.ok) return null;
    return {
      configured: Boolean(data.configured),
      cloudNameSet: Boolean(data.cloudNameSet),
      apiKeySet: Boolean(data.apiKeySet),
      apiSecretSet: Boolean(data.apiSecretSet),
      missing: Array.isArray(data.missing) ? data.missing : [],
      folder: data.folder || "radha-travels",
    };
  } catch {
    return null;
  }
}

export async function fetchCloudGalleryItems(): Promise<CrmGalleryItem[] | null> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE}/api/media?category=gallery&limit=100&_t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      items?: MediaAssetDto[];
    };
    if (!data.ok || !Array.isArray(data.items)) return null;
    return data.items.map(mapMediaAssetToGalleryItem);
  } catch {
    return null;
  }
}

export function mergeGalleryWithCloud(
  localItems: CrmGalleryItem[],
  cloudItems: CrmGalleryItem[]
): CrmGalleryItem[] {
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  const merged: CrmGalleryItem[] = [];

  for (const item of cloudItems) {
    if (!item.image || seenUrls.has(item.image) || seenIds.has(item.id)) {
      continue;
    }
    seenUrls.add(item.image);
    seenIds.add(item.id);
    if (item.publicId) seenIds.add(item.publicId);
    merged.push(item);
  }

  for (const item of localItems) {
    if (
      item.storage === "cloudinary" ||
      /res\.cloudinary\.com/i.test(item.image || "")
    ) {
      continue;
    }
    if (
      !item.image ||
      seenUrls.has(item.image) ||
      seenIds.has(item.id) ||
      (item.publicId && seenIds.has(item.publicId))
    ) {
      continue;
    }
    seenUrls.add(item.image);
    seenIds.add(item.id);
    merged.push(item);
  }

  return merged;
}

export async function uploadGalleryPhotoToCloudinary(
  file: File
): Promise<CrmGalleryItem> {
  const sigRes = await fetch(`${API_BASE}/api/media/signature`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ category: "gallery" }),
  });

  const sigJson = (await sigRes.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    cloudName?: string;
    apiKey?: string;
    timestamp?: number;
    folder?: string;
    signature?: string;
    uploadUrl?: string;
  };

  if (!sigRes.ok || !sigJson.ok || !sigJson.uploadUrl || !sigJson.signature) {
    throw new Error(
      sigJson.error || "Cloudinary signature failed. Check backend .env keys."
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sigJson.apiKey ?? "");
  formData.append("timestamp", String(sigJson.timestamp ?? ""));
  formData.append("folder", sigJson.folder ?? "");
  formData.append("signature", sigJson.signature);

  const cloudRes = await fetch(sigJson.uploadUrl, {
    method: "POST",
    body: formData,
  });

  const cloudJson = (await cloudRes.json().catch(() => ({}))) as {
    public_id?: string;
    secure_url?: string;
    folder?: string;
    resource_type?: string;
    width?: number;
    height?: number;
    bytes?: number;
    error?: { message?: string };
  };

  if (!cloudRes.ok || !cloudJson.secure_url || !cloudJson.public_id) {
    throw new Error(
      cloudJson.error?.message || "Cloudinary CDN upload failed."
    );
  }

  const caption = file.name.replace(/\.[^.]+$/, "") || "Trip Photo";
  const saveRes = await fetch(`${API_BASE}/api/media`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      publicId: cloudJson.public_id,
      secureUrl: cloudJson.secure_url,
      folder: cloudJson.folder || sigJson.folder,
      resourceType: cloudJson.resource_type || "image",
      category: "gallery",
      caption,
      width: typeof cloudJson.width === "number" ? cloudJson.width : null,
      height: typeof cloudJson.height === "number" ? cloudJson.height : null,
      bytes: typeof cloudJson.bytes === "number" ? cloudJson.bytes : null,
    }),
  });

  const saveJson = (await saveRes.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    asset?: MediaAssetDto;
  };

  if (!saveRes.ok || !saveJson.ok || !saveJson.asset) {
    throw new Error(
      saveJson.error || "Failed to save Cloudinary photo metadata to database."
    );
  }

  return mapMediaAssetToGalleryItem(saveJson.asset);
}

export async function deleteGalleryPhotoFromCloudinary(
  idOrPublicId: string,
  publicId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const params = new URLSearchParams({ id: idOrPublicId });
    if (publicId) {
      params.set("publicId", publicId);
    }
    const res = await fetch(`${API_BASE}/api/media?${params.toString()}`, {
      method: "DELETE",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ id: idOrPublicId, publicId }),
    });
    if (res.ok || res.status === 404) {
      return { ok: true };
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return {
      ok: false,
      error: data.error || `Failed to delete photo (HTTP ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Network error while deleting photo.",
    };
  }
}
