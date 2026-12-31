import { useEffect, useState } from "react";
import { loadCrmBookings } from "../../data/crmStore";
import { RADHA_BRAND } from "../../data/radhaTravelData";
import {
  EBillPrintPage,
  type EBillCustomData,
  type EBillRecord,
} from "../e-bill-module";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

const CUSTOM_INVOICES_KEY = "radha_crm_invoice_custom_v1";
const STANDALONE_INVOICES_KEY = "radha_crm_standalone_invoices_v1";

interface PublicBillPageProps {
  billId: string;
}

/**
 * Standalone public printable E-Bill view (`/bill/<id>` or `#bill/<id>`).
 * Resolves invoices from Render #1 backend first (by shareToken), then falls back
 * to local CRM bookings/standalone invoices for instant local preview.
 */
export function PublicBillPage({ billId }: PublicBillPageProps) {
  const [record, setRecord] = useState<EBillRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      // 1. Try Render #1 MongoDB public invoice shareToken endpoint
      try {
        const res = await fetch(
          `${API_BASE}/api/invoices/public/${encodeURIComponent(billId)}`
        );
        if (res.ok) {
          const data = await res.json();
          const inv = data?.invoice;
          if (inv && !cancelled) {
            const firstItem = Array.isArray(inv.lineItems) ? inv.lineItems[0] : null;
            const pax = Math.max(1, Number(firstItem?.quantity || 1));
            const totalRupees = Number(inv.grandTotalPaise || 0) / 100;
            const paidRupees = Number(inv.paidPaise || 0) / 100;
            const rateRupees = Number((totalRupees / pax).toFixed(2));
            setRecord({
              id: inv.id,
              bookingId: inv.invoiceNumber,
              customerName: inv.customerName,
              phone: inv.customerPhone,
              pickupLocation: "",
              tripName: inv.route || firstItem?.description || "Travel Booking",
              tripDate: inv.travelDate || "Flexible",
              persons: pax,
              defaultRate: rateRupees,
              status: "Confirmed",
              paymentStatus:
                inv.status === "PAID"
                  ? "PAID"
                  : paidRupees > 0
                    ? "ADVANCE"
                    : "PENDING",
              paidAmount: paidRupees,
              paymentNote: inv.notes || "",
              generatedInvoiceNo: inv.invoiceNumber,
              createdAt: inv.createdAt,
            });
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to local CRM records below
      }

      // 2. Fallback: look up in local CRM bookings or standalone invoices
      if (cancelled) return;
      try {
        const customMap = JSON.parse(
          window.localStorage.getItem(CUSTOM_INVOICES_KEY) || "{}"
        ) as Record<string, EBillCustomData>;
        const standalone = JSON.parse(
          window.localStorage.getItem(STANDALONE_INVOICES_KEY) || "[]"
        ) as EBillRecord[];

        const foundStandalone = standalone.find(
          (r) => String(r.bookingId || r.id) === billId
        );
        if (foundStandalone) {
          setRecord({
            ...foundStandalone,
            invoiceCustomData: customMap[billId] || foundStandalone.invoiceCustomData,
          });
          setLoading(false);
          return;
        }

        const booking = loadCrmBookings().find(
          (b) => b.bookingCode === billId || b.id === billId
        );
        if (booking) {
          const pax = Math.max(1, Number(booking.passengers || 1));
          setRecord({
            id: booking.id,
            bookingId: booking.bookingCode,
            customerName: booking.customerName,
            phone: booking.customerPhone,
            customerEmail: booking.customerEmail || "",
            pickupLocation: booking.pickupPoint || booking.fromCity || "",
            tripName: booking.routeLabel,
            vehicle: booking.vehicle,
            tripDate: booking.journeyDate,
            persons: pax,
            defaultRate: Number(((booking.totalFare || 0) / pax).toFixed(2)),
            status: "Confirmed",
            paymentStatus:
              booking.advancePaid >= booking.totalFare && booking.totalFare > 0
                ? "PAID"
                : booking.advancePaid > 0
                  ? "ADVANCE"
                  : "PENDING",
            paidAmount: booking.advancePaid || 0,
            paymentNote: booking.notes || "",
            createdAt: booking.updatedAt || booking.journeyDate,
            invoiceCustomData: customMap[booking.bookingCode],
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [billId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm text-slate-600">
        Loading Radha Travels E-Bill...
      </div>
    );
  }

  return (
    <EBillPrintPage
      record={record}
      brand={{
        companyName: "Radha Travels",
        tagline: RADHA_BRAND.tagline,
        phone: RADHA_BRAND.phoneDisplay,
        email: RADHA_BRAND.email,
        address: RADHA_BRAND.address,
        website: RADHA_BRAND.website,
      }}
    />
  );
}
