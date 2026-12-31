import type {
  EBillActionResult,
  EBillAdapter,
  EBillCustomData,
  EBillPaymentMode,
  EBillPaymentStatus,
  EBillRecord,
} from "../types";

export interface EBillApiClientConfig {
  /** Base URL of the API resource, e.g. `https://api.example.com/bookings` or `/api/ebills`. */
  baseUrl: string;
  /** Optional auth verification endpoint if password-unlocking is backed by a server. */
  verifyPasswordUrl?: string;
  /** Static admin/bearer token or callback returning one per request. */
  getAuthToken?: () => string | null | undefined;
  /** Custom headers merged into every request. */
  headers?: Record<string, string>;
}

async function requestJson<T>(
  url: string,
  init: RequestInit,
  extraHeaders?: Record<string, string>
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errorBody = (await response.json()) as { message?: string };
      if (errorBody?.message) {
        message = errorBody.message;
      }
    } catch {
      // Fall back to HTTP status text when error body is non-JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

/**
 * Creates a framework-agnostic REST `EBillAdapter` using standard `fetch`.
 * Compatible with the companion NestJS `EBillController` or any REST server implementing
 * the same endpoint contract.
 */
export function createEBillApiClient(config: EBillApiClientConfig): EBillAdapter {
  const base = config.baseUrl.replace(/\/+$/, "");

  const buildHeaders = (adminToken?: string | null): Record<string, string> => {
    const token = adminToken ?? config.getAuthToken?.() ?? undefined;
    return {
      ...config.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  return {
    async saveAndLock(params: {
      id: string;
      invoiceCustomData: EBillCustomData;
      adminToken?: string | null;
    }): Promise<EBillActionResult> {
      return requestJson<EBillActionResult>(
        `${base}/${encodeURIComponent(params.id)}/invoice`,
        {
          method: "POST",
          body: JSON.stringify({
            invoiceCustomData: params.invoiceCustomData,
            adminToken: params.adminToken,
          }),
        },
        buildHeaders(params.adminToken)
      );
    },

    async sendWhatsApp(params: {
      id: string;
      phone?: string;
      pdfBase64?: string;
      adminToken?: string | null;
    }): Promise<EBillActionResult> {
      return requestJson<EBillActionResult>(
        `${base}/${encodeURIComponent(params.id)}/invoice/whatsapp`,
        {
          method: "POST",
          body: JSON.stringify({
            phone: params.phone,
            pdfBase64: params.pdfBase64,
            adminToken: params.adminToken,
          }),
        },
        buildHeaders(params.adminToken)
      );
    },

    async getForPrint(params: {
      id: string;
      adminToken?: string | null;
    }): Promise<EBillRecord | null> {
      const qs = params.adminToken
        ? `?adminToken=${encodeURIComponent(params.adminToken)}`
        : "";
      return requestJson<EBillRecord | null>(
        `${base}/${encodeURIComponent(params.id)}/print${qs}`,
        { method: "GET" },
        buildHeaders(params.adminToken)
      );
    },

    async verifyUnlockPassword(params: {
      password: string;
    }): Promise<{ success: boolean; message?: string }> {
      const endpoint =
        config.verifyPasswordUrl || `${base}/verify-unlock`;
      return requestJson<{ success: boolean; message?: string }>(
        endpoint,
        {
          method: "POST",
          body: JSON.stringify({ password: params.password }),
        },
        config.headers
      );
    },

    async updatePaymentStatus(params: {
      id: string;
      paymentStatus: EBillPaymentStatus;
      paidAmount?: number;
      paymentNote?: string;
      paymentMode?: EBillPaymentMode;
      sendWhatsApp?: boolean;
      pdfBase64?: string;
      adminToken?: string | null;
    }): Promise<EBillActionResult> {
      return requestJson<EBillActionResult>(
        `${base}/${encodeURIComponent(params.id)}/payment`,
        {
          method: "PUT",
          body: JSON.stringify(params),
        },
        buildHeaders(params.adminToken)
      );
    },
  };
}
