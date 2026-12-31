import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  CreditCard,
  Download,
  FileText,
  Globe,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Send,
  Unlock,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { mergeBrandConfig } from "../config/defaultBrand";
import type {
  EBillAdapter,
  EBillBrandConfig,
  EBillCustomData,
  EBillRecord,
  ResolvedEBillData,
} from "../types";
import {
  formatINR,
  getRecordId,
  resolveEBillInitialData,
  resolveEBillTotals,
} from "../utils/formatters";
import { downloadEBillPDF, generateEBillPDF } from "../utils/pdfGenerator";

export interface EBillDocumentProps {
  /** Booking or order record to render. */
  record: EBillRecord;
  /** Optional sequential invoice number override (e.g. `INV-A0001`). */
  generatedInvoiceNo?: string;
  /** Brand identity, contact details, colors, terms, and logos. */
  brand?: Partial<EBillBrandConfig>;
  /** Backend/persistence adapter. If omitted, editing works in local UI state. */
  adapter?: EBillAdapter;
  /** Optional auth token passed to `adapter` methods. */
  adminToken?: string | null;
  /** Disables editing, locking, and unlock actions (ideal for customer print view). */
  readOnly?: boolean;
  /** Optional fallback password checked locally when `adapter.verifyUnlockPassword` is absent. */
  unlockPassword?: string;
  /** DOM element ID applied to the A4 sheet (defaults to `ebill-print-area`). */
  elementId?: string;
  /** Callback invoked after Save & Lock completes. */
  onSaved?: (data: EBillCustomData, record: EBillRecord) => void;
  /** Optional custom print handler; defaults to `window.print()`. */
  onPrint?: () => void;
}

const A4_WIDTH_PX = 794;
const PRINT_HOST_ID = "ebill-print-host";

const PAYMENT_STATUS_BADGE: Record<
  "PENDING" | "ADVANCE" | "PAID",
  { bg: string; color: string; border: string; label: string }
> = {
  PAID: {
    bg: "#DCFCE7",
    color: "#166534",
    border: "#BBF7D0",
    label: "PAID IN FULL",
  },
  ADVANCE: {
    bg: "#FEF3C7",
    color: "#92400E",
    border: "#FDE68A",
    label: "ADVANCE PAID",
  },
  PENDING: {
    bg: "#FDE8DF",
    color: "#9A3412",
    border: "#FBD2C0",
    label: "PAYMENT PENDING",
  },
};

function parsePaymentRemarksMeta(
  rawNotes: string,
  recordEmail?: unknown
): { remarks: string; groupMembers: string; email: string } {
  const parts = (rawNotes || "")
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean);

  let groupMembers = "";
  let email = typeof recordEmail === "string" ? recordEmail.trim() : "";
  const remarkParts: string[] = [];

  for (const part of parts) {
    const groupMatch = part.match(/^Group\/Family(?:\s+Members)?\s*:\s*(.+)$/i);
    if (groupMatch) {
      groupMembers = groupMatch[1].trim();
      continue;
    }
    const emailMatch = part.match(/^Email\s*:\s*(.+)$/i);
    if (emailMatch) {
      if (!email) email = emailMatch[1].trim();
      continue;
    }
    remarkParts.push(part);
  }

  return {
    remarks: remarkParts.join(" · "),
    groupMembers,
    email,
  };
}

function FieldInput({
  value,
  onChange,
  type = "text",
  min,
  borderColor,
  style,
}: {
  value: string | number;
  onChange: (val: string) => void;
  type?: "text" | "number";
  min?: number;
  borderColor: string;
  style?: React.CSSProperties;
}) {
  return (
    <input
      type={type}
      min={min}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: "100%",
        padding: "4px 6px",
        fontSize: "12px",
        fontWeight: 600,
        border: `1px solid ${borderColor}`,
        borderRadius: "4px",
        backgroundColor: "#F8FAFC",
        color: "#0F172A",
        outline: "none",
        boxSizing: "border-box",
        ...style,
      }}
    />
  );
}

/**
 * Full-featured, A4 printable & editable E-Bill / Tax Receipt component.
 * Supports responsive viewport scaling, lock/unlock editing, split Cash + Online
 * payment breakdown, client-side A4 PDF generation, and WhatsApp dispatch.
 */
