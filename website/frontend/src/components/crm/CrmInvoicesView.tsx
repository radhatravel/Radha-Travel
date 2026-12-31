import { useMemo, useState } from "react";
import { Plus, Receipt, X } from "lucide-react";
import type { CrmBooking } from "../../data/crmStore";
import { RADHA_BRAND } from "../../data/radhaTravelData";
import {
  EBillList,
  type EBillAdapter,
  type EBillCustomData,
  type EBillRecord,
} from "../e-bill-module";
import {
  TwoStepBookingForm,
  type TwoStepBookingPayload,
} from "./TwoStepBookingForm";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");
const ADMIN_KEY = (import.meta.env.VITE_CRM_ADMIN_KEY || "").trim();

const CUSTOM_INVOICES_KEY = "radha_crm_invoice_custom_v1";
const STANDALONE_INVOICES_KEY = "radha_crm_standalone_invoices_v1";

type SavedCustomMap = Record<string, EBillCustomData>;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (ADMIN_KEY) headers["x-admin-key"] = ADMIN_KEY;
  return headers;
}

function mapBookingStatusToPayment(booking: CrmBooking): "PENDING" | "ADVANCE" | "PAID" {
  if (booking.totalFare > 0 && booking.advancePaid >= booking.totalFare) {
    return "PAID";
  }
  if (booking.advancePaid > 0) {
    return "ADVANCE";
  }
  return "PENDING";
}

interface CrmInvoicesViewProps {
  bookings: CrmBooking[];
  onCreateDirectBooking?: (payload: TwoStepBookingPayload) => CrmBooking;
  onAudit?: (action: string, target: string, details: string) => void;
}

