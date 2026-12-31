import { env } from "../config/env";
import {
  computeHumanTypingPlan,
  randomIntBetween,
  sleep,
  type WaConnectionStatus,
  type WaQrSnapshot,
  type WhatsAppEngine,
} from "./types";

interface OpenWaSessionRow {
  id: string;
  name: string;
  status: string;
  phone?: string | null;
}

/**
 * OpenWA REST adapter targeting OpenWA v0.43+ (/api/sessions/:id/...).
 * Defaults to session `radha-travels-bot` (or `WA_SESSION_ID`), resolves its UUID
 * with `X-API-Key`, keeps QR & status synced in background, and auto-starts if down.
 */
export class OpenWaEngine implements WhatsAppEngine {
  readonly name = "openwa" as const;
  private status: WaConnectionStatus = "initializing";
  private sessionId: string | null = null;
  private phoneNumber: string | null = null;
  private qr: string | null = null;
  private qrUpdatedAt: string | null = null;
  private pollTimer: NodeJS.Timeout | null = null;

  private apiBase(): string {
    const base = env.openwaUrl.replace(/\/+$/, "");
    return base.endsWith("/api") ? base : `${base}/api`;
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (env.openwaApiKey) {
      h["X-API-Key"] = env.openwaApiKey;
    }
    return h;
  }

  private mapStatus(raw?: string): WaConnectionStatus {
    if (raw === "ready") return "connected";
    if (raw === "qr_ready") return "qr_required";
    if (raw === "initializing" || raw === "authenticating") return "connecting";
    if (raw === "failed") return "error";
    return "disconnected";
  }

