import { env } from "../config/env";
import { dataStore, type WhatsappBotSessionRecord } from "./dataStore";
import { notificationBus } from "./notificationBus";

interface OpenwaSessionDto {
  id: string;
  name: string;
  status: string;
  phone?: string | null;
  pushName?: string | null;
  connectedAt?: string | null;
}

interface OpenwaWebhookDto {
  id: string;
  url: string;
  events: string[];
  active: boolean;
}

const DEFAULT_WEBHOOK_EVENTS = [
  "message.received",
  "message.sent",
  "session.status",
];

let syncTimer: NodeJS.Timeout | null = null;
let ensureInFlight: Promise<EnsureOpenwaResult> | null = null;
let startupEnsured = false;
let wasOpenwaUnreachable = false;

export interface EnsureOpenwaResult {
  ok: boolean;
  reachable: boolean;
  config: WhatsappBotSessionRecord;
  session?: OpenwaSessionDto | null;
  webhook?: OpenwaWebhookDto | null;
  started?: boolean;
  error?: string;
}

async function openwaRequest<T>(
  baseUrl: string,
  apiKey: string,
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
        ...(init.headers || {}),
      },
    });
    const raw = await res.text();
    let parsed: T | undefined;
    try {
      parsed = raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!res.ok) {
      const msg =
        (parsed as { message?: string; error?: string } | undefined)?.message ||
        (parsed as { message?: string; error?: string } | undefined)?.error ||
        `HTTP ${res.status}`;
      return { ok: false, status: res.status, data: parsed, error: msg };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "OpenWA unreachable",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureOpenwaSessionAndWebhook(options: {
  startIfDown?: boolean;
} = {}): Promise<EnsureOpenwaResult> {
  if (ensureInFlight) {
    return ensureInFlight;
  }

  ensureInFlight = (async (): Promise<EnsureOpenwaResult> => {
    const saved = await dataStore.getWhatsappSessionConfig(
      env.openwaDefaultSession
    );

    const sessionName = saved?.sessionName || env.openwaDefaultSession;
    const apiKey = saved?.apiKey || env.openwaApiKey;
    const openwaUrl = (saved?.openwaUrl || env.openwaUrl).replace(/\/+$/, "");
    const webhookUrl = `${env.publicBackendUrl}/api/webhooks/whatsapp`;
    const webhookSecret = saved?.webhookSecret || env.openwaWebhookSecret;
    const autoRestart = saved?.autoRestart ?? true;

    // Ensure baseline session + API key metadata is saved in DB even if OpenWA is booting
    let currentConfig = await dataStore.upsertWhatsappSessionConfig({
      sessionName,
      apiKey,
      openwaUrl,
      webhookUrl,
      webhookEvents: saved?.webhookEvents?.length
        ? saved.webhookEvents
        : DEFAULT_WEBHOOK_EVENTS,
      webhookSecret,
      autoRestart,
    });

    if (!openwaUrl || !apiKey) {
      return {
        ok: false,
        reachable: false,
        config: currentConfig,
        error: "OPENWA_URL or OPENWA_API_KEY is missing",
      };
    }

    const listRes = await openwaRequest<OpenwaSessionDto[]>(
      openwaUrl,
      apiKey,
      "/sessions"
    );

    if (!listRes.ok || !Array.isArray(listRes.data)) {
      wasOpenwaUnreachable = true;
      return {
        ok: false,
        reachable: false,
        config: currentConfig,
        error: listRes.error || "Failed to list OpenWA sessions",
      };
    }

    const recoveredFromOutage = wasOpenwaUnreachable;
    wasOpenwaUnreachable = false;

    let session =
      listRes.data.find(
        (s) =>
          (currentConfig.sessionId && s.id === currentConfig.sessionId) ||
          s.name === sessionName
      ) ?? null;

    if (!session) {
      const createRes = await openwaRequest<OpenwaSessionDto>(
        openwaUrl,
        apiKey,
        "/sessions",
        {
          method: "POST",
          body: JSON.stringify({ name: sessionName }),
        }
      );
      if (!createRes.ok || !createRes.data) {
        return {
          ok: false,
          reachable: true,
          config: currentConfig,
          error: `Failed to create default session '${sessionName}': ${createRes.error}`,
        };
      }
      session = createRes.data;
    }

    // Ensure send & receive message webhook exists on this session
    let webhook: OpenwaWebhookDto | null = null;
    const whListRes = await openwaRequest<OpenwaWebhookDto[]>(
      openwaUrl,
      apiKey,
      `/sessions/${session.id}/webhooks`
    );

    if (whListRes.ok && Array.isArray(whListRes.data)) {
      webhook =
        whListRes.data.find(
          (w) =>
            (currentConfig.webhookId && w.id === currentConfig.webhookId) ||
            w.url === webhookUrl
        ) ?? null;

      if (!webhook) {
        const createWhRes = await openwaRequest<OpenwaWebhookDto>(
          openwaUrl,
          apiKey,
          `/sessions/${session.id}/webhooks`,
          {
            method: "POST",
            body: JSON.stringify({
              url: webhookUrl,
              events: DEFAULT_WEBHOOK_EVENTS,
              secret: webhookSecret,
            }),
          }
        );
        if (createWhRes.ok && createWhRes.data) {
          webhook = createWhRes.data;
        } else {
          console.warn(
            `[openwa] Could not create webhook (${webhookUrl}): ${createWhRes.error}`
          );
        }
      } else {
        const hasAllEvents = DEFAULT_WEBHOOK_EVENTS.every((ev) =>
          webhook!.events?.includes(ev)
        );
        if (!webhook.active || !hasAllEvents) {
          const mergedEvents = Array.from(
            new Set([...(webhook.events || []), ...DEFAULT_WEBHOOK_EVENTS])
          );
          const updRes = await openwaRequest<OpenwaWebhookDto>(
            openwaUrl,
            apiKey,
            `/sessions/${session.id}/webhooks/${webhook.id}`,
            {
              method: "PUT",
              body: JSON.stringify({
                events: mergedEvents,
                secret: webhookSecret,
                active: true,
              }),
            }
          );
          if (updRes.ok && updRes.data) {
            webhook = updRes.data;
          }
        }
      }
    }

    // Auto-start session on first sync, outage recovery, or explicit request if disconnected/created/failed
    const shouldStart =
      autoRestart &&
      (options.startIfDown === true || !startupEnsured || recoveredFromOutage) &&
      ["created", "disconnected", "failed"].includes(session.status);

    let started = false;
    if (shouldStart) {
      const startRes = await openwaRequest<OpenwaSessionDto>(
        openwaUrl,
        apiKey,
        `/sessions/${session.id}/start`,
        { method: "POST" }
      );
      if (startRes.ok) {
        started = true;
        if (startRes.data) {
          session = startRes.data;
        }
      } else {
        console.warn(
          `[openwa] Auto-start '${session.name}' returned: ${startRes.error}`
        );
      }
    }

    startupEnsured = true;

    currentConfig = await dataStore.upsertWhatsappSessionConfig({
      sessionName: session.name,
      sessionId: session.id,
      apiKey,
      openwaUrl,
      webhookId: webhook?.id ?? currentConfig.webhookId,
      webhookUrl: webhook?.url ?? webhookUrl,
      webhookEvents: webhook?.events ?? DEFAULT_WEBHOOK_EVENTS,
      webhookSecret,
      status: session.status,
      phone: session.phone ?? null,
      pushName: session.pushName ?? null,
      autoRestart,
      lastConnectedAt:
        session.connectedAt ??
        (session.status === "ready"
          ? new Date().toISOString()
          : currentConfig.lastConnectedAt),
    });

    notificationBus.publish("whatsapp_status", {
      sessionId: session.id,
      sessionName: session.name,
      status: session.status,
      phone: session.phone ?? null,
    });

    return {
      ok: true,
      reachable: true,
      config: currentConfig,
      session,
      webhook,
      started,
    };
  })().finally(() => {
    ensureInFlight = null;
  });

  return ensureInFlight;
}

export function startOpenwaAutoSync(): void {
  // Initial ensure shortly after boot
  setTimeout(() => {
    ensureOpenwaSessionAndWebhook({ startIfDown: true })
      .then((res) => {
        if (res.ok && res.session) {
          console.log(
            `[openwa] Session '${res.session.name}' (${res.session.id}) synced: status=${res.session.status}, webhook=${res.webhook?.id ?? "none"}`
          );
        } else if (res.error) {
          console.warn(`[openwa] Initial sync pending: ${res.error}`);
        }
      })
      .catch((err) => {
        console.warn("[openwa] Initial sync error:", err);
      });
  }, 1500);

  if (!syncTimer) {
    syncTimer = setInterval(() => {
      void ensureOpenwaSessionAndWebhook({ startIfDown: false });
    }, 30000);
    syncTimer.unref?.();
  }
}
