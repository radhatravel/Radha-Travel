import { useMemo, useState } from "react";
import { ArrowLeft, Eye, FileText, Search } from "lucide-react";
import { mergeBrandConfig } from "../config/defaultBrand";
import type {
  EBillAdapter,
  EBillBrandConfig,
  EBillCustomData,
  EBillRecord,
} from "../types";
import {
  assignSequentialInvoiceNumbers,
  formatDisplayDate,
  formatINR,
  getRecordId,
  resolveEBillInitialData,
  resolveEBillTotals,
} from "../utils/formatters";
import { EBillDocument } from "./EBillDocument";

export interface EBillListProps {
  /** All booking/order records from your backend or store. */
  records: EBillRecord[];
  /** Filter down to `status === "Confirmed"` records (defaults to `true`). */
  confirmedOnly?: boolean;
  /** Brand overrides passed through to `EBillDocument`. */
  brand?: Partial<EBillBrandConfig>;
  /** Persistence & WhatsApp adapter passed through to `EBillDocument`. */
  adapter?: EBillAdapter;
  /** Optional auth token forwarded to adapter methods. */
  adminToken?: string | null;
  /** Optional local unlock password when no backend auth endpoint is used. */
  unlockPassword?: string;
  /** Called whenever a single e-bill is saved & locked. */
  onSaved?: (data: EBillCustomData, record: EBillRecord) => void;
}

/**
 * Searchable E-Bill directory & detail inspector.
 * Automatically assigns chronological `INV-A0001` IDs, displays status badges,
 * and opens the full A4 `EBillDocument` editor/printer on click.
 */
