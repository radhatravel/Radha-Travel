import { randomInt } from "crypto";
import { env } from "../config/env";
import { dataStore } from "./dataStore";
import { ensureOpenwaSessionAndWebhook } from "./openwaManager";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeFallbackSaltMs(priority: "high" | "normal" = "normal"): number {
  const roll = randomInt(0, 100);
  if (priority === "high") {
    if (roll < 30) return randomInt(0, 450);
    if (roll < 75) return randomInt(900, 1950);
    return randomInt(2000, 3400);
  }
  if (roll < 18) return randomInt(80, 550);
  if (roll < 52) return randomInt(1000, 2250);
  if (roll < 82) return randomInt(2300, 4200);
  return randomInt(4300, 7200);
}

export interface AgentSendMessagePayload {
  to: string;
  message: string;
  category: string;
  eventKey?: string;
  skipCooldown?: boolean;
  priority?: "high" | "normal";
}

export interface AgentSendResult {
  ok: boolean;
  status: "QUEUED" | "SENT" | "SKIPPED_COOLDOWN" | "SKIPPED_DEDUP" | "FAILED";
  queueId?: string;
  reason?: string;
  error?: string;
}

export interface AgentHealthResponse {
  ok: boolean;
  reachable: boolean;
  engine?: string;
  status?: string;
  phoneNumber?: string | null;
  queueSize?: number;
  sentLastHour?: number;
  sentToday?: number;
  hasQr?: boolean;
  error?: string;
}

export interface AgentQrResponse {
  ok: boolean;
  status?: string;
  qr?: string | null;
  qrDataUrl?: string | null;
  updatedAt?: string | null;
  error?: string;
}

function mapOpenwaStatus(raw?: string): string {
  if (raw === "ready") return "connected";
  if (raw === "qr_ready") return "qr_required";
  if (raw === "initializing" || raw === "authenticating") return "connecting";
  return raw || "disconnected";
}

async function resolveOpenwaTarget() {
  const saved = await dataStore.getWhatsappSessionConfig(
    env.openwaDefaultSession
  );
  const openwaUrl = (saved?.openwaUrl || env.openwaUrl).replace(/\/+$/, "");
  const apiKey = saved?.apiKey || env.openwaApiKey;
  let sessionId = saved?.sessionId || null;

  if (!sessionId && openwaUrl && apiKey) {
    const ensured = await ensureOpenwaSessionAndWebhook({ startIfDown: true });
    sessionId = ensured.session?.id ?? ensured.config.sessionId;
  }

  return { openwaUrl, apiKey, sessionId };
}