  private async ensureSession(): Promise<string> {
    if (!env.openwaUrl) {
      throw new Error("OPENWA_URL is not configured");
    }
    const targetName =
      env.waSessionId && env.waSessionId !== "radha_primary"
        ? env.waSessionId
        : "radha-travels-bot";

    const listRes = await fetch(`${this.apiBase()}/sessions`, {
      headers: this.headers(),
    });
    if (!listRes.ok) {
      throw new Error(`OpenWA GET /sessions returned HTTP ${listRes.status}`);
    }
    const sessions = (await listRes.json()) as OpenWaSessionRow[];
    let row = sessions.find(
      (s) => s.id === this.sessionId || s.name === targetName
    );
    if (!row) {
      const createRes = await fetch(`${this.apiBase()}/sessions`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ name: targetName }),
      });
      if (!createRes.ok) {
        throw new Error(`OpenWA POST /sessions returned HTTP ${createRes.status}`);
      }
      row = (await createRes.json()) as OpenWaSessionRow;
    }
    this.sessionId = row.id;
    this.phoneNumber = row.phone ?? null;
    this.status = this.mapStatus(row.status);

    if (
      row.status === "created" ||
      row.status === "disconnected" ||
      row.status === "failed"
    ) {
      await fetch(`${this.apiBase()}/sessions/${row.id}/start`, {
        method: "POST",
        headers: this.headers(),
      }).catch(() => {});
      this.status = "initializing";
    }
    await this.refreshSnapshot();
    return row.id;
  }

  async refreshSnapshot(): Promise<void> {
    if (!this.sessionId || !env.openwaUrl) return;
    try {
      const res = await fetch(`${this.apiBase()}/sessions/${this.sessionId}`, {
        headers: this.headers(),
      });
      if (!res.ok) return;
      const row = (await res.json()) as OpenWaSessionRow;
      this.phoneNumber = row.phone ?? null;
      this.status = this.mapStatus(row.status);

      if (row.status === "qr_ready") {
        const qrRes = await fetch(
          `${this.apiBase()}/sessions/${this.sessionId}/qr`,
          { headers: this.headers() }
        );
        if (qrRes.ok) {
          const qrBody = (await qrRes.json()) as { qrCode?: string };
          if (qrBody.qrCode) {
            this.qr = qrBody.qrCode;
            this.qrUpdatedAt = new Date().toISOString();
          }
        }
      } else if (row.status === "ready") {
        this.qr = null;
      }
    } catch {
      // Transient OpenWA polling error
    }
  }

  async start(): Promise<void> {
    if (!env.openwaUrl) {
      this.status = "error";
      console.warn("[openwa] OPENWA_URL is not configured.");
      return;
    }
    try {
      const id = await this.ensureSession();
      console.log(
        `[openwa] Proxy adapter ready -> ${this.apiBase()} (session=${id}, status=${this.status})`
      );
    } catch (err) {
      this.status = "error";
      console.warn("[openwa] Initial OpenWA sync pending:", err);
    }

    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        if (!this.sessionId) {
          void this.ensureSession().catch(() => {});
        } else {
          void this.refreshSnapshot();
        }
      }, 6000);
      this.pollTimer.unref?.();
    }
  }

  getStatus(): WaConnectionStatus {
    return this.status;
  }

  getPhoneNumber(): string | null {
    return this.phoneNumber;
  }

  getQr(): WaQrSnapshot {
    return {
      status: this.status,
      qr: this.qr,
      qrDataUrl: this.qr,
      updatedAt: this.qrUpdatedAt,
    };
  }

  private async sendChatState(
    sessionId: string,
    chatId: string,
    state: "typing" | "recording" | "paused"
  ): Promise<void> {
    try {
      await fetch(`${this.apiBase()}/sessions/${sessionId}/chats/typing`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ chatId, state }),
      });
    } catch {
      // Typing indicator is non-fatal
    }
  }

  private async simulateHumanTyping(
    sessionId: string,
    chatId: string,
    messageLength: number
  ): Promise<void> {
    const plan = computeHumanTypingPlan(messageLength);
    await this.sendChatState(sessionId, chatId, "typing");
    await sleep(plan.burst1Ms);
    if (plan.pauseMs > 0 && plan.burst2Ms > 0) {
      await this.sendChatState(sessionId, chatId, "paused");
      await sleep(plan.pauseMs);
      await this.sendChatState(sessionId, chatId, "typing");
      await sleep(plan.burst2Ms);
    }
    await this.sendChatState(sessionId, chatId, "paused");
  }

  async sendText(toDigits: string, message: string): Promise<void> {
    const id = this.sessionId || (await this.ensureSession());
    const chatId = `${toDigits.replace(/\D/g, "")}@c.us`;
    await this.simulateHumanTyping(id, chatId, message.length);

    const res = await fetch(
      `${this.apiBase()}/sessions/${id}/messages/send-text`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          chatId,
          text: message,
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        `OpenWA /messages/send-text returned HTTP ${res.status}${errText ? `: ${errText}` : ""}`
      );
    }
  }

  async sendFile(
    toDigits: string,
    fileUrlOrBase64: string,
    fileName: string,
    caption?: string
  ): Promise<void> {
    const id = this.sessionId || (await this.ensureSession());
    const chatId = `${toDigits.replace(/\D/g, "")}@c.us`;
    await this.sendChatState(id, chatId, "typing");
    await sleep(randomIntBetween(650, 1750));
    await this.sendChatState(id, chatId, "paused");
    const isDataUri = /^data:/i.test(fileUrlOrBase64);
    const body = isDataUri
      ? {
          chatId,
          base64: fileUrlOrBase64,
          filename: fileName,
          caption: caption ?? "",
        }
      : {
          chatId,
          url: fileUrlOrBase64,
          filename: fileName,
          caption: caption ?? "",
        };
    const res = await fetch(
      `${this.apiBase()}/sessions/${id}/messages/send-document`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(body),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        `OpenWA /messages/send-document returned HTTP ${res.status}${errText ? `: ${errText}` : ""}`
      );
    }
  }

  async logout(): Promise<void> {
    if (this.sessionId && env.openwaUrl) {
      await fetch(`${this.apiBase()}/sessions/${this.sessionId}/logout`, {
        method: "POST",
        headers: this.headers(),
      }).catch(() => {});
    }
    this.status = "disconnected";
    this.qr = null;
  }
}