export function EBillList({
  records,
  confirmedOnly = true,
  brand: brandOverrides,
  adapter,
  adminToken = null,
  unlockPassword,
  onSaved,
}: EBillListProps) {
  const brand = useMemo(() => mergeBrandConfig(brandOverrides), [brandOverrides]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const numberedRecords = useMemo(() => {
    const eligible = confirmedOnly
      ? records.filter((r) => r.status === "Confirmed")
      : records;
    return assignSequentialInvoiceNumbers(eligible).reverse();
  }, [records, confirmedOnly]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return numberedRecords;
    return numberedRecords.filter((rec) => {
      const id = getRecordId(rec).toLowerCase();
      const mongoHex = String(rec._id || "").toLowerCase();
      const inv = rec.generatedInvoiceNo.toLowerCase();
      const name = String(rec.customerName || "").toLowerCase();
      const phone = String(rec.phone || "").toLowerCase();
      const trip = String(rec.tripName || "").toLowerCase();
      return (
        inv.includes(q) ||
        id.includes(q) ||
        mongoHex.includes(q) ||
        name.includes(q) ||
        phone.includes(q) ||
        trip.includes(q)
      );
    });
  }, [numberedRecords, searchQuery]);

  const selectedRecord = useMemo(() => {
    if (!selectedId) return null;
    return (
      numberedRecords.find((r) => getRecordId(r) === selectedId) || null
    );
  }, [numberedRecords, selectedId]);

  if (selectedRecord) {
    return (
      <div style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <div
          className="no-print flex flex-wrap items-center justify-between gap-2.5 mb-3.5"
        >
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              color: "#1E293B",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={15} />
            Back to All E-Bills
          </button>

          <span className="text-xs sm:text-[13px] text-slate-500 font-semibold truncate max-w-full">
            {selectedRecord.generatedInvoiceNo} — {selectedRecord.customerName}
          </span>
        </div>

        <EBillDocument
          record={selectedRecord}
          generatedInvoiceNo={selectedRecord.generatedInvoiceNo}
          brand={brandOverrides}
          adapter={adapter}
          adminToken={adminToken}
          unlockPassword={unlockPassword}
          onSaved={onSaved}
        />
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* Header & Search */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <FileText size={20} color={brand.colors.primary} />
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: "18px",
                fontWeight: 800,
                color: "#0F172A",
              }}
            >
              E-Bills & Invoices ({filteredRecords.length})
            </h2>
            <p style={{ margin: 0, fontSize: "12px", color: "#64748B" }}>
              Select any confirmed record to view, edit, print A4, or send PDF via WhatsApp.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            size={15}
            color="#64748B"
            style={{
              position: "absolute",
              left: "11px",
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <input
            type="text"
            placeholder="Search invoice #, name, phone, package..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px 9px 34px",
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              fontSize: "13px",
              boxSizing: "border-box",
            }}
          />
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div
          style={{
            padding: "40px 20px",
            textAlign: "center",
            backgroundColor: "#F8FAFC",
            border: "1px dashed #CBD5E1",
            borderRadius: "12px",
            color: "#64748B",
            fontSize: "14px",
          }}
        >
          No matching e-bills found.
        </div>
      ) : (
        <>
          {/* Mobile Cards View */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredRecords.map((rec) => {
              const resolved = resolveEBillInitialData(rec, rec.generatedInvoiceNo);
              const totals = resolveEBillTotals(resolved);
              const id = getRecordId(rec);

              return (
                <div
                  key={id || rec.generatedInvoiceNo}
                  onClick={() => setSelectedId(id)}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs flex flex-col gap-2.5 cursor-pointer active:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-extrabold tracking-wide"
                      style={{ color: brand.colors.primary }}
                    >
                      {rec.generatedInvoiceNo}
                    </span>
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: "999px",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        backgroundColor:
                          totals.effectiveStatus === "PAID"
                            ? "#DCFCE7"
                            : totals.effectiveStatus === "ADVANCE"
                              ? "#FEF3C7"
                              : "#FEE2E2",
                        color:
                          totals.effectiveStatus === "PAID"
                            ? "#166534"
                            : totals.effectiveStatus === "ADVANCE"
                              ? "#92400E"
                              : "#991B1B",
                      }}
                    >
                      {totals.effectiveStatus}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {rec.customerName}
                    </div>
                    <div className="text-xs text-slate-500">{rec.phone}</div>
                  </div>

                  <div className="text-xs text-slate-700 leading-snug line-clamp-2">
                    {rec.tripName}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-[#06214c]">
                        ₹{formatINR(totals.totalAmount)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatDisplayDate(rec.createdAt)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer"
                      style={{ color: brand.colors.primary }}
                    >
                      <Eye size={14} />
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div
            className="hidden md:block"
            style={{
              overflowX: "auto",
              border: "1px solid #E2E8F0",
              borderRadius: "12px",
              backgroundColor: "#FFFFFF",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "13px",
                textAlign: "left",
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: "#F8FAFC",
                    borderBottom: "1px solid #E2E8F0",
                    color: "#475569",
                    fontSize: "12px",
                  }}
                >
                  <th style={{ padding: "11px 14px" }}>Invoice #</th>
                  <th style={{ padding: "11px 14px" }}>Customer</th>
                  <th style={{ padding: "11px 14px" }}>Package / Service</th>
                  <th style={{ padding: "11px 14px" }}>Date</th>
                  <th style={{ padding: "11px 14px", textAlign: "right" }}>Total</th>
                  <th style={{ padding: "11px 14px" }}>Status</th>
                  <th style={{ padding: "11px 14px", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => {
                  const resolved = resolveEBillInitialData(rec, rec.generatedInvoiceNo);
                  const totals = resolveEBillTotals(resolved);
                  const id = getRecordId(rec);

                  return (
                    <tr
                      key={id || rec.generatedInvoiceNo}
                      onClick={() => setSelectedId(id)}
                      style={{
                        borderBottom: "1px solid #F1F5F9",
                        cursor: "pointer",
                      }}
                    >
                      <td style={{ padding: "12px 14px", fontWeight: 700, color: brand.colors.primary }}>
                        {rec.generatedInvoiceNo}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0F172A" }}>
                          {rec.customerName}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748B" }}>
                          {rec.phone}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", color: "#334155" }}>
                        {rec.tripName}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#475569" }}>
                        {formatDisplayDate(rec.createdAt)}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700 }}>
                        ₹{formatINR(totals.totalAmount)}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 700,
                            backgroundColor:
                              totals.effectiveStatus === "PAID"
                                ? "#DCFCE7"
                                : totals.effectiveStatus === "ADVANCE"
                                  ? "#FEF3C7"
                                  : "#FEE2E2",
                            color:
                              totals.effectiveStatus === "PAID"
                                ? "#166534"
                                : totals.effectiveStatus === "ADVANCE"
                                  ? "#92400E"
                                  : "#991B1B",
                          }}
                        >
                          {totals.effectiveStatus}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(id);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "6px 10px",
                            borderRadius: "6px",
                            border: "1px solid #CBD5E1",
                            backgroundColor: "#FFFFFF",
                            color: brand.colors.primary,
                            fontWeight: 600,
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          <Eye size={14} />
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
