import Redis from "ioredis";
import { env } from "../config/env";

let client: Redis | null = null;
let ready = false;

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryFallback = new Map<string, MemoryEntry>();

function pruneMemoryKey(key: string): MemoryEntry | null {
  const entry = memoryFallback.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    memoryFallback.delete(key);
    return null;
  }
  return entry;
}

function shouldUseTls(url: string): boolean {
  return (
    url.startsWith("rediss://") ||
    /\.upstash\.io/i.test(url) ||
    env.redisTls
  );
}

export function isRedisConnected(): boolean {
  return Boolean(client && ready);
}

export async function connectRedis(): Promise<boolean> {
  const rawUrl = env.redisUrl;
  if (!rawUrl) {
    console.log(
      "[redis] REDIS_URL not set — using in-memory cache/cooldown fallback."
    );
    return false;
  }

  if (client && ready) return true;

  try {
    const tls = shouldUseTls(rawUrl);
    const normalizedUrl =
      tls && rawUrl.startsWith("redis://")
        ? `rediss://${rawUrl.slice("redis://".length)}`
        : rawUrl;

    client = new Redis(normalizedUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 5000,
      enableOfflineQueue: false,
      tls: tls ? {} : undefined,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 500, 3000);
      },
    });

    client.on("ready", () => {
      ready = true;
    });

    client.on("close", () => {
      ready = false;
    });

    client.on("error", (err) => {
      ready = false;
      console.error("[redis] Connection error:", err.message);
    });

    await client.connect();
    const pong = await client.ping();
    ready = pong === "PONG";
    const safeHost = normalizedUrl.replace(/^rediss?:\/\/[^@]*@/i, "");
    console.log(`[redis] Connected (${safeHost}) -> ${pong}`);
    return ready;
  } catch (err) {
    ready = false;
    console.error(
      "[redis] Failed to connect (falling back to in-memory/MongoDB):",
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (!client) return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  } finally {
    ready = false;
    client = null;
  }
}

export async function pingRedis(): Promise<{
  connected: boolean;
  latencyMs: number | null;
}> {
  if (!isRedisConnected() || !client) {
    return { connected: false, latencyMs: null };
  }
  const started = Date.now();
  try {
    const res = await client.ping();
    return {
      connected: res === "PONG",
      latencyMs: Date.now() - started,
    };
  } catch {
    return { connected: false, latencyMs: null };
  }
}

export async function cacheGetJson<T>(key: string): Promise<T | null> {
  if (isRedisConnected() && client) {
    try {
      const raw = await client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      // Fall through to memory cache
    }
  }

  const mem = pruneMemoryKey(key);
  if (!mem) return null;
  try {
    return JSON.parse(mem.value) as T;
  } catch {
    return null;
  }
}

export async function cacheSetJson(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<void> {
  if (ttlSeconds <= 0) return;
  const serialized = JSON.stringify(value);
  memoryFallback.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  if (isRedisConnected() && client) {
    try {
      await client.set(key, serialized, "EX", ttlSeconds);
    } catch {
      // Ignore Redis transient errors
    }
  }
}

export async function cacheInvalidatePrefix(prefix: string): Promise<void> {
  for (const key of memoryFallback.keys()) {
    if (key.startsWith(prefix)) {
      memoryFallback.delete(key);
    }
  }

  if (isRedisConnected() && client) {
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await client.scan(
          cursor,
          "MATCH",
          `${prefix}*`,
          "COUNT",
          100
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await client.del(...keys);
        }
      } while (cursor !== "0");
    } catch {
      // Ignore Redis transient errors
    }
  }
}

export async function getRedisValue(key: string): Promise<string | null> {
  if (isRedisConnected() && client) {
    try {
      return await client.get(key);
    } catch {
      // Fall through to memory
    }
  }
  return pruneMemoryKey(key)?.value ?? null;
}

export async function setRedisValue(
  key: string,
  value: string,
  ttlMs: number
): Promise<void> {
  if (ttlMs <= 0) return;
  memoryFallback.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });

  if (isRedisConnected() && client) {
    try {
      await client.set(key, value, "PX", Math.max(1000, Math.floor(ttlMs)));
    } catch {
      // Ignore transient errors
    }
  }
}
