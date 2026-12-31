import { env } from "../config/env";
import {
  formatDisplayPhone,
  matchesPredefinedNumber,
  normalizePhone,
} from "../utils/phone";
import {
  buildCustomerAnsweredCallMessage,
  buildCustomerMissedCallMessage,
  buildOwnerMissedCallAlert,
} from "../utils/templates";
import {
  dataStore,
  type CallLogRecord,
  type CallSource,
  type CallStatus,
  type MessageLogRecord,
  type NotificationRecord,
} from "./dataStore";
import { notificationBus } from "./notificationBus";
import { enqueueWhatsappMessage } from "./whatsappBridge";

export interface RawCallEventInput {
  callerPhone?: string;
  phone?: string;
  from?: string;
  number?: string;
  callerName?: string;
  name?: string;
  calledNumber?: string;
  to?: string;
  simNumber?: string;
  status?: string;
  event?: string;
  type?: string;
  durationSec?: number | string;
  duration?: number | string;
  timestamp?: string;
  source?: string;
}

export interface ProcessCallResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  callLog?: CallLogRecord;
  notification?: NotificationRecord | null;
  customerMessage?: MessageLogRecord | null;
  ownerMessage?: MessageLogRecord | null;
}

function normalizeCallStatus(raw?: string): CallStatus {
  const value = (raw || "").trim().toUpperCase();
  if (
    value.includes("MISS") ||
    value === "NO_ANSWER" ||
    value === "NOANSWER" ||
    value === "UNANSWERED" ||
    value === "CANCEL"
  ) {
    return "MISSED";
  }
  if (value.includes("REJECT") || value.includes("DECLIN") || value === "BUSY") {
    return "REJECTED";
  }
  return "ANSWERED";
}

function normalizeSource(raw?: string): CallSource {
  const value = (raw || "").trim().toUpperCase();
  if (value === "SIMULATOR") return "SIMULATOR";
  if (value === "CLOUD_TELEPHONY" || value === "EXOTEL" || value === "MYOPERATOR" || value === "TWILIO") {
    return "CLOUD_TELEPHONY";
  }
  return "MACRODROID";
}

