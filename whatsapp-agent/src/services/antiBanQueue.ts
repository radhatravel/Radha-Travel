import { randomUUID } from "crypto";
import { env } from "../config/env";
import {
  computePreSendSaltMs,
  normalizeDigits,
  randomIntBetween,
  sleep,
  type WhatsAppEngine,
} from "../engines/types";

export interface OutboundJob {
  id: string;
  kind: "text" | "file";
  to: string;
  message: string;
  fileUrlOrBase64?: string;
  fileName?: string;
  category: string;
  eventKey?: string;
  skipCooldown?: boolean;
  priority: "high" | "normal";
  attempts: number;
  enqueuedAt: number;
}

export interface EnqueueResult {
  ok: boolean;
  status: "QUEUED" | "SKIPPED_COOLDOWN" | "SKIPPED_DEDUP" | "FAILED";
  queueId?: string;
  reason?: string;
}

/**
 * Anti-Ban Pacing & Safety Queue:
 * 1. Single-flight FIFO worker (never blasts concurrent messages)
 * 2. Priority lane for high-priority owner missed-call alerts
 * 3. Per-recipient cooldown window (stops repeat auto-reply loops)
 * 4. Event-key deduplication
 * 5. Randomized human-like jitter between sends (MIN_SEND_DELAY_MS..MAX_SEND_DELAY_MS)
 * 6. Rolling hourly & daily send caps to protect the WhatsApp number
 * 7. Exponential retry backoff for temporary disconnects
 */
export class AntiBanQueue {
  private readonly engine: WhatsAppEngine;
  private readonly highQueue: OutboundJob[] = [];
  private readonly normalQueue: OutboundJob[] = [];
  private readonly recipientLastSent = new Map<string, number>();
  private readonly eventLastSeen = new Map<string, number>();
  private readonly sendTimestamps: number[] = [];
  private processing = false;
  private lastSendCompletedAt = 0;

  constructor(engine: WhatsAppEngine) {
    this.engine = engine;
  }

  enqueueText(params: {
    to: string;
    message: string;
    category: string;
    eventKey?: string;
    skipCooldown?: boolean;
    priority?: "high" | "normal";
  }): EnqueueResult {
    const to = normalizeDigits(params.to);
    if (!to) {
      return { ok: false, status: "FAILED", reason: "Invalid phone number" };
    }

    const now = Date.now();
    this.pruneOldRecords(now);

    if (params.eventKey) {
      const seen = this.eventLastSeen.get(params.eventKey);
      if (seen && now - seen < env.dedupWindowMs) {
        return {
          ok: true,
          status: "SKIPPED_DEDUP",
          reason: "Duplicate eventKey ignored inside dedup window",
        };
      }
      this.eventLastSeen.set(params.eventKey, now);
    }

    if (!params.skipCooldown) {
      const last = this.recipientLastSent.get(to);
      if (last && now - last < env.recipientCooldownMs) {
        return {
          ok: true,
          status: "SKIPPED_COOLDOWN",
          reason: "Anti-ban recipient cooldown active",
        };
      }
    }

    const counts = this.getCounts(now);
    if (counts.sentLastHour >= env.maxPerHour || counts.sentToday >= env.maxPerDay) {
      return {
        ok: false,
        status: "FAILED",
        reason: `Anti-ban rate cap reached (hour: ${counts.sentLastHour}/${env.maxPerHour}, day: ${counts.sentToday}/${env.maxPerDay})`,
      };
    }

    const job: OutboundJob = {
      id: `wa_${randomUUID().slice(0, 8)}`,
      kind: "text",
      to,
      message: params.message,
      category: params.category,
      eventKey: params.eventKey,
      skipCooldown: params.skipCooldown,
      priority: params.priority ?? "normal",
      attempts: 0,
      enqueuedAt: now,
    };

    if (job.priority === "high") {
      this.highQueue.push(job);
    } else {
      this.normalQueue.push(job);
    }

    void this.processLoop();

    return { ok: true, status: "QUEUED", queueId: job.id };
  }