async function openwaFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const { openwaUrl, apiKey } = await resolveOpenwaTarget();
  if (!openwaUrl || !apiKey) {
    return { ok: false, status: 0, error: "OpenWA URL or API key not configured" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    env.whatsappRequestTimeoutMs
  );
  try {
    const res = await fetch(`${openwaUrl}/api${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
        ...(init.headers || {}),
      },
    });
    const text = await res.text();
    let parsed: T | undefined;
    try {
      parsed = text ? (JSON.parse(text) as T) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!res.ok) {
      const errMsg =
        (parsed as { message?: string; error?: string } | undefined)?.message ||
        (parsed as { error?: string } | undefined)?.error ||
        `HTTP ${res.status} from OpenWA`;
      return { ok: false, status: res.status, data: parsed, error: errMsg };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "OpenWA request failed",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function agentFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const url = `${env.whatsappAgentUrl}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    env.whatsappRequestTimeoutMs
  );

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-internal-api-key": env.internalApiKey,
        ...(init.headers || {}),
      },
    });
    const text = await res.text();
    let parsed: T | undefined;
    try {
      parsed = text ? (JSON.parse(text) as T) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!res.ok) {
      const errMsg =
        (parsed as { error?: string } | undefined)?.error ||
        `HTTP ${res.status} from WhatsApp agent`;
      return { ok: false, status: res.status, data: parsed, error: errMsg };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "WhatsApp agent request timed out"
          : err.message
        : "Unknown WhatsApp agent error";
    return { ok: false, status: 0, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getWhatsappAgentHealth(): Promise<AgentHealthResponse> {
  const result = await agentFetch<{
    ok: boolean;
    engine: string;
    status: string;
    phoneNumber: string | null;
    queueSize: number;
    sentLastHour: number;
    sentToday: number;
    hasQr: boolean;
  }>("/health", { method: "GET" });

  if (result.ok && result.data) {
    return {
      ...result.data,
      reachable: true,
    };
  }

  // Fallback directly to OpenWA saved session if port 4100 bridge is offline
  const { sessionId } = await resolveOpenwaTarget();
  if (sessionId) {
    const sess = await openwaFetch<{
      id: string;
      status: string;
      phone?: string | null;
    }>(`/sessions/${sessionId}`, { method: "GET" });
    if (sess.ok && sess.data) {
      const mapped = mapOpenwaStatus(sess.data.status);
      return {
        ok: true,
        reachable: true,
        engine: "openwa",
        status: mapped,
        phoneNumber: sess.data.phone ?? null,
        queueSize: 0,
        sentLastHour: 0,
        sentToday: 0,
        hasQr: sess.data.status === "qr_ready",
      };
    }
  }

  return {
    ok: false,
    reachable: false,
    status: "unreachable",
    error: result.error || "WhatsApp agent is offline or unreachable",
  };
}

export async function getWhatsappAgentQr(): Promise<AgentQrResponse> {
  const result = await agentFetch<AgentQrResponse>("/qr", { method: "GET" });
  if (result.ok && result.data && (result.data.qrDataUrl || result.data.status === "connected")) {
    return result.data;
  }

  // Direct OpenWA QR fallback for radha-travels-bot
  const { sessionId } = await resolveOpenwaTarget();
  if (sessionId) {
    const sess = await openwaFetch<{ status: string }>(
      `/sessions/${sessionId}`,
      { method: "GET" }
    );
    if (sess.ok && sess.data?.status === "ready") {
      return {
        ok: true,
        status: "connected",
        qr: null,
        qrDataUrl: null,
        updatedAt: new Date().toISOString(),
      };
    }
    const qrRes = await openwaFetch<{ qrCode?: string; status?: string }>(
      `/sessions/${sessionId}/qr`,
      { method: "GET" }
    );
    if (qrRes.ok && qrRes.data) {
      return {
        ok: true,
        status: mapOpenwaStatus(qrRes.data.status || sess.data?.status),
        qr: qrRes.data.qrCode ?? null,
        qrDataUrl: qrRes.data.qrCode ?? null,
        updatedAt: new Date().toISOString(),
      };
    }
    if (sess.ok && sess.data) {
      return {
        ok: true,
        status: mapOpenwaStatus(sess.data.status),
        qr: null,
        qrDataUrl: null,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  return {
    ok: false,
    error: result.error || "Unable to fetch QR code from WhatsApp agent",
  };
}

export async function enqueueWhatsappMessage(
  payload: AgentSendMessagePayload
): Promise<AgentSendResult> {
  const result = await agentFetch<{
    ok: boolean;
    status?: "QUEUED" | "SENT" | "SKIPPED_COOLDOWN" | "SKIPPED_DEDUP" | "FAILED";
    queueId?: string;
    reason?: string;
    error?: string;
  }>("/send-message", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (result.ok) {
    return {
      ok: Boolean(result.data?.ok ?? true),
      status: result.data?.status ?? "QUEUED",
      queueId: result.data?.queueId,
      reason: result.data?.reason,
      error: result.data?.error,
    };
  }

  // Fallback direct send via OpenWA radha-travels-bot (with humanized salt + typing)
  const { sessionId } = await resolveOpenwaTarget();
  if (sessionId) {
    const digits = payload.to.replace(/\D/g, "");
    const chatId = `${digits}@c.us`;
    const saltMs = computeFallbackSaltMs(payload.priority);
    if (saltMs > 0) await sleep(saltMs);

    const typingMs = Math.min(3500, Math.max(950, payload.message.length * randomInt(16, 26)));
    await openwaFetch(`/sessions/${sessionId}/chats/typing`, {
      method: "POST",
      body: JSON.stringify({ chatId, state: "typing" }),
    }).catch(() => {});
    await sleep(typingMs);
    await openwaFetch(`/sessions/${sessionId}/chats/typing`, {
      method: "POST",
      body: JSON.stringify({ chatId, state: "paused" }),
    }).catch(() => {});

    const sendRes = await openwaFetch<{ id?: string; messageId?: string }>(
      `/sessions/${sessionId}/messages/send-text`,
      {
        method: "POST",
        body: JSON.stringify({ chatId, text: payload.message }),
      }
    );
    if (sendRes.ok) {
      return {
        ok: true,
        status: "SENT",
        queueId: sendRes.data?.id ?? sendRes.data?.messageId,
      };
    }
    return {
      ok: false,
      status: "FAILED",
      error: sendRes.error || result.error || "Failed to send via OpenWA",
    };
  }

  return {
    ok: false,
    status: "FAILED",
    error: result.error || "Failed to enqueue WhatsApp message",
  };
}

export async function logoutWhatsappAgent(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const result = await agentFetch<{ ok: boolean; error?: string }>("/logout", {
    method: "POST",
  });
  if (result.ok) {
    return { ok: true };
  }
  const { sessionId } = await resolveOpenwaTarget();
  if (sessionId) {
    const out = await openwaFetch(`/sessions/${sessionId}/logout`, {
      method: "POST",
    });
    return { ok: out.ok, error: out.error };
  }
  return { ok: false, error: result.error };
}