export async function processIncomingCallEvent(
  input: RawCallEventInput
): Promise<ProcessCallResult> {
  const rawCaller = input.callerPhone || input.phone || input.from || input.number;
  const callerPhone = normalizePhone(rawCaller);
  if (!callerPhone) {
    return {
      ok: false,
      skipped: true,
      reason: `Invalid or missing caller phone number: "${rawCaller ?? ""}"`,
    };
  }

  const calledNumber = input.calledNumber || input.to || input.simNumber || null;
  if (!matchesPredefinedNumber(calledNumber, env.predefinedCallNumbers)) {
    return {
      ok: true,
      skipped: true,
      reason: `Call on line "${calledNumber}" ignored (not in PREDEFINED_CALL_NUMBERS).`,
    };
  }

  const status = normalizeCallStatus(input.status || input.event || input.type);
  const source = normalizeSource(input.source);
  const callerName = (input.callerName || input.name || "").trim() || null;
  const durationSec = Math.max(
    0,
    Math.floor(Number(input.durationSec ?? input.duration ?? 0) || 0)
  );
  const occurredAt =
    input.timestamp && !Number.isNaN(Date.parse(input.timestamp))
      ? new Date(input.timestamp).toISOString()
      : new Date().toISOString();

  // Deduplicate rapid double-triggers from Android MacroDroid
  const duplicate = await dataStore.findRecentDuplicateCall(
    callerPhone,
    status,
    env.duplicateCallWindowMs
  );
  if (duplicate) {
    return {
      ok: true,
      skipped: true,
      reason: "Duplicate call event ignored within dedup window.",
      callLog: duplicate,
    };
  }

  // Upsert customer in CRM
  const { customer, isNew } = await dataStore.upsertCustomerFromCall({
    phone: callerPhone,
    name: callerName,
    status,
    occurredAt,
  });

  // Save call log
  const callLog = await dataStore.createCallLog({
    customerId: customer.id,
    callerPhone,
    callerName: callerName || (customer.name.startsWith("Caller ") ? null : customer.name),
    calledNumber,
    status,
    source,
    durationSec,
    occurredAt,
  });

  notificationBus.publish("call", callLog);

  const isMissed = status === "MISSED" || status === "REJECTED";
  let notification: NotificationRecord | null = null;
  let ownerMessage: MessageLogRecord | null = null;
  let customerMessage: MessageLogRecord | null = null;

  if (isMissed) {
    // 1. Auto-create a high-priority callback lead for new callers
    if (isNew) {
      await dataStore.createLead({
        customerId: customer.id,
        title: `Missed Call from ${formatDisplayPhone(callerPhone)}`,
        source: "CALL_MISSED",
        priority: "HIGH",
        notes: `Captured automatically via ${source} on ${calledNumber ?? "primary line"}.`,
      });
    }

    // 2. Create CRM Bell Notification + broadcast in real time via SSE
    notification = await dataStore.createNotification({
      type: "MISSED_CALL",
      title: `Missed Call: ${callLog.callerName || formatDisplayPhone(callerPhone)}`,
      message: `${formatDisplayPhone(callerPhone)} called${calledNumber ? ` on ${calledNumber}` : ""} and was missed. Callback needed.`,
      callerPhone,
      callLogId: callLog.id,
    });
    notificationBus.publish("notification", notification);

    // 3. Notify OWNER on WhatsApp via Render #2 (with short dedup only)
    const ownerPhone = normalizePhone(env.ownerAlertPhone);
    if (ownerPhone && ownerPhone !== callerPhone) {
      const ownerBody = buildOwnerMissedCallAlert({
        callerPhone,
        callerName: callLog.callerName,
        calledNumber,
        occurredAt,
        source,
        isRepeatCaller: !isNew,
      });

      const ownerDeduped = await dataStore.hasRecentOutboundMessage(
        ownerPhone,
        ["OWNER_MISSED_ALERT"],
        env.ownerAlertDedupMs
      );
      if (ownerDeduped) {
        ownerMessage = await dataStore.createMessageLog({
          customerId: null,
          callLogId: callLog.id,
          toPhone: ownerPhone,
          category: "OWNER_MISSED_ALERT",
          body: ownerBody,
          status: "SKIPPED_DEDUP",
          errorMessage: "Owner alert dedup window active",
        });
      } else {
        const res = await enqueueWhatsappMessage({
          to: ownerPhone,
          message: ownerBody,
          category: "OWNER_MISSED_ALERT",
          eventKey: `owner_${callerPhone}_${callLog.id}`,
          skipCooldown: true,
          priority: "high",
        });
        ownerMessage = await dataStore.createMessageLog({
          customerId: null,
          callLogId: callLog.id,
          toPhone: ownerPhone,
          category: "OWNER_MISSED_ALERT",
          body: ownerBody,
          status: res.status,
          agentQueueId: res.queueId ?? null,
          errorMessage: res.error ?? res.reason ?? null,
        });
      }
      notificationBus.publish("message", ownerMessage);
    }

    // 4. Notify CUSTOMER on WhatsApp (missed call apology + callback promise)
    const isSimulator = source === "SIMULATOR";
    const customerBody = buildCustomerMissedCallMessage(callLog.callerName);
    const inCooldown =
      !isSimulator &&
      (await dataStore.hasRecentOutboundMessage(
        callerPhone,
        ["CUSTOMER_MISSED_CALL", "CUSTOMER_ANSWERED_CALL"],
        env.customerAutoReplyCooldownMs
      ));
    if (inCooldown) {
      customerMessage = await dataStore.createMessageLog({
        customerId: customer.id,
        callLogId: callLog.id,
        toPhone: callerPhone,
        category: "CUSTOMER_MISSED_CALL",
        body: customerBody,
        status: "SKIPPED_COOLDOWN",
        errorMessage: "Anti-ban per-caller cooldown active",
      });
    } else {
      const res = await enqueueWhatsappMessage({
        to: callerPhone,
        message: customerBody,
        category: "CUSTOMER_MISSED_CALL",
        eventKey: isSimulator
          ? `cust_missed_${callerPhone}_${callLog.id}`
          : `cust_missed_${callerPhone}`,
        skipCooldown: isSimulator,
        priority: "normal",
      });
      customerMessage = await dataStore.createMessageLog({
        customerId: customer.id,
        callLogId: callLog.id,
        toPhone: callerPhone,
        category: "CUSTOMER_MISSED_CALL",
        body: customerBody,
        status: res.status,
        agentQueueId: res.queueId ?? null,
        errorMessage: res.error ?? res.reason ?? null,
      });
    }
    notificationBus.publish("message", customerMessage);
  } else {
    // ANSWERED call: send customer thank-you message on WhatsApp (respects anti-ban cooldown)
    const isSimulator = source === "SIMULATOR";
    const customerBody = buildCustomerAnsweredCallMessage(callLog.callerName);
    const inCooldown =
      !isSimulator &&
      (await dataStore.hasRecentOutboundMessage(
        callerPhone,
        ["CUSTOMER_MISSED_CALL", "CUSTOMER_ANSWERED_CALL"],
        env.customerAutoReplyCooldownMs
      ));
    if (inCooldown) {
      customerMessage = await dataStore.createMessageLog({
        customerId: customer.id,
        callLogId: callLog.id,
        toPhone: callerPhone,
        category: "CUSTOMER_ANSWERED_CALL",
        body: customerBody,
        status: "SKIPPED_COOLDOWN",
        errorMessage: "Anti-ban per-caller cooldown active",
      });
    } else {
      const res = await enqueueWhatsappMessage({
        to: callerPhone,
        message: customerBody,
        category: "CUSTOMER_ANSWERED_CALL",
        eventKey: isSimulator
          ? `cust_answered_${callerPhone}_${callLog.id}`
          : `cust_answered_${callerPhone}`,
        skipCooldown: isSimulator,
        priority: "normal",
      });
      customerMessage = await dataStore.createMessageLog({
        customerId: customer.id,
        callLogId: callLog.id,
        toPhone: callerPhone,
        category: "CUSTOMER_ANSWERED_CALL",
        body: customerBody,
        status: res.status,
        agentQueueId: res.queueId ?? null,
        errorMessage: res.error ?? res.reason ?? null,
      });
    }
    notificationBus.publish("message", customerMessage);
  }

  return {
    ok: true,
    callLog,
    notification,
    customerMessage,
    ownerMessage,
  };
}
