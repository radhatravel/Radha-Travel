import { randomInt } from "crypto";
import { env } from "../config/env";
import { formatDisplayPhone } from "./phone";

const lastPickedIndex = new Map<string, number>();

function pickVariant(key: string, variants: string[]): string {
  if (variants.length <= 1) return variants[0] ?? "";
  const prev = lastPickedIndex.get(key);
  let next = randomInt(0, variants.length);
  if (next === prev) {
    next = (next + 1 + randomInt(0, variants.length - 1)) % variants.length;
  }
  lastPickedIndex.set(key, next);
  return variants[next];
}

export function buildCustomerMissedCallMessage(callerName?: string | null): string {
  const greeting = callerName ? `Hi ${callerName}` : "Hello";
  const brand = env.businessName;
  const site = env.businessWebsite;

  return pickVariant("customer_missed", [
    `${greeting}! Sorry we missed your call at ${brand} 🙏. Our travel team will call you back shortly. Meanwhile, reply here with your route, date & passenger count for a quick quote. (${site})`,
    `${greeting}, thank you for reaching out to ${brand}. We couldn't pick up your call right now — we'll get back to you very soon! Feel free to message your trip details here.`,
    `${greeting}! We noticed we missed your call at ${brand}. Our desk will return your call shortly. If it's urgent for bus or tour booking, just reply to this WhatsApp message.`,
  ]);
}

export function buildCustomerAnsweredCallMessage(
  callerName?: string | null
): string {
  const greeting = callerName ? `Hi ${callerName}` : "Hello";
  const brand = env.businessName;
  const site = env.businessWebsite;

  return pickVariant("customer_answered", [
    `${greeting}! Thank you for calling ${brand} 🙏. If you need tour itineraries, bus availability, or a booking invoice, just reply here or visit ${site}.`,
    `${greeting}, thanks for speaking with ${brand}! Save this number for quick trip updates, pickup details, and bookings. Have a great day!`,
    `${greeting}! Thanks for calling ${brand}. Let us know whenever you'd like us to share package rates or vehicle options right here on WhatsApp. (${site})`,
  ]);
}

export function buildOwnerMissedCallAlert(params: {
  callerPhone: string;
  callerName?: string | null;
  calledNumber?: string | null;
  occurredAt: string;
  source: string;
  isRepeatCaller?: boolean;
}): string {
  const timeLabel = new Date(params.occurredAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const displayCaller = formatDisplayPhone(params.callerPhone);
  const nameLine = params.callerName ? `Name: ${params.callerName}\n` : "";
  const simLine = params.calledNumber
    ? `Line: ${formatDisplayPhone(params.calledNumber)}\n`
    : "";
  const repeatTag = params.isRepeatCaller ? " (Existing Customer)" : " (New Lead)";

  return [
    `🚨 *Missed Call Alert — ${env.businessName}*`,
    `${nameLine}Caller: ${displayCaller}${repeatTag}`,
    `${simLine}Time: ${timeLabel}`,
    `Source: ${params.source}`,
    `Action: Auto-reply queued on WhatsApp. Please call back when free.`,
  ]
    .filter(Boolean)
    .join("\n");
}
