import { type FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowRight,
  Bus,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  User,
  Users,
  X,
} from "lucide-react";
import { CRM_VEHICLE_OPTIONS } from "../../data/crmStore";
import { StyledSelect } from "../crm/StyledSelect";
import { buildWhatsAppUrl } from "../../data/radhaTravelData";
import {
  type TourPackage,
  findMatchingPackage,
  getFromCitySuggestions,
  getToCitySuggestions,
} from "../../data/packagesData";
import { SPRING_TACTILE } from "../motion/skeletonMotion";

type TripType = "oneway" | "return";
type ActiveDropdown = "from" | "to" | null;

export interface TargetedRoute {
  fromCity: string;
  toCity: string;
  matchedPackage?: TourPackage;
}

interface HeroTripFormProps {
  onRouteTargeted?: (route: TargetedRoute) => void;
  showTripTypeOnMobile?: boolean;
}

interface BookingReceipt {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fromCity: string;
  toCity: string;
  tripType: TripType;
  journeyDate: string;
  returnDate?: string;
  vehicle: string;
  passengers: number;
  pickupPoint: string;
  matchedPackage?: TourPackage;
  whatsappUrl: string;
}

const TODAY_ISO = new Date().toISOString().split("T")[0];

function formatShortDate(iso: string): string {
  if (!iso) return "Date";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3) return iso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

/**
 * Stepped Oneway / Return direct booking bar inside the Hero section.
 * Captures route, travel dates, and traveler contact details straight into the CRM.
 */
