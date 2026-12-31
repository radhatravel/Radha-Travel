import fs from "fs";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";
import { env } from "../config/env";
import { useMongoAuthState } from "./mongoAuthState";
import {
  computeHumanTypingPlan,
  sleep,
  type WaConnectionStatus,
  type WaQrSnapshot,
  type WhatsAppEngine,
} from "./types";

/**
 * Lightweight Baileys WebSocket WhatsApp engine:
 * - Zero Chromium / Puppeteer (runs smoothly inside ~100-180MB RAM on Render)
 * - Simulates human typing presence (`composing` -> pause -> `paused`) before sending
 * - Auto-reconnects cleanly with bounded backoff on transient disconnects
 */
export class BaileysEngine implements WhatsAppEngine {
  readonly name = "baileys" as const;
  private sock: WASocket | null = null;
  private status: WaConnectionStatus = "initializing";
  private phoneNumber: string | null = null;
  private qrRaw: string | null = null;
  private qrDataUrl: string | null = null;
  private qrUpdatedAt: string | null = null;
  private reconnectAttempts = 0;
  private isRestarting = false;
  private clearRemoteSession: (() => Promise<void>) | null = null;

  async start(): Promise<void> {
    if (this.isRestarting) return;
    this.isRestarting = true;

    try {
      let state;
      let saveCreds;

      if (env.mongodbUri) {
        const mongoAuth = await useMongoAuthState(
          env.mongodbUri,
          env.mongodbDbName,
          env.waSessionId
        );
        state = mongoAuth.state;
        saveCreds = mongoAuth.saveCreds;
        this.clearRemoteSession = mongoAuth.clearSession;
      } else {
        fs.mkdirSync(env.sessionDir, { recursive: true });
        const fileAuth = await useMultiFileAuthState(env.sessionDir);
        state = fileAuth.state;
        saveCreds = fileAuth.saveCreds;
        this.clearRemoteSession = null;
      }

      const { version } = await fetchLatestBaileysVersion();
      const logger = pino({ level: "silent" });

      this.status = "connecting";
      const sock = makeWASocket({
        version,
        logger,
        auth: state,
        printQRInTerminal: false,
        browser: ["Radha Travels CRM", "Chrome", "124.0.0"],
        markOnlineOnConnect: false,
        syncFullHistory: false,
        generateHighQualityLinkPreview: false,
      });

      this.sock = sock;

      sock.ev.on("creds.update", saveCreds);

      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          this.qrRaw = qr;
          this.qrUpdatedAt = new Date().toISOString();
          try {
            this.qrDataUrl = await QRCode.toDataURL(qr, { width: 320, margin: 2 });
          } catch {
            this.qrDataUrl = null;
          }
          this.status = "qr_required";
          console.log("[baileys] QR updated. Scan via CRM or GET /qr/page");
        }

        if (connection === "open") {
          this.status = "connected";
          this.qrRaw = null;
          this.qrDataUrl = null;
          this.qrUpdatedAt = null;
          this.reconnectAttempts = 0;
          const id = sock.user?.id || "";
          this.phoneNumber = id.split(":")[0]?.replace(/\D/g, "") || null;
          console.log(`[baileys] Connected as ${this.phoneNumber ?? "unknown"}`);
        }

        if (connection === "close") {
          const statusCode = (
            lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
          )?.output?.statusCode;
          const loggedOut = statusCode === DisconnectReason.loggedOut;

          this.status = "disconnected";
          this.phoneNumber = null;

          if (loggedOut) {
            console.warn(
              "[baileys] Session logged out. Clearing auth state and waiting for fresh QR..."
            );
            await this.clearSessionFiles();
            this.reconnectAttempts = 0;
          }

          const delay = Math.min(30000, 2500 * Math.pow(1.6, this.reconnectAttempts));
          this.reconnectAttempts += 1;
          console.log(`[baileys] Reconnecting in ${Math.round(delay)}ms...`);
          await sleep(delay);
          this.isRestarting = false;
          void this.start();
        }
      });
    } catch (err) {
      this.status = "error";
      console.error("[baileys] Failed to start socket:", err);
      await sleep(5000);
      this.isRestarting = false;
      void this.start();
      return;
    }

    this.isRestarting = false;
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
      qr: this.qrRaw,
      qrDataUrl: this.qrDataUrl,
      updatedAt: this.qrUpdatedAt,
    };
  }

  async sendText(toDigits: string, message: string): Promise<void> {
    if (!this.sock || this.status !== "connected") {
      throw new Error(`WhatsApp engine not connected (status: ${this.status})`);
    }
    const jid = `${toDigits}@s.whatsapp.net`;

    // Verify number exists on WhatsApp before sending (reduces invalid-send ban risk)
    const [check] = (await this.sock.onWhatsApp(jid)) ?? [];
    if (!check?.exists) {
      throw new Error(`Number +${toDigits} is not registered on WhatsApp`);
    }
    const targetJid = check.jid || jid;

    // Anti-ban human-like typing simulation with two-beat cadence on longer texts
    const plan = computeHumanTypingPlan(message.length);
    try {
      await this.sock.sendPresenceUpdate("composing", targetJid);
      await sleep(plan.burst1Ms);
      if (plan.pauseMs > 0 && plan.burst2Ms > 0) {
        await this.sock.sendPresenceUpdate("paused", targetJid);
        await sleep(plan.pauseMs);
        await this.sock.sendPresenceUpdate("composing", targetJid);
        await sleep(plan.burst2Ms);
      }
      await this.sock.sendPresenceUpdate("paused", targetJid);
    } catch {
      // Presence errors are non-fatal
    }

    await this.sock.sendMessage(targetJid, { text: message });
  }

  async sendFile(
    toDigits: string,
    fileUrlOrBase64: string,
    fileName: string,
    caption?: string
  ): Promise<void> {
    if (!this.sock || this.status !== "connected") {
      throw new Error(`WhatsApp engine not connected (status: ${this.status})`);
    }
    const jid = `${toDigits}@s.whatsapp.net`;
    const isDataUrl = fileUrlOrBase64.startsWith("data:");

    if (isDataUrl) {
      const base64Data = fileUrlOrBase64.split(",")[1] || "";
      const buffer = Buffer.from(base64Data, "base64");
      await this.sock.sendMessage(jid, {
        document: buffer,
        fileName,
        mimetype: "application/pdf",
        caption,
      });
      return;
    }

    await this.sock.sendMessage(jid, {
      document: { url: fileUrlOrBase64 },
      fileName,
      mimetype: "application/pdf",
      caption,
    });
  }

  private async clearSessionFiles(): Promise<void> {
    if (this.clearRemoteSession) {
      try {
        await this.clearRemoteSession();
      } catch (err) {
        console.warn("[baileys] Failed to clear MongoDB session:", err);
      }
      return;
    }
    try {
      if (fs.existsSync(env.sessionDir)) {
        fs.rmSync(env.sessionDir, { recursive: true, force: true });
      }
      fs.mkdirSync(env.sessionDir, { recursive: true });
    } catch (err) {
      console.warn("[baileys] Failed to clear session directory:", err);
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.sock) {
        await this.sock.logout();
      }
    } catch {
      // Ignore logout errors if already closed
    }
    await this.clearSessionFiles();
    this.status = "disconnected";
    this.phoneNumber = null;
    this.qrRaw = null;
    this.qrDataUrl = null;
  }
}
