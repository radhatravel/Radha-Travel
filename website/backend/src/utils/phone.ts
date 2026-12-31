/**
 * Normalizes Indian & international phone numbers to digits-only E.164 format
 * (e.g. "+91 98765-43210" -> "919876543210", "09876543210" -> "919876543210").
 * Returns null if the string cannot be a valid WhatsApp-reachable phone number.
 */
export function normalizePhone(raw: string | undefined | null): string | null {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;

  // Strip leading international 00 prefix
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Indian trunk prefix 0XXXXXXXXXX
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  }

  // Bare 10-digit Indian mobile number
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }

  // Valid E.164 numbers are 10 to 15 digits
  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return digits;
}

export function formatDisplayPhone(raw: string): string {
  const normalized = normalizePhone(raw);
  if (!normalized) return raw;
  if (normalized.length === 12 && normalized.startsWith("91")) {
    return `+91 ${normalized.slice(2, 7)} ${normalized.slice(7)}`;
  }
  return `+${normalized}`;
}

export function matchesPredefinedNumber(
  calledNumber: string | undefined | null,
  allowedList: readonly string[]
): boolean {
  if (allowedList.length === 0) return true;
  if (!calledNumber) return true;
  const normalizedCalled = normalizePhone(calledNumber);
  if (!normalizedCalled) return false;
  return allowedList.some((entry) => {
    const normEntry = normalizePhone(entry);
    if (!normEntry) return false;
    return (
      normalizedCalled === normEntry ||
      normalizedCalled.slice(-10) === normEntry.slice(-10)
    );
  });
}
