import { useEffect, useState } from "react";
import type { EBillAdapter, EBillBrandConfig, EBillRecord } from "../types";
import { EBillDocument } from "./EBillDocument";

export interface EBillPrintPageProps {
  /** Preloaded record (skips network fetch if provided). */
  record?: EBillRecord | null;
  /** Record ID to fetch via `adapter.getForPrint` when `record` is omitted. */
  recordId?: string;
  /** Optional invoice number passed via route query params. */
  generatedInvoiceNo?: string;
  /** Optional auth token passed to `adapter.getForPrint`. */
  adminToken?: string | null;
  /** Backend adapter used to fetch the record when `record` is omitted. */
  adapter?: EBillAdapter;
  /** Brand overrides forwarded to `EBillDocument`. */
  brand?: Partial<EBillBrandConfig>;
  /** Automatically open `window.print()` once loaded. */
  autoPrint?: boolean;
}

/**
 * Standalone public/printable E-Bill route view.
 * Renders the read-only `EBillDocument` cleanly with zero navigation chrome.
 */
export function EBillPrintPage({
  record: initialRecord = null,
  recordId,
  generatedInvoiceNo,
  adminToken = null,
  adapter,
  brand,
  autoPrint = false,
}: EBillPrintPageProps) {
  const [record, setRecord] = useState<EBillRecord | null>(initialRecord);
  const [loading, setLoading] = useState(!initialRecord && Boolean(recordId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialRecord) {
      setRecord(initialRecord);
      setLoading(false);
      return;
    }
    if (!recordId || !adapter?.getForPrint) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    adapter
      .getForPrint({ id: recordId, adminToken })
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setError("E-Bill record was not found.");
        } else {
          setRecord(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load E-Bill.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialRecord, recordId, adminToken, adapter]);

  useEffect(() => {
    if (!autoPrint || !record || loading) return;
    const timer = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timer);
  }, [autoPrint, record, loading]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          color: "#475569",
          fontSize: "14px",
        }}
      >
        Loading E-Bill...
      </div>
    );
  }

  if (error || !record) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          color: "#DC2626",
          fontSize: "14px",
        }}
      >
        {error || "No E-Bill record specified."}
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F1F5F9", padding: "16px" }}>
      <EBillDocument
        record={record}
        generatedInvoiceNo={generatedInvoiceNo}
        brand={brand}
        readOnly
      />
    </div>
  );
}
