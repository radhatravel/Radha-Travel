import type {
  WaConnectionStatus,
  WaQrSnapshot,
  WhatsAppEngine,
} from "./types";

/**
 * Mock engine for local end-to-end testing without linking a real WhatsApp number.
 */
export class MockEngine implements WhatsAppEngine {
  readonly name = "mock" as const;
  private status: WaConnectionStatus = "connected";

  async start(): Promise<void> {
    this.status = "connected";
    console.log("[mock-wa] Mock WhatsApp engine ready (no real messages sent).");
  }

  getStatus(): WaConnectionStatus {
    return this.status;
  }

  getPhoneNumber(): string | null {
    return "910000000000";
  }

  getQr(): WaQrSnapshot {
    return {
      status: this.status,
      qr: null,
      qrDataUrl: null,
      updatedAt: null,
    };
  }

  async sendText(toDigits: string, message: string): Promise<void> {
    console.log(`[mock-wa] -> +${toDigits}: ${message}`);
  }

  async sendFile(
    toDigits: string,
    _fileUrlOrBase64: string,
    fileName: string,
    caption?: string
  ): Promise<void> {
    console.log(
      `[mock-wa] -> +${toDigits} [FILE ${fileName}]: ${caption ?? ""}`
    );
  }

  async logout(): Promise<void> {
    console.log("[mock-wa] Simulated logout.");
  }
}