  enqueueFile(params: {
    to: string;
    fileUrlOrBase64: string;
    fileName: string;
    caption?: string;
    category?: string;
  }): EnqueueResult {
    const to = normalizeDigits(params.to);
    if (!to) {
      return { ok: false, status: "FAILED", reason: "Invalid phone number" };
    }

    const job: OutboundJob = {
      id: `waf_${randomUUID().slice(0, 8)}`,
      kind: "file",
      to,
      message: params.caption ?? "",
      fileUrlOrBase64: params.fileUrlOrBase64,
      fileName: params.fileName,
      category: params.category ?? "EBILL_DELIVERY",
      skipCooldown: true,
      priority: "normal",
      attempts: 0,
      enqueuedAt: Date.now(),
    };

    this.normalQueue.push(job);
    void this.processLoop();

    return { ok: true, status: "QUEUED", queueId: job.id };
  }

  getStats() {
    const now = Date.now();
    this.pruneOldRecords(now);
    const counts = this.getCounts(now);
    return {
      queueSize: this.highQueue.length + this.normalQueue.length,
      highPriorityQueued: this.highQueue.length,
      normalPriorityQueued: this.normalQueue.length,
      sentLastHour: counts.sentLastHour,
      sentToday: counts.sentToday,
      maxPerHour: env.maxPerHour,
      maxPerDay: env.maxPerDay,
    };
  }

  private getCounts(now: number) {
    const hourAgo = now - 60 * 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;
    let sentLastHour = 0;
    let sentToday = 0;
    for (const ts of this.sendTimestamps) {
      if (ts >= dayAgo) sentToday += 1;
      if (ts >= hourAgo) sentLastHour += 1;
    }
    return { sentLastHour, sentToday };
  }

  private pruneOldRecords(now: number): void {
    const dayAgo = now - 24 * 60 * 60 * 1000;
    while (this.sendTimestamps.length > 0 && this.sendTimestamps[0] < dayAgo) {
      this.sendTimestamps.shift();
    }
    for (const [phone, ts] of this.recipientLastSent.entries()) {
      if (now - ts > env.recipientCooldownMs * 2) {
        this.recipientLastSent.delete(phone);
      }
    }
    for (const [key, ts] of this.eventLastSeen.entries()) {
      if (now - ts > env.dedupWindowMs * 2) {
        this.eventLastSeen.delete(key);
      }
    }
  }

  private randomJitterDelay(): number {
    return randomIntBetween(env.minSendDelayMs, env.maxSendDelayMs);
  }

  private async processLoop(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      while (this.highQueue.length > 0 || this.normalQueue.length > 0) {
        const job = this.highQueue.shift() || this.normalQueue.shift();
        if (!job) break;

        // Enforce randomized spacing between consecutive queued sends
        const elapsed = Date.now() - this.lastSendCompletedAt;
        const requiredGap =
          this.lastSendCompletedAt === 0 ? 0 : this.randomJitterDelay();
        if (elapsed < requiredGap) {
          await sleep(requiredGap - elapsed);
        }

        // Apply non-linear pre-send human timing salt (0ms-0.5s, 1s, 1.5s, 2s, 3s...)
        const preSaltMs = computePreSendSaltMs(job.priority);
        if (preSaltMs > 0) {
          await sleep(preSaltMs);
        }

        try {
          job.attempts += 1;
          if (job.kind === "file" && job.fileUrlOrBase64 && job.fileName) {
            await this.engine.sendFile(
              job.to,
              job.fileUrlOrBase64,
              job.fileName,
              job.message
            );
          } else {
            await this.engine.sendText(job.to, job.message);
          }

          const now = Date.now();
          this.lastSendCompletedAt = now;
          this.sendTimestamps.push(now);
          if (!job.skipCooldown) {
            this.recipientLastSent.set(job.to, now);
          }
          console.log(
            `[anti-ban-queue] Sent ${job.id} (${job.category}, salt=${preSaltMs}ms) -> +${job.to}`
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn(
            `[anti-ban-queue] Failed ${job.id} (attempt ${job.attempts}/${env.maxRetries + 1}): ${msg}`
          );
          if (job.attempts <= env.maxRetries) {
            await sleep(2500 * job.attempts);
            if (job.priority === "high") {
              this.highQueue.push(job);
            } else {
              this.normalQueue.push(job);
            }
          }
        }
      }
    } finally {
      this.processing = false;
    }
  }
}
