import { randomInt } from "crypto";

export type WaConnectionStatus =
  | "initializing"
  | "connecting"
  | "qr_required"
  | "connected"
  | "disconnected"
  | "error";

export interface WaQrSnapshot {
  status: WaConnectionStatus;
  qr: string | null;
  qrDataUrl: string | null;
  updatedAt: string | null;
}

export interface WhatsAppEngine {
  readonly name: "baileys" | "openwa" | "mock";
  start(): Promise<void>;
  getStatus(): WaConnectionStatus;
  getPhoneNumber(): string | null;
  getQr(): WaQrSnapshot;
  sendText(toDigits: string, message: string): Promise<void>;
  sendFile(
    toDigits: string,
    fileUrlOrBase64: string,
    fileName: string,
    caption?: string
  ): Promise<void>;
  logout(): Promise<void>;
}

export function normalizeDigits(raw: string): string | null {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function randomIntBetween(minMs: number, maxMs: number): number {
  const lo = Math.min(Math.floor(minMs), Math.floor(maxMs));
  const hi = Math.max(Math.floor(minMs), Math.floor(maxMs));
  if (hi <= lo) return lo;
  return randomInt(lo, hi + 1);
}

/**
 * Generates an unpredictable, non-linear human delay ("salt") before dispatching a message:
 * sometimes near-immediate (~0.1-0.5s), sometimes 1s, 1.5s, 2s, 3s, up to ~7s.
 */
export function computePreSendSaltMs(priority: "high" | "normal"): number {
  const roll = randomInt(0, 100);
  if (priority === "high") {
    if (roll < 30) return randomIntBetween(0, 450);
    if (roll < 75) return randomIntBetween(900, 1950);
    return randomIntBetween(2000, 3400);
  }
  if (roll < 18) return randomIntBetween(80, 550);
  if (roll < 52) return randomIntBetween(1000, 2250);
  if (roll < 82) return randomIntBetween(2300, 4200);
  return randomIntBetween(4300, 7200);
}

export interface HumanTypingPlan {
  burst1Ms: number;
  pauseMs: number;
  burst2Ms: number;
}

/**
 * Computes a natural typing cadence proportional to message length with randomized WPM
 * and an occasional mid-message breath ("paused" -> "typing") on longer replies.
 */
export function computeHumanTypingPlan(messageLength: number): HumanTypingPlan {
  const quickRoll = randomInt(0, 100);
  if (messageLength <= 40 && quickRoll < 15) {
    return { burst1Ms: randomIntBetween(350, 750), pauseMs: 0, burst2Ms: 0 };
  }

  const msPerChar = randomIntBetween(16, 30);
  const jitter = randomIntBetween(250, 950);
  const totalMs = Math.min(4600, Math.max(950, messageLength * msPerChar + jitter));

  if (messageLength >= 70 && randomInt(0, 100) < 45) {
    const splitRatio = randomIntBetween(45, 65) / 100;
    const burst1Ms = Math.round(totalMs * splitRatio);
    const burst2Ms = Math.max(400, totalMs - burst1Ms);
    const pauseMs = randomIntBetween(350, 850);
    return { burst1Ms, pauseMs, burst2Ms };
  }

  return { burst1Ms: totalMs, pauseMs: 0, burst2Ms: 0 };
}
