import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { captureWebsiteEnquiry } from "../../data/crmStore";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import {
  TwoStepBookingForm,
  type TwoStepBookingPayload,
} from "../crm/TwoStepBookingForm";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";

interface BookTripPageProps {
  onBack: () => void;
}

/**
 * Shareable standalone direct booking form page (/book & #book) for QR codes and social links.
 */
export function BookTripPage({ onBack }: BookTripPageProps) {
  const [receipt, setReceipt] = useState<{
    bookingCode: string;
    payload: TwoStepBookingPayload;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const prevTitle = document.title;
    document.title = "Book Your Trip | Radha Travel Pune";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const handleBook = (payload: TwoStepBookingPayload) => {
    const tripType: "oneway" | "return" = payload.returnDate
      ? "return"
      : "oneway";

    const bookingCode = captureWebsiteEnquiry({
      fromCity: payload.fromCity,
      toCity: payload.toCity,
      tripType,
      journeyDate: payload.journeyDate,
      returnDate: payload.returnDate || undefined,
      matchedTitle: payload.packageTitle,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail || undefined,
      vehicle: payload.vehicle,
      passengers: payload.passengers,
      pickupPoint: payload.pickupPoint,
      familyMembers: payload.familyMembers,
      totalFare: payload.totalFare,
    });

    const routeSummary =
      payload.packageTitle ||
      (payload.toCity
        ? `${payload.fromCity} → ${payload.toCity}`
        : `${payload.fromCity} Custom Trip`);

    const waText = [
      `Hello Radha Travel, I have submitted a booking (${bookingCode}):`,
      `Name: ${payload.customerName}`,
      payload.familyMembers.length > 0
        ? `Family/Group: +${payload.familyMembers.length} (${payload.familyMembers.join(", ")})`
        : null,
      `Phone: ${payload.customerPhone}`,
      payload.customerEmail ? `Email: ${payload.customerEmail}` : null,
      `Persons: ${
        payload.familyMembers.length > 0
          ? `1 + ${payload.familyMembers.length} (${payload.passengers} pax)`
          : `${payload.passengers} pax`
      }`,
      `Trip: ${routeSummary}`,
      `Pickup: ${payload.pickupPoint}`,
      payload.journeyDate ? `Departure: ${payload.journeyDate}` : null,
      payload.returnDate ? `Return: ${payload.returnDate}` : null,
      `Vehicle: ${payload.vehicle}`,
      payload.totalFare > 0
        ? `Total Amount: ₹${payload.totalFare.toLocaleString("en-IN")}${
            payload.perPersonFare > 0
              ? ` (₹${payload.perPersonFare.toLocaleString("en-IN")}/person)`
              : ""
          }`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    setReceipt({
      bookingCode,
      payload,
      whatsappUrl: buildWhatsAppUrl(waText),
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f7fb] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md flex flex-col gap-4">
        {/* Centered Brand Header */}
        <div className="relative flex items-center justify-center py-1">
          <img
            src={RADHA_BRAND.logoUrl}
            alt={RADHA_BRAND.name}
            className="h-12 w-auto object-contain"
          />
          <button
            type="button"
            onClick={onBack}
            className="absolute right-0 h-9 px-3 rounded-full border border-slate-200 bg-white hover:border-[#06214c] text-xs font-semibold text-[#06214c] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Website</span>
          </button>
        </div>

        {/* Main 2-Step Card */}
        <div className="rounded-[24px] bg-white border border-slate-100 p-5 sm:p-6 shadow-[0_10px_30px_rgba(6,33,76,0.06)] flex flex-col gap-4">
          {!receipt ? (
            <>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
                  Quick Direct Booking
                </p>
                <h1 className="mt-0.5 font-display text-xl font-bold text-[#06214c]">
                  Book Your Yatra or Group Trip
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Takes less than 30 seconds · Instant confirmation from our
                  Hadapsar desk.
                </p>
              </div>

              <TwoStepBookingForm
                mode="public"
                submitLabel="Submit Booking"
                onSubmitBooking={handleBook}
              />
            </>
          ) : (
            <div className="flex flex-col items-center text-center gap-3 py-2">
              <span className="h-14 w-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                  Booking Received · {receipt.bookingCode}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#06214c]">
                  Thank You, {receipt.payload.customerName}!
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your booking request ({receipt.payload.passengers} pax ·{" "}
                  {receipt.payload.vehicle}) is logged. Our team will contact
                  you on {receipt.payload.customerPhone}.
                </p>
              </div>

              <div className="w-full rounded-2xl bg-[#f4f7fb] p-3.5 text-left text-xs flex flex-col gap-1.5">
                <p className="font-bold text-[#06214c]">
                  {receipt.payload.packageTitle ||
                    (receipt.payload.toCity
                      ? `${receipt.payload.fromCity} → ${receipt.payload.toCity}`
                      : `${receipt.payload.fromCity} · Custom Trip`)}
                </p>
                <p className="text-slate-600">
                  Pickup: {receipt.payload.pickupPoint}
                  {receipt.payload.journeyDate
                    ? ` · ${receipt.payload.journeyDate}`
                    : " · Date Flexible"}
                  {receipt.payload.returnDate
                    ? ` → ${receipt.payload.returnDate}`
                    : ""}
                </p>
                {receipt.payload.familyMembers.length > 0 && (
                  <p className="text-slate-600">
                    Group: 1 + {receipt.payload.familyMembers.length} (
                    {receipt.payload.passengers} pax ·{" "}
                    {receipt.payload.familyMembers.join(", ")})
                  </p>
                )}
                {receipt.payload.totalFare > 0 && (
                  <div className="mt-1 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-semibold">
                      {receipt.payload.perPersonFare > 0
                        ? `₹${receipt.payload.perPersonFare.toLocaleString("en-IN")} × ${receipt.payload.passengers} pax`
                        : "Total Amount"}
                    </span>
                    <span className="text-sm font-bold text-[#06214c]">
                      Total ₹{receipt.payload.totalFare.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
                <a
                  href={receipt.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:flex-1 h-11 shrink-0 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0" />
                  Send on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="w-full sm:w-auto h-11 shrink-0 px-5 rounded-full border border-slate-200 bg-white hover:border-[#06214c] text-[#06214c] text-xs font-bold cursor-pointer transition-colors"
                >
                  Book Another
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