export function EBillDocument({
  record,
  generatedInvoiceNo,
  brand: brandOverrides,
  adapter,
  adminToken = null,
  readOnly = false,
  unlockPassword,
  elementId = "ebill-print-area",
  onSaved,
  onPrint,
}: EBillDocumentProps) {
  const brand = useMemo(() => mergeBrandConfig(brandOverrides), [brandOverrides]);
  const recordId = getRecordId(record);

  const [data, setData] = useState<ResolvedEBillData>(() =>
    resolveEBillInitialData(record, generatedInvoiceNo)
  );
  const [isEditing, setIsEditing] = useState(false);
  const [scale, setScale] = useState(1);
  const [userZoomOffset, setUserZoomOffset] = useState(0);

  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [verifyingUnlock, setVerifyingUnlock] = useState(false);

  const [saving, setSaving] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setData(resolveEBillInitialData(record, generatedInvoiceNo));
    setIsEditing(false);
    setFeedback(null);
  }, [record, generatedInvoiceNo]);

  useEffect(() => {
    const computeScale = () => {
      if (typeof window === "undefined") return;
      const available = window.innerWidth - 32;
      const baseScale = available < A4_WIDTH_PX ? Math.max(0.42, available / A4_WIDTH_PX) : 1;
      setScale(Math.min(1.25, Math.max(0.4, baseScale + userZoomOffset)));
    };
    computeScale();
    window.addEventListener("resize", computeScale);
    return () => window.removeEventListener("resize", computeScale);
  }, [userZoomOffset]);

  const cleanupPrintHost = useCallback(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.remove("ebill-printing");
    const existing = document.getElementById(PRINT_HOST_ID);
    if (existing) existing.remove();
  }, []);

  const preparePrintHost = useCallback(() => {
    if (typeof document === "undefined") return;
    const sourceEl = document.getElementById(elementId);
    if (!sourceEl) return;

    cleanupPrintHost();

    const host = document.createElement("div");
    host.id = PRINT_HOST_ID;

    const clone = sourceEl.cloneNode(true) as HTMLElement;
    clone.id = `${elementId}-print-clone`;
    clone.style.minHeight = "296mm";
    clone.style.margin = "0 auto";
    clone.style.boxShadow = "none";

    host.appendChild(clone);
    document.body.appendChild(host);
    document.documentElement.classList.add("ebill-printing");
  }, [cleanupPrintHost, elementId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.addEventListener("beforeprint", preparePrintHost);
    window.addEventListener("afterprint", cleanupPrintHost);
    return () => {
      window.removeEventListener("beforeprint", preparePrintHost);
      window.removeEventListener("afterprint", cleanupPrintHost);
      cleanupPrintHost();
    };
  }, [preparePrintHost, cleanupPrintHost]);

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
      return;
    }
    preparePrintHost();
    window.print();
  };

  const totals = useMemo(() => resolveEBillTotals(data), [data]);
  const badge = PAYMENT_STATUS_BADGE[totals.effectiveStatus];
  const { primary, dark, border, accentGreen } = brand.colors;
  const remarksMeta = useMemo(
    () => parsePaymentRemarksMeta(data.notes, record.customerEmail),
    [data.notes, record.customerEmail]
  );
  const displayAddress = useMemo(
    () => brand.address.replace(/^Radha\s+Travels?,\s*/i, ""),
    [brand.address]
  );
  const displayWebsite = useMemo(
    () => (brand.website ? brand.website.replace(/^https?:\/\//i, "").replace(/\/+$/, "") : ""),
    [brand.website]
  );

  const updateField = <K extends keyof ResolvedEBillData>(
    key: K,
    value: ResolvedEBillData[K]
  ) => {
    setData((prev) => {
      const next = { ...prev, [key]: value };
      if (next.paymentMode === "Cash + Online") {
        next.advancePaid = Number(next.cashAmount || 0) + Number(next.onlineAmount || 0);
      }
      return next;
    });
  };

  const handleRequestUnlock = () => {
    if (readOnly) return;
    if (isEditing) {
      setIsEditing(false);
      return;
    }
    if (!adapter?.verifyUnlockPassword && !unlockPassword) {
      setIsEditing(true);
      return;
    }
    setPasswordInput("");
    setUnlockError("");
    setIsUnlockModalOpen(true);
  };

  const handleVerifyUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setUnlockError("Please enter password.");
      return;
    }
    setVerifyingUnlock(true);
    setUnlockError("");
    try {
      if (adapter?.verifyUnlockPassword) {
        const res = await adapter.verifyUnlockPassword({
          password: passwordInput,
        });
        if (!res.success) {
          setUnlockError(res.message || "Incorrect password.");
          return;
        }
      } else if (unlockPassword && passwordInput !== unlockPassword) {
        setUnlockError("Incorrect password.");
        return;
      }
      setIsEditing(true);
      setIsUnlockModalOpen(false);
      setPasswordInput("");
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : "Failed to verify password."
      );
    } finally {
      setVerifyingUnlock(false);
    }
  };

  const handleSaveAndLock = async () => {
    setSaving(true);
    setFeedback(null);

    const payload: EBillCustomData = {
      invoiceNo: data.invoiceNo,
      invoiceDate: data.invoiceDate,
      customerName: data.customerName,
      phone: data.phone,
      customerEmail: data.customerEmail,
      pickupLocation: data.pickupLocation,
      tripName: data.tripName,
      vehicle: data.vehicle,
      tripDate: data.tripDate,
      persons: data.persons,
      rate: data.rate,
      paymentMode: data.paymentMode,
      paymentStatus: totals.effectiveStatus,
      cashAmount: data.cashAmount,
      onlineAmount: data.onlineAmount,
      advancePaid: totals.advancePaid,
      balanceDue: totals.balanceDue,
      notes: data.notes,
      savedAt: new Date().toISOString(),
    };

    try {
      if (adapter?.saveAndLock && recordId) {
        const res = await adapter.saveAndLock({
          id: recordId,
          invoiceCustomData: payload,
          adminToken,
        });
        setFeedback({
          type: res.success ? "success" : "error",
          text: res.success
            ? "E-Bill saved and locked successfully."
            : res.message || "Failed to save e-bill.",
        });
        if (!res.success) return;
      } else {
        setFeedback({
          type: "success",
          text: "E-Bill updated in local view.",
        });
      }
      setIsEditing(false);
      onSaved?.(payload, record);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsApp = async () => {
    if (!adapter?.sendWhatsApp || !recordId) return;
    setSendingWhatsApp(true);
    setFeedback(null);
    try {
      let pdfBase64: string | undefined;
      try {
        pdfBase64 = await generateEBillPDF(elementId);
      } catch {
        // Proceed with text notification if canvas capture is blocked by CORS assets.
      }
      const res = await adapter.sendWhatsApp({
        id: recordId,
        phone: data.phone,
        pdfBase64,
        adminToken,
      });
      setFeedback({
        type: res.success && res.whatsappSent !== false ? "success" : "error",
        text:
          res.whatsappSent === false
            ? res.message || "WhatsApp dispatch failed."
            : "E-Bill sent on WhatsApp.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "WhatsApp dispatch error.",
      });
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPdf(true);
    setFeedback(null);
    try {
      const safeName = `${data.invoiceNo || "e-bill"}-${data.customerName || "receipt"}`
        .replace(/[^a-zA-Z0-9-_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      await downloadEBillPDF(elementId, `${safeName}.pdf`);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not generate PDF.",
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const toolbarBtnStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "7px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    border: "1px solid #CBD5E1",
    backgroundColor: "#FFFFFF",
    color: "#1E293B",
  };

  return (
    <div style={{ width: "100%", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <style>{`
        @media screen {
          #${PRINT_HOST_ID} {
            display: none !important;
          }
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            background-image: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html.ebill-printing,
          html.ebill-printing body {
            width: 210mm !important;
            min-height: 0 !important;
            height: auto !important;
            overflow: visible !important;
          }
          html.ebill-printing body > *:not(#${PRINT_HOST_ID}) {
            display: none !important;
          }
          #${PRINT_HOST_ID} {
            display: block !important;
            width: 210mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          .no-print {
            display: none !important;
          }
          .ebill-scale-shell {
            transform: none !important;
            width: 210mm !important;
            margin: 0 !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {/* Top Action Toolbar */}
      <div
        className="no-print"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          padding: "12px 16px",
          marginBottom: "16px",
          backgroundColor: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setUserZoomOffset((z) => Math.max(-0.4, z - 0.1))}
            style={toolbarBtnStyle}
            title="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#475569",
              minWidth: "46px",
              textAlign: "center",
            }}
          >
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setUserZoomOffset((z) => Math.min(0.4, z + 0.1))}
            style={toolbarBtnStyle}
            title="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={handleRequestUnlock}
                style={{
                  ...toolbarBtnStyle,
                  backgroundColor: isEditing ? "#FEF3C7" : "#FFFFFF",
                  borderColor: isEditing ? "#F59E0B" : "#CBD5E1",
                  color: isEditing ? "#92400E" : "#1E293B",
                }}
              >
                {isEditing ? <Lock size={15} /> : <Unlock size={15} />}
                {isEditing ? "Cancel Edit" : "Unlock & Edit"}
              </button>

              {isEditing && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAndLock}
                  style={{
                    ...toolbarBtnStyle,
                    backgroundColor: accentGreen,
                    borderColor: accentGreen,
                    color: "#FFFFFF",
                  }}
                >
                  <Check size={15} />
                  {saving ? "Saving..." : "Save & Lock"}
                </button>
              )}
            </>
          )}

          {!readOnly && adapter?.sendWhatsApp && (
            <button
              type="button"
              disabled={sendingWhatsApp}
              onClick={handleSendWhatsApp}
              style={{
                ...toolbarBtnStyle,
                backgroundColor: "#16A34A",
                borderColor: "#16A34A",
                color: "#FFFFFF",
              }}
            >
              <MessageCircle size={15} />
              {sendingWhatsApp ? "Sending..." : "Send WhatsApp"}
            </button>
          )}

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPDF}
            style={toolbarBtnStyle}
          >
            <Download size={15} />
            {downloadingPdf ? "Exporting..." : "Download PDF"}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            style={{
              ...toolbarBtnStyle,
              backgroundColor: primary,
              borderColor: primary,
              color: "#FFFFFF",
            }}
          >
            <Printer size={15} />
            Print A4
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className="no-print"
          style={{
            padding: "10px 14px",
            marginBottom: "12px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 600,
            backgroundColor: feedback.type === "success" ? "#DCFCE7" : "#FEE2E2",
            color: feedback.type === "success" ? "#166534" : "#991B1B",
            border: `1px solid ${
              feedback.type === "success" ? "#86EFAC" : "#FCA5A5"
            }`,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Centered Scaled A4 Sheet */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          overflowX: "auto",
          paddingBottom: "24px",
        }}
      >
        <div
          className="ebill-scale-shell"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top center",
            width: "210mm",
            boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
            backgroundColor: "#FFFFFF",
          }}
        >
          <div
            id={elementId}
            style={{
              position: "relative",
              width: "210mm",
              minHeight: "296mm",
              padding: "28px 32px 24px",
              boxSizing: "border-box",
              backgroundColor: "#FFFFFF",
              color: "#0F172A",
              fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            {/* Subtle Center Watermark Emblem */}
            {brand.assets.logoUrl && (
              <img
                src={brand.assets.logoUrl}
                alt=""
                style={{
                  position: "absolute",
                  top: "52%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "520px",
                  maxWidth: "74%",
                  opacity: 0.065,
                  pointerEvents: "none",
                }}
              />
            )}

            <div style={{ position: "relative", zIndex: 1 }}>
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "16px",
                  paddingBottom: "20px",
                  borderBottom: "1px solid #E2E8F0",
                }}
              >
                <div style={{ display: "flex", gap: "18px", alignItems: "center" }}>
                  <img
                    src={brand.assets.headerLogoUrl || brand.assets.logoUrl}
                    alt={brand.companyName}
                    style={{
                      height: "66px",
                      width: "auto",
                      objectFit: "contain",
                      flexShrink: 0,
                    }}
                  />
                  <div
                    style={{
                      width: "1px",
                      height: "74px",
                      backgroundColor: "#CBD5E1",
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <h1
                      style={{
                        margin: 0,
                        fontSize: "25px",
                        fontWeight: 800,
                        color: "#0F172A",
                        letterSpacing: "-0.015em",
                        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                        lineHeight: 1.15,
                      }}
                    >
                      {brand.companyName}
                    </h1>
                    <p
                      style={{
                        margin: "4px 0 9px",
                        fontSize: "13px",
                        fontWeight: 500,
                        color: "#475569",
                      }}
                    >
                      {brand.tagline}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12.5px",
                        color: "#334155",
                        marginBottom: "5px",
                      }}
                    >
                      <MapPin size={14} color={primary} style={{ flexShrink: 0 }} />
                      <span>{displayAddress}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "16px",
                        fontSize: "12.5px",
                        color: "#334155",
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Phone size={13} color={primary} style={{ flexShrink: 0 }} />
                        <span>{brand.phone}</span>
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Mail size={13} color={primary} style={{ flexShrink: 0 }} />
                        <span>{brand.email}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right", minWidth: "200px" }}>
                  <div
                    style={{
                      display: "inline-block",
                      backgroundColor: "#E3EEF9",
                      color: primary,
                      padding: "6px 18px",
                      borderRadius: "999px",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      letterSpacing: "0.05em",
                      marginBottom: "11px",
                    }}
                  >
                    OFFICIAL E-BILL
                  </div>
                  <div style={{ fontSize: "13px", lineHeight: 1.75 }}>
                    <div>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Invoice No: </strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.invoiceNo}
                          onChange={(v) => updateField("invoiceNo", v)}
                          borderColor={border}
                          style={{ width: "130px", display: "inline-block" }}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.invoiceNo}</span>
                      )}
                    </div>
                    <div>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Invoice Date: </strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.invoiceDate}
                          onChange={(v) => updateField("invoiceDate", v)}
                          borderColor={border}
                          style={{ width: "130px", display: "inline-block" }}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.invoiceDate}</span>
                      )}
                    </div>
                    {recordId && (
                      <div>
                        <strong style={{ color: "#0F172A", fontWeight: 700 }}>Ref ID: </strong>
                        <span style={{ color: "#334155", fontWeight: 400 }}>{recordId}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer & Booking Details (directly on page, bold section headings) */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "28px",
                  marginTop: "22px",
                }}
              >
                {/* Billed To Section */}
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      paddingBottom: "7px",
                      marginBottom: "12px",
                      borderBottom: "1.5px solid #E2E8F0",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      color: primary,
                      letterSpacing: "0.04em",
                    }}
                  >
                    <User size={15} color={primary} style={{ flexShrink: 0 }} />
                    <span>BILLED TO / CUSTOMER DETAILS</span>
                  </div>
                  <div style={{ display: "grid", gap: "9px", fontSize: "13px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Name:</strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.customerName}
                          onChange={(v) => updateField("customerName", v)}
                          borderColor={border}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.customerName}</span>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Phone:</strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.phone}
                          onChange={(v) => updateField("phone", v)}
                          borderColor={border}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.phone}</span>
                      )}
                    </div>
                    {(data.customerEmail || remarksMeta.email || isEditing) && (
                      <div style={{ display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px", alignItems: "center" }}>
                        <strong style={{ color: "#0F172A", fontWeight: 700 }}>Email:</strong>
                        {isEditing ? (
                          <FieldInput
                            value={data.customerEmail}
                            onChange={(v) => updateField("customerEmail", v)}
                            borderColor={border}
                          />
                        ) : (
                          <span style={{ color: "#334155", fontWeight: 400, wordBreak: "break-word" }}>
                            {data.customerEmail || remarksMeta.email}
                          </span>
                        )}
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Pickup / Address:</strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.pickupLocation}
                          onChange={(v) => updateField("pickupLocation", v)}
                          borderColor={border}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.pickupLocation || "As Scheduled"}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Service / Booking Summary Section */}
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      paddingBottom: "7px",
                      marginBottom: "12px",
                      borderBottom: "1.5px solid #E2E8F0",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      color: primary,
                      letterSpacing: "0.04em",
                    }}
                  >
                    <Calendar size={15} color={primary} style={{ flexShrink: 0 }} />
                    <span>BOOKING SUMMARY</span>
                  </div>
                  <div style={{ display: "grid", gap: "9px", fontSize: "13px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "116px 1fr", gap: "8px", alignItems: "start" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Package:</strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.tripName}
                          onChange={(v) => updateField("tripName", v)}
                          borderColor={border}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400, lineHeight: 1.4 }}>{data.tripName}</span>
                      )}
                    </div>
                    {(data.vehicle || isEditing) && (
                      <div style={{ display: "grid", gridTemplateColumns: "116px 1fr", gap: "8px", alignItems: "center" }}>
                        <strong style={{ color: "#0F172A", fontWeight: 700 }}>Bus:</strong>
                        {isEditing ? (
                          <FieldInput
                            value={data.vehicle}
                            onChange={(v) => updateField("vehicle", v)}
                            borderColor={border}
                          />
                        ) : (
                          <span style={{ color: "#334155", fontWeight: 400 }}>{data.vehicle}</span>
                        )}
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "116px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Travel Date:</strong>
                      {isEditing ? (
                        <FieldInput
                          value={data.tripDate}
                          onChange={(v) => updateField("tripDate", v)}
                          borderColor={border}
                        />
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.tripDate}</span>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "116px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Status:</strong>
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 13px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 800,
                            letterSpacing: "0.03em",
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fare Breakdown Table */}
              <table
                style={{
                  width: "100%",
                  borderCollapse: "separate",
                  borderSpacing: 0,
                  marginTop: "24px",
                  fontSize: "13.5px",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#E4ECF5", color: "#233B54" }}>
                    <th
                      style={{
                        padding: "11px 14px",
                        textAlign: "left",
                        fontSize: "12px",
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                        backgroundColor: "#E4ECF5",
                        color: "#233B54",
                        borderTop: "1px solid #D1DCE8",
                        borderBottom: "1px solid #D1DCE8",
                        borderLeft: "1px solid #D1DCE8",
                        borderTopLeftRadius: "8px",
                        borderBottomLeftRadius: "8px",
                      }}
                    >
                      PARTICULARS / PACKAGE DESCRIPTION
                    </th>
                    <th
                      style={{
                        padding: "11px 10px",
                        textAlign: "center",
                        width: "96px",
                        fontSize: "12px",
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                        backgroundColor: "#E4ECF5",
                        color: "#233B54",
                        borderTop: "1px solid #D1DCE8",
                        borderBottom: "1px solid #D1DCE8",
                      }}
                    >
                      QTY / PAX
                    </th>
                    <th
                      style={{
                        padding: "11px 12px",
                        textAlign: "right",
                        width: "112px",
                        fontSize: "12px",
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                        backgroundColor: "#E4ECF5",
                        color: "#233B54",
                        borderTop: "1px solid #D1DCE8",
                        borderBottom: "1px solid #D1DCE8",
                      }}
                    >
                      RATE (₹)
                    </th>
                    <th
                      style={{
                        padding: "11px 14px",
                        textAlign: "right",
                        width: "124px",
                        fontSize: "12px",
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                        backgroundColor: "#E4ECF5",
                        color: "#233B54",
                        borderTop: "1px solid #D1DCE8",
                        borderBottom: "1px solid #D1DCE8",
                        borderRight: "1px solid #D1DCE8",
                        borderTopRightRadius: "8px",
                        borderBottomRightRadius: "8px",
                      }}
                    >
                      AMOUNT (₹)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td
                      style={{
                        padding: "15px 14px",
                        fontWeight: 700,
                        color: "#0F172A",
                        borderBottom: "1px solid #E2E8F0",
                      }}
                    >
                      <div style={{ lineHeight: 1.4 }}>{data.tripName}</div>
                      {(data.vehicle || data.pickupLocation) ? (
                        <div
                          style={{
                            marginTop: "4px",
                            fontSize: "12px",
                            color: "#64748B",
                            fontWeight: 400,
                          }}
                        >
                          {[
                            data.vehicle ? `Bus: ${data.vehicle}` : "",
                            data.pickupLocation ? `Pickup / Route: ${data.pickupLocation}` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      ) : null}
                    </td>
                    <td
                      style={{
                        padding: "15px 10px",
                        textAlign: "center",
                        borderBottom: "1px solid #E2E8F0",
                      }}
                    >
                      {isEditing ? (
                        <FieldInput
                          type="number"
                          min={1}
                          value={data.persons}
                          onChange={(v) =>
                            updateField("persons", Math.max(1, Number(v) || 1))
                          }
                          borderColor={border}
                          style={{ textAlign: "center" }}
                        />
                      ) : (
                        <strong style={{ color: "#0F172A" }}>{data.persons}</strong>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "15px 12px",
                        textAlign: "right",
                        borderBottom: "1px solid #E2E8F0",
                      }}
                    >
                      {isEditing ? (
                        <FieldInput
                          type="number"
                          min={0}
                          value={data.rate}
                          onChange={(v) => updateField("rate", Math.max(0, Number(v) || 0))}
                          borderColor={border}
                          style={{ textAlign: "right" }}
                        />
                      ) : (
                        <strong style={{ color: "#0F172A" }}>₹{formatINR(data.rate)}</strong>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "15px 14px",
                        textAlign: "right",
                        fontWeight: 700,
                        color: "#0F172A",
                        borderBottom: "1px solid #E2E8F0",
                      }}
                    >
                      ₹{formatINR(totals.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Payment Remarks (Direct on Page) & Totals Summary Card */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.14fr 0.86fr",
                  gap: "24px",
                  marginTop: "24px",
                  alignItems: "start",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      paddingBottom: "7px",
                      marginBottom: "12px",
                      borderBottom: "1.5px solid #E2E8F0",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      color: primary,
                      letterSpacing: "0.04em",
                    }}
                  >
                    <CreditCard size={15} color={primary} style={{ flexShrink: 0 }} />
                    <span>PAYMENT MODE &amp; REMARKS</span>
                  </div>

                  <div style={{ fontSize: "13px", display: "grid", gap: "9px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "164px 1fr", gap: "8px", alignItems: "center" }}>
                      <strong style={{ color: "#0F172A", fontWeight: 700 }}>Mode:</strong>
                      {isEditing ? (
                        <select
                          value={data.paymentMode}
                          onChange={(e) => updateField("paymentMode", e.target.value)}
                          style={{
                            padding: "5px 8px",
                            fontSize: "12.5px",
                            fontWeight: 600,
                            border: `1px solid ${border}`,
                            borderRadius: "6px",
                            backgroundColor: "#FFFFFF",
                          }}
                        >
                          <option value="Cash">Cash</option>
                          <option value="Online">Online / UPI</option>
                          <option value="Cash + Online">Cash + Online</option>
                        </select>
                      ) : (
                        <span style={{ color: "#334155", fontWeight: 400 }}>{data.paymentMode}</span>
                      )}
                    </div>

                    {data.paymentMode === "Cash + Online" && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                          padding: "8px",
                          borderRadius: "6px",
                          backgroundColor: "#F8FAFC",
                          border: "1px dashed #CBD5E1",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#0F172A" }}>
                            Cash Paid (₹)
                          </div>
                          {isEditing ? (
                            <FieldInput
                              type="number"
                              min={0}
                              value={data.cashAmount}
                              onChange={(v) =>
                                updateField("cashAmount", Math.max(0, Number(v) || 0))
                              }
                              borderColor={border}
                            />
                          ) : (
                            <span style={{ color: "#334155", fontWeight: 400 }}>₹{formatINR(data.cashAmount)}</span>
                          )}
                        </div>
                        <div>
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#0F172A" }}>
                            Online Paid (₹)
                          </div>
                          {isEditing ? (
                            <FieldInput
                              type="number"
                              min={0}
                              value={data.onlineAmount}
                              onChange={(v) =>
                                updateField("onlineAmount", Math.max(0, Number(v) || 0))
                              }
                              borderColor={border}
                            />
                          ) : (
                            <span style={{ color: "#334155", fontWeight: 400 }}>₹{formatINR(data.onlineAmount)}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {isEditing ? (
                      <div>
                        <div style={{ fontSize: "12px", color: "#0F172A", marginBottom: "4px", fontWeight: 700 }}>
                          Notes / Remarks:
                        </div>
                        <textarea
                          rows={2}
                          value={data.notes}
                          onChange={(e) => updateField("notes", e.target.value)}
                          style={{
                            width: "100%",
                            padding: "6px",
                            fontSize: "12px",
                            border: `1px solid ${border}`,
                            borderRadius: "6px",
                            backgroundColor: "#FFFFFF",
                            boxSizing: "border-box",
                            resize: "vertical",
                          }}
                        />
                      </div>
                    ) : (
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "164px 1fr", gap: "8px", alignItems: "start" }}>
                          <strong style={{ color: "#0F172A", fontWeight: 700 }}>Notes / Remarks:</strong>
                          <span style={{ color: "#334155", fontWeight: 400 }}>
                            {remarksMeta.remarks || "—"}
                          </span>
                        </div>
                        {remarksMeta.groupMembers && (
                          <div style={{ display: "grid", gridTemplateColumns: "164px 1fr", gap: "8px", alignItems: "start" }}>
                            <strong style={{ color: "#0F172A", fontWeight: 700 }}>Group/Family Members:</strong>
                            <span style={{ color: "#334155", fontWeight: 400 }}>
                              {remarksMeta.groupMembers}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Marked Totals Summary Card */}
                <div
                  style={{
                    border: "1px solid #DCE5F0",
                    borderRadius: "10px",
                    overflow: "hidden",
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 16px",
                      fontSize: "13.5px",
                      borderBottom: "1px solid #E2E8F0",
                    }}
                  >
                    <span style={{ color: "#334155", fontWeight: 600 }}>Total Bill Amount</span>
                    <strong style={{ color: "#0F172A" }}>₹{formatINR(totals.totalAmount)}</strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 16px",
                      fontSize: "13.5px",
                      borderBottom: "1px solid #E2E8F0",
                    }}
                  >
                    <span style={{ color: accentGreen, fontWeight: 700 }}>
                      Amount Paid
                    </span>
                    {isEditing && data.paymentMode !== "Cash + Online" ? (
                      <FieldInput
                        type="number"
                        min={0}
                        value={data.advancePaid}
                        onChange={(v) =>
                          updateField("advancePaid", Math.max(0, Number(v) || 0))
                        }
                        borderColor={border}
                        style={{ width: "115px", textAlign: "right" }}
                      />
                    ) : (
                      <strong style={{ color: accentGreen }}>
                        ₹{formatINR(totals.advancePaid)}
                      </strong>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "14px 16px",
                      fontSize: "15.5px",
                      fontWeight: 800,
                      backgroundColor: "#E4ECF5",
                      color: "#233B54",
                      borderTop: "1px solid #D1DCE8",
                    }}
                  >
                    <span>Balance Due</span>
                    <span>₹{formatINR(totals.balanceDue)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Section: Temple Skyline, Terms, Signatory & Footer Pill */}
            <div style={{ position: "relative", zIndex: 1, marginTop: "18px" }}>
              {brand.assets.skylineUrl && (
                <div
                  style={{
                    width: "100%",
                    marginBottom: "-1px",
                    lineHeight: 0,
                    pointerEvents: "none",
                  }}
                >
                  <img
                    src={brand.assets.skylineUrl}
                    alt=""
                    style={{
                      display: "block",
                      width: "100%",
                      height: "auto",
                      maxHeight: "104px",
                      objectFit: "contain",
                      objectPosition: "bottom center",
                      margin: "0 auto",
                    }}
                  />
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto 190px",
                  alignItems: "center",
                  gap: "18px",
                  paddingTop: "18px",
                  borderTop: "1px solid #E2E8F0",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: primary,
                      letterSpacing: "0.04em",
                      marginBottom: "8px",
                    }}
                  >
                    <FileText size={14} color={primary} style={{ flexShrink: 0 }} />
                    <span>TERMS &amp; CONDITIONS</span>
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: "16px",
                      fontSize: "11.5px",
                      color: "#334155",
                      lineHeight: 1.65,
                    }}
                  >
                    {brand.termsAndConditions.map((term, i) => (
                      <li key={i}>{term}</li>
                    ))}
                  </ul>
                </div>

                <div
                  style={{
                    width: "1px",
                    height: "76px",
                    backgroundColor: "#CBD5E1",
                  }}
                />

                <div style={{ textAlign: "center" }}>
                  {/* Crisp Authorized Signature Flourish */}
                  <svg
                    viewBox="0 0 120 34"
                    width="104"
                    height="30"
                    aria-hidden="true"
                    style={{ display: "block", margin: "0 auto 4px" }}
                  >
                    <path
                      d="M12 24 C20 10, 28 24, 34 15 C38 8, 30 28, 22 28 C34 22, 46 14, 58 20 C66 24, 72 17, 82 20 C90 22, 98 18, 108 19"
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div
                    style={{
                      borderTop: "1px solid #94A3B8",
                      paddingTop: "5px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#0F172A",
                    }}
                  >
                    {brand.authorizedSignatoryLabel}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                    {brand.companyName}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: "18px",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  backgroundColor: "#EEF3FA",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  fontSize: "11.5px",
                  color: "#334155",
                }}
              >
                <span>{brand.footerNote}</span>
                {displayWebsite && (
                  <>
                    <span style={{ color: "#94A3B8" }}>|</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#0F172A", fontWeight: 500 }}>
                      <Globe size={13} color={primary} style={{ flexShrink: 0 }} />
                      <span>{displayWebsite}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Unlock Modal */}
      {isUnlockModalOpen && (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "360px",
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", color: dark }}>
                Unlock E-Bill Editing
              </h3>
              <button
                type="button"
                onClick={() => setIsUnlockModalOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748B",
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleVerifyUnlock}>
              <input
                type="password"
                autoFocus
                placeholder="Enter admin password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                  marginBottom: "10px",
                }}
              />
              {unlockError && (
                <div
                  style={{
                    color: "#DC2626",
                    fontSize: "12px",
                    marginBottom: "10px",
                  }}
                >
                  {unlockError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingUnlock}
                style={{
                  width: "100%",
                  display: "inline-flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "6px",
                  padding: "9px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: primary,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <Send size={14} />
                {verifyingUnlock ? "Verifying..." : "Unlock E-Bill"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
