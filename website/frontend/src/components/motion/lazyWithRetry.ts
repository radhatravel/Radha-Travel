import { lazy, type ComponentType } from "react";

const CHUNK_RELOAD_KEY = "radha_chunk_reload_at";

export function isChunkLoadError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\d]+ failed/i.test(
    msg
  );
}

/**
 * Wraps React.lazy so a stale index.html after a Cloudflare Pages redeploy
 * automatically reloads once to fetch the latest JS chunk hashes cleanly.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // Ignore storage errors
      }
      return mod;
    } catch (error) {
      if (isChunkLoadError(error)) {
        try {
          const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
          if (Date.now() - last > 15_000) {
            window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Ignore storage errors and surface to ErrorBoundary
        }
      }
      throw error;
    }
  });
}