export function CrmInvoicesView({
  bookings,
  onCreateDirectBooking,
  onAudit,
}: CrmInvoicesViewProps) {
  const [customMap, setCustomMap] = useState<SavedCustomMap>(() =>
    readJson<SavedCustomMap>(CUSTOM_INVOICES_KEY, {})
  );
  const [standaloneRecords, setStandaloneRecords] = useState<EBillRecord[]>(() =>
    readJson<EBillRecord[]>(STANDALONE_INVOICES_KEY, [])
  );
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);

  const records = useMemo<EBillRecord[]>(() => {
    const mappedBookings: EBillRecord[] = bookings.map((b) => {
      const pax = Math.max(1, Number(b.passengers || 1));
      const perPersonRate = Number(((b.totalFare || 0) / pax).toFixed(2));
      const recordId = b.bookingCode || b.id;
      const saved = customMap[recordId];
      return {
        id: b.id,
        bookingId: recordId,
        customerName: b.customerName,
        phone: b.customerPhone,
        customerEmail: b.customerEmail || "",
        pickupLocation: b.pickupPoint || b.fromCity || "",
        tripName: b.routeLabel,
        vehicle: b.vehicle,
        tripDate: b.journeyDate,
        persons: pax,
        defaultRate: perPersonRate,
        status: b.status === "Confirmed" ? "Confirmed" : b.status,
        paymentStatus: mapBookingStatusToPayment(b),
        paidAmount: b.advancePaid || 0,
        paymentNote: b.notes || "",
        createdAt: b.updatedAt || b.journeyDate || new Date().toISOString(),
        invoiceCustomData: saved,
      };
    });

    const mappedStandalone: EBillRecord[] = standaloneRecords.map((rec) => {
      const recordId = String(rec.bookingId || rec.id || "");
      return {
        ...rec,
        invoiceCustomData: customMap[recordId] || rec.invoiceCustomData,
      };
    });

    return [...mappedStandalone, ...mappedBookings];
  }, [bookings, standaloneRecords, customMap]);

  const adapter = useMemo<EBillAdapter>(
    () => ({
      saveAndLock: async ({ id, invoiceCustomData }) => {
        const nextMap: SavedCustomMap = {
          ...customMap,
          [id]: {
            ...invoiceCustomData,
            savedAt: new Date().toISOString(),
          },
        };
        setCustomMap(nextMap);
        writeJson(CUSTOM_INVOICES_KEY, nextMap);

        // Best-effort sync to Render #1 MongoDB zero-storage invoice collection
        try {
          const personsCount = Math.max(1, Number(invoiceCustomData.persons || 1));
          const unitPrice = Math.max(0, Number(invoiceCustomData.rate || 0));
          const paid = Math.max(0, Number(invoiceCustomData.advancePaid || 0));
          await fetch(`${API_BASE}/api/invoices`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
              customerName: invoiceCustomData.customerName || "Customer",
              customerPhone: invoiceCustomData.phone || "9011058046",
              route: invoiceCustomData.tripName || "Travel Service",
              travelDate: invoiceCustomData.tripDate || "",
              isGst: false,
              paidRupees: paid,
              notes: invoiceCustomData.notes || "",
              lineItems: [
                {
                  description: invoiceCustomData.tripName || "Travel Booking",
                  quantity: personsCount,
                  unitPriceRupees: unitPrice,
                  gstRatePercent: 0,
                },
              ],
            }),
          });
        } catch {
          // Local save already succeeded; backend sync is non-blocking
        }

        onAudit?.(
          "Saved E-Bill",
          invoiceCustomData.invoiceNo || id,
          `Locked invoice for ${invoiceCustomData.customerName || "customer"}.`
        );
        return { success: true, message: "E-Bill saved & locked." };
      },

      sendWhatsApp: async ({ id, phone: targetPhone }) => {
        const rec = records.find(
          (r) => String(r.bookingId || r._id || r.id) === id
        );
        const destPhone = targetPhone || rec?.phone || "";
        if (!destPhone) {
          return { success: false, message: "Customer phone number missing." };
        }

        const custom = customMap[id] || rec?.invoiceCustomData;
        const invNo = custom?.invoiceNo || rec?.generatedInvoiceNo || id;
        const pax = Math.max(1, Number(custom?.persons ?? rec?.persons ?? 1));
        const unit = Number(custom?.rate ?? rec?.defaultRate ?? 0);
        const total = Math.round(pax * unit);
        const paid = Number(custom?.advancePaid ?? rec?.paidAmount ?? 0);
        const balance = Math.max(0, total - paid);
        const printUrl = `${window.location.origin}/#bill/${encodeURIComponent(id)}`;

        const message = [
          `Hi ${custom?.customerName || rec?.customerName || "Valued Customer"}!`,
          `Your E-Bill *${invNo}* from *${RADHA_BRAND.name}* is ready.`,
          `Trip: ${custom?.tripName || rec?.tripName || "Tour Service"}`,
          `Total: ₹${total.toLocaleString("en-IN")} | Paid: ₹${paid.toLocaleString("en-IN")} | Balance: ₹${balance.toLocaleString("en-IN")}`,
          `View / Print / Save PDF:\n${printUrl}`,
          `Thank you for travelling with Radha Travels! 🙏`,
        ].join("\n\n");

        try {
          const res = await fetch(`${API_BASE}/api/whatsapp/send-test`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ to: destPhone, message }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            return {
              success: false,
              whatsappSent: false,
              message: data.result?.error || data.error || "WhatsApp agent unreachable.",
            };
          }
          onAudit?.("Sent E-Bill on WA", invNo, `Queued printable link to ${destPhone}.`);
          return {
            success: true,
            whatsappSent: true,
            message: "Printable E-Bill link queued on WhatsApp!",
          };
        } catch {
          return {
            success: false,
            whatsappSent: false,
            message: "Backend unreachable. Start website/backend to send on WhatsApp.",
          };
        }
      },
    }),
    [customMap, records, onAudit]
  );

  const handleCreateDirectInvoice = async (payload: TwoStepBookingPayload) => {
    const routeLabel =
      payload.packageTitle ||
      (payload.toCity
        ? `${payload.fromCity} → ${payload.toCity}`
        : `${payload.fromCity} · Custom Trip`);

    let syncedCode = `BILL-${Date.now().toString(36).toUpperCase()}`;

    if (onCreateDirectBooking) {
      const createdBooking = onCreateDirectBooking(payload);
      syncedCode = createdBooking.bookingCode;
    } else {
      const total = Math.max(0, Number(payload.totalFare) || 0);
      const paid = Math.max(0, Number(payload.advancePaid) || 0);
      const newRec: EBillRecord = {
        id: syncedCode,
        bookingId: syncedCode,
        customerName: payload.customerName,
        phone: payload.customerPhone || "Pending",
        customerEmail: payload.customerEmail || "",
        pickupLocation: payload.pickupPoint || payload.fromCity,
        tripName: routeLabel,
        vehicle: payload.vehicle,
        tripDate: payload.journeyDate || "Flexible",
        persons: payload.passengers,
        defaultRate: Number((total / Math.max(1, payload.passengers)).toFixed(2)),
        status: "Confirmed",
        paymentStatus:
          paid >= total && total > 0 ? "PAID" : paid > 0 ? "ADVANCE" : "PENDING",
        paidAmount: paid,
        paymentNote:
          payload.familyMembers.length > 0
            ? `Group/Family Members: ${payload.familyMembers.join(", ")} · Direct Invoice`
            : "Direct Invoice",
        createdAt: new Date().toISOString(),
      };
      const next = [newRec, ...standaloneRecords];
      setStandaloneRecords(next);
      writeJson(STANDALONE_INVOICES_KEY, next);
      onAudit?.(
        "Created Direct Invoice",
        syncedCode,
        `Created direct E-Bill for ${newRec.customerName}.`
      );
    }

    // Best-effort sync to MongoDB zero-storage invoice collection
    try {
      const pax = Math.max(1, payload.passengers);
      const unitPrice = Number((payload.totalFare / pax).toFixed(2));
      await fetch(`${API_BASE}/api/invoices`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          customerName: payload.customerName,
          customerPhone: payload.customerPhone || "9011058046",
          customerEmail: payload.customerEmail || null,
          route: routeLabel,
          travelDate: payload.journeyDate || "",
          isGst: false,
          paidRupees: payload.advancePaid,
          notes:
            payload.familyMembers.length > 0
              ? `Direct Invoice · Group/Family Members: ${payload.familyMembers.join(", ")}`
              : "Direct Invoice",
          lineItems: [
            {
              description: routeLabel,
              quantity: pax,
              unitPriceRupees: unitPrice,
              gstRatePercent: 0,
            },
          ],
        }),
      });
    } catch {
      // Non-blocking backend sync
    }

    setNewModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#06214c] text-[#f5b700]">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#06214c]">
              Zero-Storage Printable E-Bills
            </h2>
            <p className="text-xs text-slate-500">
              No PDFs stored on server — users print, save PDF, or share link on WhatsApp directly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={confirmedOnly}
              onChange={(e) => setConfirmedOnly(e.target.checked)}
              className="accent-[#06214c]"
            />
            Confirmed Only
          </label>
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#06214c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0b326e] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#f5b700]" /> Direct Invoice
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <EBillList
          records={records}
          confirmedOnly={confirmedOnly}
          adapter={adapter}
          brand={{
            companyName: "Radha Travels",
            tagline: RADHA_BRAND.tagline,
            phone: RADHA_BRAND.phoneDisplay,
            email: RADHA_BRAND.email,
            address: RADHA_BRAND.address,
            website: RADHA_BRAND.website,
          }}
        />
      </div>

      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06214c]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] border border-slate-100 bg-white p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2.5 py-0.5 text-[10px] font-bold text-[#8c5d00]">
                  Direct Invoice · Auto-Syncs Booking
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-[#06214c]">
                  Create Direct Invoice
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                aria-label="Close direct invoice form"
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <TwoStepBookingForm
              mode="crm"
              submitLabel="Create Direct Invoice"
              onSubmitBooking={(payload) => void handleCreateDirectInvoice(payload)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