export function HeroTripForm({
  onRouteTargeted,
  showTripTypeOnMobile = false,
}: HeroTripFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const journeyDateInputRef = useRef<HTMLInputElement>(null);
  const returnDateInputRef = useRef<HTMLInputElement>(null);

  const [tripType, setTripType] = useState<TripType>("oneway");
  const [fromCity, setFromCity] = useState("");
  const [toCity, setToCity] = useState("");
  const [journeyDate, setJourneyDate] = useState(TODAY_ISO);
  const [returnDate, setReturnDate] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [passengers, setPassengers] = useState(13);
  const [vehicle, setVehicle] = useState<string>("Pending Vehicle Selection");
  const [pickupPoint, setPickupPoint] = useState("");
  const [swapCount, setSwapCount] = useState(0);
  const [activeDropdown, setActiveDropdown] = useState<ActiveDropdown>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingReceipt, setBookingReceipt] = useState<BookingReceipt | null>(
    null
  );
  const [errors, setErrors] = useState<{
    from?: string;
    to?: string;
    name?: string;
    phone?: string;
    email?: string;
  }>({});

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveDropdown(null);
        setDetailsModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const fromSuggestions = getFromCitySuggestions(fromCity);
  const packageSuggestions = getToCitySuggestions(fromCity, toCity);

  const handleSwap = () => {
    setFromCity(toCity);
    setToCity(fromCity);
    setErrors({});
    setActiveDropdown(null);
    setSwapCount((prev) => prev + 1);
  };

  const handleSelectPackageDestination = (
    city: string,
    pkg?: TourPackage
  ) => {
    setToCity(city);
    if (pkg && !fromCity.trim()) {
      setFromCity(pkg.fromCity);
      setErrors({});
    } else {
      setErrors((prev) => ({ ...prev, to: undefined }));
    }
    setActiveDropdown(null);
  };

  const openDatePicker = (el: HTMLInputElement | null) => {
    if (!el) return;
    el.focus();
    const withPicker = el as HTMLInputElement & { showPicker?: () => void };
    try {
      withPicker.showPicker?.();
    } catch {
      // Browsers without showPicker fallback to focus + native click target
    }
  };

  const validateContactFields = () => {
    const nextContactErrors: {
      name?: string;
      phone?: string;
      email?: string;
    } = {};
    if (!customerName.trim()) {
      nextContactErrors.name = "Enter your full name";
    }
    const phoneDigits = customerPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      nextContactErrors.phone = "Enter valid 10-digit number";
    }
    if (customerEmail.trim() && !/^\S+@\S+\.\S+$/.test(customerEmail.trim())) {
      nextContactErrors.email = "Enter valid email address";
    }
    return nextContactErrors;
  };

  const handleModalSaveOrBook = () => {
    const contactErr = validateContactFields();
    if (contactErr.name || contactErr.phone || contactErr.email) {
      setErrors((prev) => ({ ...prev, ...contactErr }));
      return;
    }
    setErrors((prev) => ({
      ...prev,
      name: undefined,
      phone: undefined,
      email: undefined,
    }));
    if (!fromCity.trim() || !toCity.trim()) {
      setDetailsModalOpen(false);
      return;
    }
    void submitDirectBooking();
  };

  const submitDirectBooking = async () => {
    const nextErrors: {
      from?: string;
      to?: string;
      name?: string;
      phone?: string;
      email?: string;
    } = { ...validateContactFields() };

    if (!fromCity.trim()) {
      nextErrors.from = "Please Select From City";
    }
    if (!toCity.trim()) {
      nextErrors.to = "Please Select Destination";
    }

    if (nextErrors.from || nextErrors.to) {
      setErrors(nextErrors);
      setDetailsModalOpen(false);
      return;
    }

    if (nextErrors.name || nextErrors.phone || nextErrors.email) {
      setErrors(nextErrors);
      setDetailsModalOpen(true);
      return;
    }

    setErrors({});
    setDetailsModalOpen(false);
    setIsSubmitting(true);
    const matchedPackage = findMatchingPackage(fromCity, toCity);
    const resolvedVehicle =
      vehicle !== "Pending Vehicle Selection"
        ? vehicle
        : matchedPackage?.vehicle || "Pending Vehicle Selection";
    const resolvedPickup = pickupPoint.trim() || fromCity.trim();
    const resolvedPax = passengers > 0 ? passengers : 13;

    let bookingCode = `RT-2026-${Date.now().toString().slice(-4)}`;
    try {
      const m = await import("../../data/crmStore");
      bookingCode = m.captureWebsiteEnquiry({
        fromCity: fromCity.trim(),
        toCity: toCity.trim(),
        tripType,
        journeyDate,
        returnDate: tripType === "return" ? returnDate : undefined,
        matchedTitle: matchedPackage?.title,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        vehicle: resolvedVehicle,
        passengers: resolvedPax,
        pickupPoint: resolvedPickup,
      });
    } finally {
      setIsSubmitting(false);
    }

    const summary = [
      `Hello Radha Travel, direct booking submitted (${bookingCode}):`,
      `Name: ${customerName.trim()}`,
      `Phone: ${customerPhone.trim()}`,
      customerEmail.trim() ? `Email: ${customerEmail.trim()}` : null,
      `Trip Type: ${tripType === "oneway" ? "Oneway" : "Return"}`,
      `Route: ${fromCity.trim()} to ${toCity.trim()}`,
      `Pickup: ${resolvedPickup}`,
      `Journey Date: ${journeyDate}`,
      tripType === "return" && returnDate
        ? `Return Date: ${returnDate}`
        : null,
      `Passengers: ${resolvedPax} pax · Vehicle: ${resolvedVehicle}`,
    ]
      .filter(Boolean)
      .join("\n");

    setBookingReceipt({
      bookingCode,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      fromCity: fromCity.trim(),
      toCity: toCity.trim(),
      tripType,
      journeyDate,
      returnDate: tripType === "return" ? returnDate : undefined,
      vehicle: resolvedVehicle,
      passengers: resolvedPax,
      pickupPoint: resolvedPickup,
      matchedPackage,
      whatsappUrl: buildWhatsAppUrl(summary),
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActiveDropdown(null);
    void submitDirectBooking();
  };

  if (bookingReceipt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-[960px] rounded-[16px] sm:rounded-[20px] border border-[#f5b700]/70 bg-[#faf7f2] p-3 sm:p-4 shadow-[0_14px_32px_rgba(6,33,76,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 truncate">
              Booked · {bookingReceipt.bookingCode} ·{" "}
              {bookingReceipt.tripType === "return" ? "Return" : "Oneway"}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#06214c] truncate">
              {bookingReceipt.customerName} ({bookingReceipt.customerPhone}) ·{" "}
              {bookingReceipt.fromCity} → {bookingReceipt.toCity} (
              {formatShortDate(bookingReceipt.journeyDate)}
              {bookingReceipt.returnDate
                ? `–${formatShortDate(bookingReceipt.returnDate)}`
                : ""}
              ) · {bookingReceipt.passengers} pax · {bookingReceipt.vehicle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={bookingReceipt.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>

          {bookingReceipt.matchedPackage && (
            <button
              type="button"
              onClick={() => {
                onRouteTargeted?.({
                  fromCity: bookingReceipt.fromCity,
                  toCity: bookingReceipt.toCity,
                  matchedPackage: bookingReceipt.matchedPackage,
                });
                document
                  .getElementById("second-section")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="h-9 px-3.5 rounded-xl bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              View Package
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setBookingReceipt(null);
              setFromCity("");
              setToCity("");
              setCustomerName("");
              setCustomerPhone("");
              setCustomerEmail("");
              setPassengers(13);
              setVehicle("Pending Vehicle Selection");
              setPickupPoint("");
            }}
            className="h-9 px-3 rounded-xl border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#06214c] text-xs font-semibold cursor-pointer transition-colors"
          >
            New
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Direct trip booking form"
      className="relative w-full max-w-[960px] flex flex-col items-start"
    >
      {/* Upper Stepped Tab: Oneway / Return */}
      <div
        className={`${
          showTripTypeOnMobile ? "inline-flex" : "hidden sm:inline-flex"
        } bg-[#faf7f2] rounded-t-[16px] sm:rounded-t-[18px] p-2 sm:p-2.5 pb-1.5 items-center gap-1.5 shadow-[0_-4px_16px_rgba(22,27,34,0.08)]`}
      >
        {(
          [
            { id: "oneway", label: "Oneway", icon: ArrowRight },
            { id: "return", label: "Return", icon: ArrowLeftRight },
          ] as const
        ).map((tab) => {
          const isActive = tripType === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTripType(tab.id)}
              className={`relative rounded-lg sm:rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer transition-colors ${
                isActive
                  ? "text-white"
                  : "text-[#3a4250] bg-[#ede6da]/75 hover:bg-[#e3d9c8]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="hero-trip-type-pill"
                  transition={SPRING_TACTILE}
                  className="absolute inset-0 rounded-lg sm:rounded-xl bg-[var(--brand-teal)] shadow-xs"
                />
              )}
              <Icon className="relative z-10 h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Lower Stepped Main Bar */}
      <div
        className={`w-full bg-[#faf7f2] rounded-[16px] ${
          showTripTypeOnMobile ? "rounded-tl-none" : "sm:rounded-tl-none"
        } sm:rounded-b-[20px] sm:rounded-tr-[20px] p-2.5 sm:p-4 border border-[#dfd6c7]/70 sm:border-0 shadow-[0_14px_32px_rgba(22,27,34,0.1)] sm:shadow-[0_22px_48px_rgba(15,23,42,0.22)]`}
      >
        <div className="flex flex-col lg:flex-row items-stretch lg:items-start gap-2 sm:gap-3">
          {/* From City ↔ To City Grouped Box */}
          <div className="relative flex-1 min-w-0">
            <div className="relative rounded-[12px] sm:rounded-[14px] border border-[#dfd6c7] bg-white px-2.5 py-2 sm:px-3 sm:py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center sm:gap-3 focus-within:border-[var(--brand-teal)]">
              {/* From City */}
              <div className="relative flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5 pb-1.5 pr-9 border-b border-[#efe7da] sm:border-b-0 sm:pb-0 sm:pr-0">
                <span className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-lg sm:rounded-xl bg-[#f2ece1] text-[var(--brand-teal)] flex items-center justify-center">
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-from-city"
                    className="block text-[10px] sm:text-[11px] font-medium text-[#6b7280] leading-none mb-0.5 sm:mb-1"
                  >
                    From City
                  </label>
                  <input
                    id="hero-from-city"
                    type="text"
                    autoComplete="off"
                    value={fromCity}
                    onFocus={() => setActiveDropdown("from")}
                    onChange={(e) => {
                      setFromCity(e.target.value);
                      setActiveDropdown("from");
                      if (errors.from)
                        setErrors((prev) => ({ ...prev, from: undefined }));
                    }}
                    placeholder="select from city"
                    className="w-full bg-transparent text-[13px] sm:text-[15px] font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>

              {/* Swap Button (sits cleanly on the right of the divider on mobile, centered on sm+) */}
              <motion.button
                type="button"
                onClick={handleSwap}
                aria-label="Swap From and To cities"
                animate={{ rotate: swapCount * 180 }}
                transition={SPRING_TACTILE}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.9 }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 sm:static sm:translate-y-0 sm:self-center h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-full border border-[#e6dccb] sm:border-0 bg-[#f2ece1] text-[var(--skeleton-accent)] hover:bg-[#e5d9c6] flex items-center justify-center cursor-pointer shadow-2xs sm:shadow-none"
              >
                <ArrowLeftRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </motion.button>

              {/* To City */}
              <div className="relative flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5 pt-1.5 pr-9 sm:pt-0 sm:pr-0">
                <span className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-lg sm:rounded-xl bg-[#f2ece1] text-[var(--skeleton-accent)] flex items-center justify-center">
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-to-city"
                    className="block text-[10px] sm:text-[11px] font-medium text-[#6b7280] leading-none mb-0.5 sm:mb-1"
                  >
                    To City
                  </label>
                  <input
                    id="hero-to-city"
                    type="text"
                    autoComplete="off"
                    value={toCity}
                    onFocus={() => setActiveDropdown("to")}
                    onChange={(e) => {
                      setToCity(e.target.value);
                      setActiveDropdown("to");
                      if (errors.to)
                        setErrors((prev) => ({ ...prev, to: undefined }));
                    }}
                    placeholder="select to city"
                    className="w-full bg-transparent text-[13px] sm:text-[15px] font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Inline Validation Errors */}
            {(errors.from || errors.to) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-3 px-2 pt-1.5">
                <span className="text-[11px] font-medium text-rose-600 min-h-[16px]">
                  {errors.from ?? ""}
                </span>
                <span className="text-[11px] font-medium text-rose-600 min-h-[16px]">
                  {errors.to ?? ""}
                </span>
              </div>
            )}

            {/* Animated Suggestion Popover (Linked to Packages Registry) */}
            <AnimatePresence>
              {activeDropdown === "from" && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={SPRING_TACTILE}
                  className="absolute left-0 top-full mt-2 z-40 w-full sm:w-[270px] rounded-2xl border border-[#dfd6c7] bg-white p-2 shadow-[0_18px_40px_rgba(22,27,34,0.16)] max-h-60 overflow-y-auto"
                >
                  {fromSuggestions.length > 0 ? (
                    <>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Package Origins
                      </p>
                      {fromSuggestions.map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            setFromCity(city);
                            setErrors((prev) => ({ ...prev, from: undefined }));
                            setActiveDropdown("to");
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-[#161b22] hover:bg-[#faf7f2] flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[var(--brand-teal)] shrink-0" />
                          <span>{city}</span>
                        </button>
                      ))}
                    </>
                  ) : (
                    <p className="px-3 py-2 text-xs text-[#5a6270]">
                      No package routes added yet. Type your pickup city.
                    </p>
                  )}
                </motion.div>
              )}

              {activeDropdown === "to" && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={SPRING_TACTILE}
                  className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-2 z-40 w-full sm:w-[320px] rounded-2xl border border-[#dfd6c7] bg-white p-2 shadow-[0_18px_40px_rgba(22,27,34,0.16)] max-h-72 overflow-y-auto"
                >
                  {packageSuggestions.length > 0 ? (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--skeleton-accent)] flex items-center gap-1">
                        <Compass className="h-3 w-3" />
                        Package Destinations
                      </p>
                      {packageSuggestions.map(({ city, matchedPackage }) => (
                        <button
                          key={matchedPackage.id}
                          type="button"
                          onClick={() =>
                            handleSelectPackageDestination(city, matchedPackage)
                          }
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#161b22] truncate">
                              {city}
                            </p>
                            <p className="text-[11px] text-[#5a6270] truncate">
                              {matchedPackage.fromCity} →{" "}
                              {matchedPackage.toCity} ·{" "}
                              {matchedPackage.category}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#fef7dc] border border-[#f5b700]/50 px-2 py-0.5 text-[10px] font-semibold text-[#06214c]">
                            Package
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="px-3 py-2 text-xs text-[#5a6270]">
                      {toCity.trim()
                        ? `No matching package yet. Click Book Now to book for “${toCity}”.`
                        : "No package destinations added yet. Type any destination city."}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Compact Calendar Icon(s) + Traveler Details Trigger + Direct Book Button — Zero Extra Height */}
          <div className="flex flex-row items-stretch gap-1.5 sm:gap-2.5 lg:w-auto">
            {/* Compact Calendar Icon Button for Journey Date */}
            <div
              onClick={() => openDatePicker(journeyDateInputRef.current)}
              title={`Journey Date: ${journeyDate}`}
              className="relative h-[46px] sm:h-[58px] px-2.5 sm:px-3 rounded-[12px] sm:rounded-[14px] border border-[#dfd6c7] bg-white hover:border-[var(--brand-teal)] flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer transition-colors"
            >
              <Calendar className="h-4 w-4 text-[var(--brand-teal)]" />
              <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#161b22] leading-none whitespace-nowrap">
                {formatShortDate(journeyDate)}
              </span>
              <input
                ref={journeyDateInputRef}
                id="hero-journey-date"
                aria-label="Journey Date"
                type="date"
                value={journeyDate}
                min={TODAY_ISO}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  setJourneyDate(nextDate);
                  if (returnDate && nextDate > returnDate) {
                    setReturnDate(nextDate);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              />
            </div>

            {/* Compact Return Date Calendar Icon (Only when Return tab is selected) */}
            <AnimatePresence initial={false}>
              {tripType === "return" && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={SPRING_TACTILE}
                  className={`overflow-hidden ${
                    showTripTypeOnMobile ? "block" : "hidden sm:block"
                  }`}
                >
                  <div
                    onClick={() => openDatePicker(returnDateInputRef.current)}
                    title={`Return Date: ${returnDate || "Select return date"}`}
                    className="relative h-[46px] sm:h-[58px] px-2.5 sm:px-3 rounded-[12px] sm:rounded-[14px] border border-[#dfd6c7] bg-white hover:border-[var(--brand-teal)] flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Calendar className="h-4 w-4 text-[var(--skeleton-accent)]" />
                    <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#161b22] leading-none whitespace-nowrap">
                      {returnDate ? formatShortDate(returnDate) : "Return"}
                    </span>
                    <input
                      ref={returnDateInputRef}
                      id="hero-return-date"
                      aria-label="Return Date"
                      type="date"
                      value={returnDate}
                      min={journeyDate || TODAY_ISO}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Compact Traveler Details Trigger Pill on the Bar (Name, Number, Email) */}
            <button
              type="button"
              onClick={() => setDetailsModalOpen(true)}
              aria-label="Enter traveler name, phone number, and email"
              className="flex-1 lg:flex-none lg:min-w-[170px] lg:max-w-[210px] h-[46px] sm:h-[58px] rounded-[12px] sm:rounded-[14px] border border-[#dfd6c7] bg-white hover:border-[var(--brand-teal)] px-2 sm:px-3 flex items-center gap-1.5 sm:gap-2.5 text-left cursor-pointer transition-colors min-w-0"
            >
              <span className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-lg sm:rounded-xl bg-[#f2ece1] text-[var(--brand-teal)] flex items-center justify-center">
                <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-[9.5px] sm:text-[11px] font-medium text-[#6b7280] leading-none mb-0.5 truncate">
                  Your Details *
                </span>
                <span
                  className={`block text-[11.5px] sm:text-[13px] truncate ${
                    customerName.trim() && customerPhone.trim()
                      ? "font-semibold text-[#161b22]"
                      : "font-normal text-slate-400"
                  }`}
                >
                  {customerName.trim()
                    ? `${customerName.trim().split(" ")[0]}${
                        customerPhone.trim()
                          ? ` · ${customerPhone.trim().slice(-4)}`
                          : ""
                      }`
                    : "Name, No. & Email"}
                </span>
              </div>
            </button>

            {/* Direct Booking CTA Button (Replaces Search Icon) */}
            <motion.button
              type="submit"
              disabled={isSubmitting}
              aria-label="Book trip now"
              whileHover={{ scale: 1.03, y: -1, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.96, transition: SPRING_TACTILE }}
              className="h-[46px] sm:h-[58px] px-3 sm:px-5 shrink-0 rounded-[12px] sm:rounded-[14px] bg-[var(--skeleton-accent)] hover:bg-[var(--skeleton-accent-hover)] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" />
              <span>{isSubmitting ? "Booking..." : "Book Now"}</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Traveler Details Modal (Name, Phone Number, Email) — Keeps Hero Bar Zero Extra Height */}
      <AnimatePresence>
        {detailsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setDetailsModalOpen(false)}
              className="fixed inset-0 bg-[#06214c]/45 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Traveler Booking Details"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={SPRING_TACTILE}
              className="relative z-10 w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dfd6c7] bg-white p-5 shadow-2xl flex flex-col gap-3.5"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#efe7da] pb-3">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
                    Direct Booking Details
                  </p>
                  <h3 className="font-display text-base font-bold text-[#06214c] mt-0.5">
                    {fromCity.trim() && toCity.trim()
                      ? `${fromCity.trim()} → ${toCity.trim()} (${formatShortDate(journeyDate)})`
                      : "Enter Your Contact Details"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailsModalOpen(false)}
                  aria-label="Close details form"
                  className="h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-[#06214c] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                  Full Name *
                  <div className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
                    <User className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
                    <input
                      type="text"
                      autoFocus
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.name)
                          setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Enter your full name"
                      className="w-full bg-transparent text-xs font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                    />
                  </div>
                  {errors.name && (
                    <span className="text-[11px] font-medium text-rose-600">
                      {errors.name}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                  Phone / WhatsApp Number *
                  <div className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
                    <Phone className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
                    <input
                      type="tel"
                      inputMode="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (errors.phone)
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-transparent text-xs font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                    />
                  </div>
                  {errors.phone && (
                    <span className="text-[11px] font-medium text-rose-600">
                      {errors.phone}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                  Email Address
                  <div className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
                    <Mail className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => {
                        setCustomerEmail(e.target.value);
                        if (errors.email)
                          setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="you@email.com (optional)"
                      className="w-full bg-transparent text-xs font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                    />
                  </div>
                  {errors.email && (
                    <span className="text-[11px] font-medium text-rose-600">
                      {errors.email}
                    </span>
                  )}
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                    Passengers (Pax)
                    <div className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
                      <Users className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={passengers}
                        onChange={(e) =>
                          setPassengers(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-full bg-transparent text-xs font-semibold text-[#161b22] outline-none"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                    Pickup Point
                    <div className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
                      <MapPin className="h-4 w-4 text-[var(--brand-teal)] shrink-0" />
                      <input
                        type="text"
                        value={pickupPoint}
                        onChange={(e) => setPickupPoint(e.target.value)}
                        placeholder={fromCity.trim() || "e.g. Hadapsar"}
                        className="w-full bg-transparent text-xs font-semibold text-[#161b22] placeholder:font-normal placeholder:text-slate-400 outline-none"
                      />
                    </div>
                  </label>
                </div>

                <div className="flex flex-col gap-1 text-xs font-semibold text-[#06214c]">
                  <span>Preferred Vehicle</span>
                  <StyledSelect
                    value={vehicle}
                    onChange={setVehicle}
                    ariaLabel="Preferred Vehicle"
                    icon={<Bus className="h-4 w-4 text-[var(--brand-teal)]" />}
                    options={CRM_VEHICLE_OPTIONS.map((v) => ({
                      value: v,
                      label: v,
                    }))}
                    menuClassName="w-full"
                    triggerClassName="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] px-3 text-xs font-semibold text-[#161b22]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleModalSaveOrBook}
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-[var(--skeleton-accent)] hover:bg-[var(--skeleton-accent-hover)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <CalendarCheck className="h-4 w-4" />
                  <span>
                    {fromCity.trim() && toCity.trim()
                      ? isSubmitting
                        ? "Booking..."
                        : "Confirm Booking"
                      : "Save Details"}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </form>
  );
}
