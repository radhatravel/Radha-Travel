import { format } from "date-fns";
import type {
  EBillRecord,
  EBillTotals,
  ResolvedEBillData,
} from "../types";

/**
 * Parses arbitrary date inputs safely, returning null when invalid.
 */
export function safeDate(value?: string | number | Date | null): Date | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a date into a consistent display string with an optional fallback.
 */
export function formatDisplayDate(
  value?: string | number | Date | null,
  pattern = "dd MMM yyyy",
  fallback = "N/A"
): string {
  const parsed = safeDate(value);
  if (!parsed) {
    return typeof value === "string" && value.trim() ? value : fallback;
  }
  return format(parsed, pattern);
}

/**
 * Formats currency in Indian numbering format (e.g. Rs. 12,500).
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Resolves the canonical record identifier used in API requests and display.
 */
export function getRecordId(record: Pick<EBillRecord, "_id" | "bookingId" | "id">): string {
  return String(record.bookingId || record._id || record.id || "");
}

/**
 * Generates sequential invoice IDs (`INV-A0001`, `INV-B0002`, ...) sorted chronologically by `createdAt`.
 * Preserves existing `invoiceCustomData.invoiceNo` or `generatedInvoiceNo` if already assigned.
 */
export function assignSequentialInvoiceNumbers<T extends EBillRecord>(
  records: T[]
): Array<T & { generatedInvoiceNo: string }> {
  const chronological = [...records].sort((a, b) => {
    const tA = safeDate(a.createdAt)?.getTime() ?? 0;
    const tB = safeDate(b.createdAt)?.getTime() ?? 0;
    return tA - tB;
  });

  return chronological.map((record, idx) => {
    const index = idx + 1;
    const letter = String.fromCharCode(65 + ((index - 1) % 26));
    const padded = String(index).padStart(4, "0");
    const generatedInvoiceNo =
      record.invoiceCustomData?.invoiceNo ||
      record.generatedInvoiceNo ||
      `INV-${letter}${padded}`;

    return {
      ...record,
      generatedInvoiceNo,
    };
  });
}

/**
 * Resolves editable invoice fields from a record while applying live payment,
 * rate-per-person fallback, and split-payment precedence rules.
 */
export function resolveEBillInitialData(
  record: EBillRecord,
  fallbackInvoiceNo?: string
): ResolvedEBillData {
  const custom = record.invoiceCustomData || {};

  const invoiceNo =
    custom.invoiceNo ||
    record.generatedInvoiceNo ||
    fallbackInvoiceNo ||
    `INV-${getRecordId(record).slice(-5).toUpperCase() || "00001"}`;

  const invoiceDate =
    custom.invoiceDate ||
    formatDisplayDate(record.createdAt ?? new Date(), "dd MMM yyyy");

  const personsCount =
    Number(custom.persons ?? record.persons ?? 1) > 0
      ? Number(custom.persons ?? record.persons ?? 1)
      : 1;

  const hasExplicitRate =
    custom.rate !== undefined && custom.rate !== "" && custom.rate !== null;
  const defaultRate =
    record.tripName === "custom" ? 0 : Number(record.defaultRate || 0);
  const resolvedRate = hasExplicitRate
    ? Number(custom.rate)
    : Number(defaultRate);

  const advancePaid = Number(
    custom.advancePaid ?? record.paidAmount ?? 0
  );

  const finalRate =
    resolvedRate === 0 && advancePaid > 0
      ? Number((advancePaid / personsCount).toFixed(2))
      : resolvedRate;

  const paymentStatus = String(
    record.paymentStatus || custom.paymentStatus || "PENDING"
  ).toUpperCase();

  const paymentMode = String(
    custom.paymentMode || record.paymentMode || "Cash"
  );

  const cashAmount = Number(custom.cashAmount ?? 0);
  const onlineAmount = Number(custom.onlineAmount ?? 0);

  const rawNotes = String(custom.notes || record.paymentNote || "");
  const noteEmailMatch = rawNotes.match(/(?:^|·)\s*Email\s*:\s*([^·]+)/i);
  const recordEmail =
    typeof record.customerEmail === "string" ? record.customerEmail.trim() : "";
  const customerEmail = String(
    custom.customerEmail ?? (recordEmail || noteEmailMatch?.[1]?.trim() || "")
  );

  const rawTripName = String(custom.tripName || record.tripName || "");
  const explicitVehicle = String(custom.vehicle ?? record.vehicle ?? "").trim();
  let tripName = rawTripName;
  let vehicle = explicitVehicle;

  if (!vehicle && rawTripName) {
    const vehicleParenMatch = rawTripName.match(
      /^(.+?)\s*\(([^)]*(?:urbania|sleeper|mono|bus|coach|seater|traveller|tempo|innova|ertiga|car)[^)]*)\)\s*$/i
    );
    if (vehicleParenMatch) {
      tripName = vehicleParenMatch[1].trim();
      vehicle = vehicleParenMatch[2].trim();
    }
  }

  return {
    invoiceNo,
    invoiceDate,
    customerName: custom.customerName || record.customerName || "",
    phone: custom.phone || record.phone || "",
    customerEmail,
    pickupLocation: custom.pickupLocation || record.pickupLocation || "",
    tripName,
    vehicle,
    tripDate: custom.tripDate || formatDisplayDate(record.tripDate, "dd MMM yyyy", "Flexible"),
    persons: personsCount,
    rate: Number.isFinite(finalRate) ? finalRate : 0,
    paymentMode,
    paymentStatus,
    cashAmount: Number.isFinite(cashAmount) ? cashAmount : 0,
    onlineAmount: Number.isFinite(onlineAmount) ? onlineAmount : 0,
    advancePaid: Number.isFinite(advancePaid) ? advancePaid : 0,
    notes: rawNotes,
  };
}

/**
 * Calculates total bill value, effective paid amount (handling split Cash + Online),
 * remaining balance due, and normalized payment badge status.
 */
export function resolveEBillTotals(data: ResolvedEBillData): EBillTotals {
  const totalAmount = Math.max(0, Number(data.rate || 0) * Math.max(1, Number(data.persons || 1)));

  const splitSum =
    data.paymentMode === "Cash + Online"
      ? Number(data.cashAmount || 0) + Number(data.onlineAmount || 0)
      : Number(data.advancePaid || 0);

  const advancePaid =
    data.paymentStatus === "PAID" && splitSum === 0 && totalAmount > 0
      ? totalAmount
      : Math.max(0, splitSum);

  const balanceDue = Math.max(0, totalAmount - advancePaid);

  let effectiveStatus: "PENDING" | "ADVANCE" | "PAID" = "PENDING";
  if (data.paymentStatus === "PAID" || (totalAmount > 0 && balanceDue === 0 && advancePaid > 0)) {
    effectiveStatus = "PAID";
  } else if (data.paymentStatus === "ADVANCE" || advancePaid > 0) {
    effectiveStatus = "ADVANCE";
  }

  return {
    totalAmount,
    advancePaid,
    balanceDue,
    effectiveStatus,
  };
}
