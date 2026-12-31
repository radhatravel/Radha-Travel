import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Compass,
  Mail,
  MapPin,
  Phone,
  Plus,
  User,
  Users,
  X,
} from "lucide-react";
import {
  CRM_VEHICLE_OPTIONS,
  estimatePackagePerPersonFare,
  loadManagedPackages,
  type BookingStatus,
  type CrmBooking,
} from "../../data/crmStore";
import { StyledSelect } from "./StyledSelect";

export interface TwoStepBookingPayload {
  customerName: string;
  familyMembers: string[];
  customerPhone: string;
  customerEmail: string;
  passengers: number;
  selectedPackageId: string;
  packageTitle?: string;
  fromCity: string;
  toCity: string;
  pickupPoint: string;
  journeyDate: string;
  returnDate: string;
  vehicle: string;
  perPersonFare: number;
  totalFare: number;
  advancePaid: number;
}

interface TwoStepBookingFormProps {
  mode: "crm" | "public";
  onSubmitBooking: (payload: TwoStepBookingPayload) => void;
  submitLabel?: string;
}

const CUSTOM_TRIP_VALUE = "__custom__";

export function buildBookingFromTwoStepPayload(
  payload: TwoStepBookingPayload,
  options: {
    customerId: string;
    existingCount: number;
    source?: CrmBooking["source"];
    status?: BookingStatus;
    extraNotes?: string[];
  }
): CrmBooking {
  const code = `RT-2026-${100 + options.existingCount + 1}`;
  const routeLabel =
    payload.packageTitle ||
    (payload.toCity
      ? `${payload.fromCity} → ${payload.toCity}`
      : `${payload.fromCity} · Custom Trip`);

  const noteParts: string[] = [];
  if (payload.familyMembers.length > 0) {
    noteParts.push(`Group/Family Members: ${payload.familyMembers.join(", ")}`);
  }
  if (options.extraNotes?.length) {
    noteParts.push(...options.extraNotes.filter(Boolean));
  }

  return {
    id: `bk-${Date.now()}`,
    bookingCode: code,
    customerId: options.customerId,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone || "Pending",
    customerEmail: payload.customerEmail || undefined,
    routeLabel,
    fromCity: payload.fromCity,
    toCity: payload.toCity || "Custom Destination",
    tripType: payload.packageTitle
      ? "Package"
      : payload.returnDate
        ? "Return"
        : "Oneway",
    journeyDate: payload.journeyDate || "Flexible",
    returnDate: payload.returnDate || undefined,
    vehicle: payload.vehicle,
    passengers: payload.passengers,
    driverName: "Unassigned",
    pickupPoint: payload.pickupPoint || payload.fromCity,
    totalFare: payload.totalFare,
    advancePaid: payload.advancePaid,
    status: options.status ?? "Enquiry",
    source: options.source ?? "CRM Manual",
    notes: noteParts.join(" · "),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compact 2-step (4-field + Next -> Trip & Package) booking form shared
 * across CRM Create Tracked Booking, Direct Invoice, and the public /book page.
 */
export function TwoStepBookingForm({
  mode,
  onSubmitBooking,
  submitLabel,
}: TwoStepBookingFormProps) {
  const packages = useMemo(() => loadManagedPackages(), []);

  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: 4 fields (Name + Family/Group +, Phone, Email, Persons)
  const [customerName, setCustomerName] = useState("");
  const [familyMembers, setFamilyMembers] = useState<string[]>([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [memberDraft, setMemberDraft] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [passengersText, setPassengersText] = useState("1");

  // Step 2: Package (or Custom Trip), Pickup Point, Optional Dates, Vehicle
  const defaultPkgId = packages[0]?.id ?? CUSTOM_TRIP_VALUE;
  const [selectedPackageId, setSelectedPackageId] =
    useState<string>(defaultPkgId);
  const [customFromCity, setCustomFromCity] = useState("Pune");
  const [customToCity, setCustomToCity] = useState("");
  const [pickupPoint, setPickupPoint] = useState("");
  const [journeyDate, setJourneyDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [vehicle, setVehicle] = useState<string>(
    CRM_VEHICLE_OPTIONS[0] || "13 Seater AC Urbania"
  );
  const [totalFareText, setTotalFareText] = useState("0");
  const [fareManuallyEdited, setFareManuallyEdited] = useState(false);
  const [advancePaidText, setAdvancePaidText] = useState("0");

  const [touched, setTouched] = useState({
    name: false,
    phone: false,
    email: false,
    passengers: false,
    customFrom: false,
  });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = customerPhone.replace(/\D/g, "");
  const paxNum = Number(passengersText.trim());

  const nameValid = customerName.trim().length >= 2;
  const phoneValid = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  const emailValid =
    !customerEmail.trim() || emailRegex.test(customerEmail.trim());
  const paxValid = Number.isFinite(paxNum) && paxNum >= 1 && paxNum <= 200;

  const isStep1Valid = nameValid && phoneValid && emailValid && paxValid;

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId),
    [packages, selectedPackageId]
  );

  const isCustomTrip = selectedPackageId === CUSTOM_TRIP_VALUE || !selectedPackage;
  const fromValid = !isCustomTrip || customFromCity.trim().length >= 2;
  const vehicleValid = Boolean(vehicle.trim());
  const datesValid =
    !journeyDate || !returnDate || returnDate >= journeyDate;
  const isStep2Valid = fromValid && vehicleValid && datesValid;

  const step1Error = {
    name:
      touched.name && !nameValid
        ? customerName.trim().length === 0
          ? "Please enter full name"
          : "Name must be at least 2 characters"
        : "",
    phone:
      touched.phone && !phoneValid
        ? "Enter a valid 10-digit mobile number"
        : "",
    email:
      touched.email && !emailValid ? "Enter a valid email address" : "",
    passengers:
      touched.passengers && !paxValid
        ? "Enter number of persons (1–200)"
        : "",
  };

  const packageOptions = useMemo(
    () => [
      ...packages.map((p) => {
        const baseRate = estimatePackagePerPersonFare(p, vehicle);
        return {
          value: p.id,
          label:
            baseRate > 0
              ? `${p.fromCity} to ${p.locationName} (₹${baseRate.toLocaleString("en-IN")}/p)`
              : `${p.fromCity} to ${p.locationName}`,
        };
      }),
      {
        value: CUSTOM_TRIP_VALUE,
        label: "Custom Trip (Any Route)",
      },
    ],
    [packages, vehicle]
  );

  const effectivePax = Math.max(1, Number(passengersText) || 1);
  const perPersonFare =
    !isCustomTrip && selectedPackage
      ? estimatePackagePerPersonFare(selectedPackage, vehicle)
      : 0;
  const autoTotalFare = perPersonFare > 0 ? perPersonFare * effectivePax : 0;

  useEffect(() => {
    if (mode === "crm" && !fareManuallyEdited) {
      setTotalFareText(String(autoTotalFare));
    }
  }, [mode, autoTotalFare, fareManuallyEdited]);

  const handlePackageChange = (nextId: string) => {
    setSelectedPackageId(nextId);
    setFareManuallyEdited(false);
    const matched = packages.find((p) => p.id === nextId);
    if (matched) {
      const matchingVehicle = CRM_VEHICLE_OPTIONS.find(
        (v) =>
          v.toLowerCase() === matched.vehicle.toLowerCase() ||
          matched.vehicle.toLowerCase().includes(v.split(" ")[0].toLowerCase())
      );
      if (matchingVehicle) setVehicle(matchingVehicle);
    }
  };

  const handleAddFamilyMember = () => {
    const clean = memberDraft.trim();
    if (!clean) return;
    setFamilyMembers((prev) => [...prev, clean]);
    setPassengersText((prev) => String((Number(prev) || 1) + 1));
    setMemberDraft("");
  };

  const handleRemoveFamilyMember = (index: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== index));
    setPassengersText((prev) => String(Math.max(1, (Number(prev) || 1) - 1)));
  };

  const validateStep1 = (): boolean => {
    setTouched((prev) => ({
      ...prev,
      name: true,
      phone: true,
      email: true,
      passengers: true,
    }));
    return isStep1Valid;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      handleNextStep();
      return;
    }
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!isStep2Valid) {
      setTouched((prev) => ({ ...prev, customFrom: true }));
      return;
    }

    const fromCity = isCustomTrip
      ? customFromCity.trim()
      : selectedPackage!.fromCity;
    const toCity = isCustomTrip
      ? customToCity.trim()
      : selectedPackage!.toCity || selectedPackage!.locationName;

    const computedFare =
      mode === "crm"
        ? Math.max(0, Number(totalFareText) || 0)
        : autoTotalFare;

    onSubmitBooking({
      customerName: customerName.trim(),
      familyMembers: familyMembers.map((m) => m.trim()).filter(Boolean),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      passengers: effectivePax,
      selectedPackageId,
      packageTitle: isCustomTrip ? undefined : selectedPackage?.title,
      fromCity,
      toCity,
      pickupPoint: pickupPoint.trim() || fromCity,
      journeyDate: journeyDate.trim(),
      returnDate: returnDate.trim(),
      vehicle,
      perPersonFare,
      totalFare: computedFare,
      advancePaid: Math.max(0, Number(advancePaidText) || 0),
    });
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="flex flex-col gap-4">
      {/* Active Section Pill (Shows Only Current Page Section, No Numbers) */}
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#06214c] px-4 py-1.5 text-[11px] font-bold text-white shadow-xs">
          {step === 1 ? "Traveler Details" : "Package & Trip"}
        </span>
      </div>

      {step === 1 ? (
        <div className="flex flex-col gap-3 text-xs">
          {/* 1. Customer Name + "+" Icon for Family / Group Members */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="booking-step1-name"
              className="font-semibold text-[#06214c]"
            >
              Full Name *
            </label>
            <div className="flex items-center gap-2">
              <div
                className={`flex-1 h-10.5 rounded-xl border bg-[#f4f7fb] px-3 flex items-center gap-2 focus-within:bg-white ${
                  step1Error.name
                    ? "border-rose-400 focus-within:border-rose-500"
                    : "border-slate-200/90 focus-within:border-[#06214c]"
                }`}
              >
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  id="booking-step1-name"
                  type="text"
                  autoFocus
                  value={customerName}
                  onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter lead traveler name"
                  className="w-full bg-transparent text-xs font-semibold text-[#06214c] placeholder:font-normal placeholder:text-slate-400 outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowGroupModal(true)}
                aria-label="Add family or group member"
                title="Add family / group member"
                className="h-10.5 px-3 rounded-xl border border-[#f5b700]/70 bg-[#fef7dc] hover:bg-[#f5b700]/25 text-[#06214c] text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="h-4 w-4" />
                {familyMembers.length > 0 && (
                  <span>{familyMembers.length}</span>
                )}
              </button>
            </div>
            {step1Error.name && (
              <span className="text-[11px] font-medium text-rose-600">
                {step1Error.name}
              </span>
            )}

            {/* Compact Wrapping Pills for Added Family / Group Members */}
            {familyMembers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 max-h-16 overflow-y-auto pt-0.5">
                {familyMembers.map((memberName, idx) => (
                  <span
                    key={`${memberName}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#06214c]"
                  >
                    <span className="max-w-[130px] truncate">{memberName}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFamilyMember(idx)}
                      aria-label={`Remove ${memberName}`}
                      className="text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 2. Mobile Number */}
          <label className="flex flex-col gap-1.5 font-semibold text-[#06214c]">
            Mobile Number *
            <div
              className={`h-10.5 rounded-xl border bg-[#f4f7fb] px-3 flex items-center gap-2 focus-within:bg-white ${
                step1Error.phone
                  ? "border-rose-400 focus-within:border-rose-500"
                  : "border-slate-200/90 focus-within:border-[#06214c]"
              }`}
            >
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="tel"
                inputMode="tel"
                value={customerPhone}
                onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile / WhatsApp number"
                className="w-full bg-transparent text-xs font-semibold text-[#06214c] placeholder:font-normal placeholder:text-slate-400 outline-none"
              />
            </div>
            {step1Error.phone && (
              <span className="text-[11px] font-medium text-rose-600">
                {step1Error.phone}
              </span>
            )}
          </label>

          {/* 3. Email + 4. Persons */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-7 flex flex-col gap-1.5 font-semibold text-[#06214c]">
              Email Address (Optional)
              <div
                className={`h-10.5 rounded-xl border bg-[#f4f7fb] px-3 flex items-center gap-2 focus-within:bg-white ${
                  step1Error.email
                    ? "border-rose-400 focus-within:border-rose-500"
                    : "border-slate-200/90 focus-within:border-[#06214c]"
                }`}
              >
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="email"
                  value={customerEmail}
                  onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="w-full bg-transparent text-xs font-semibold text-[#06214c] placeholder:font-normal placeholder:text-slate-400 outline-none"
                />
              </div>
              {step1Error.email && (
                <span className="text-[11px] font-medium text-rose-600">
                  {step1Error.email}
                </span>
              )}
            </label>

            <label className="sm:col-span-5 flex flex-col gap-1.5 font-semibold text-[#06214c]">
              <span className="flex items-center justify-between gap-1">
                <span>Persons (Pax) *</span>
                {familyMembers.length > 0 && (
                  <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-1.5 py-0.5 text-[10px] font-bold text-[#06214c]">
                    1 + {familyMembers.length}
                  </span>
                )}
              </span>
              <div
                className={`h-10.5 rounded-xl border bg-[#f4f7fb] px-3 flex items-center gap-2 focus-within:bg-white ${
                  step1Error.passengers
                    ? "border-rose-400 focus-within:border-rose-500"
                    : "border-slate-200/90 focus-within:border-[#06214c]"
                }`}
              >
                <Users className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={passengersText}
                  onBlur={() => setTouched((p) => ({ ...p, passengers: true }))}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, "");
                    setPassengersText(digits);
                  }}
                  placeholder="e.g. 1, 13"
                  className="w-full bg-transparent text-xs font-semibold text-[#06214c] placeholder:font-normal placeholder:text-slate-400 outline-none"
                />
              </div>
              {step1Error.passengers && (
                <span className="text-[11px] font-medium text-rose-600">
                  {step1Error.passengers}
                </span>
              )}
            </label>
          </div>

          <button
            type="button"
            disabled={!isStep1Valid}
            onClick={handleNextStep}
            className="mt-1 h-11 w-full rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#06214c]"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4 text-[#f5b700]" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 text-xs">
          {/* 1. Package Selector (Fetched from Packages + Custom Trip Option) */}
          <div className="flex flex-col gap-1.5">
            <span className="font-semibold text-[#06214c]">
              Select Package or Custom Trip
            </span>
            <StyledSelect
              value={selectedPackageId}
              onChange={handlePackageChange}
              ariaLabel="Select Package or Custom Trip"
              icon={<Compass className="h-4 w-4 text-[#06214c]" />}
              options={packageOptions}
              menuClassName="w-full"
              triggerClassName="h-10.5 rounded-xl border border-slate-200/90 bg-[#f4f7fb] hover:bg-[#eef3fb] px-3 text-xs font-semibold text-[#06214c]"
            />
          </div>

          {/* Custom Trip Fields (Only when Custom Trip selected; Destination is Optional) */}
          {selectedPackageId === CUSTOM_TRIP_VALUE && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1 font-semibold text-[#06214c]">
                From City *
                <input
                  type="text"
                  value={customFromCity}
                  onBlur={() => setTouched((p) => ({ ...p, customFrom: true }))}
                  onChange={(e) => setCustomFromCity(e.target.value)}
                  placeholder="Pune"
                  className={`h-10 rounded-xl border bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:bg-white ${
                    touched.customFrom && !fromValid
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200/90 focus:border-[#06214c]"
                  }`}
                />
                {touched.customFrom && !fromValid && (
                  <span className="text-[11px] font-medium text-rose-600">
                    Enter pickup city
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1 font-semibold text-[#06214c]">
                Destination (Optional)
                <input
                  type="text"
                  value={customToCity}
                  onChange={(e) => setCustomToCity(e.target.value)}
                  placeholder="Any city or tour (optional)"
                  className="h-10 rounded-xl border border-slate-200/90 bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:border-[#06214c] focus:bg-white"
                />
              </label>
            </div>
          )}

          {/* 2. Pickup Point (Optional) */}
          <label className="flex flex-col gap-1.5 font-semibold text-[#06214c]">
            Pickup Point (Optional)
            <div className="h-10.5 rounded-xl border border-slate-200/90 bg-[#f4f7fb] px-3 flex items-center gap-2 focus-within:border-[#06214c] focus-within:bg-white">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={pickupPoint}
                onChange={(e) => setPickupPoint(e.target.value)}
                placeholder="e.g. Hadapsar Gadital, Swargate (optional)"
                className="w-full bg-transparent text-xs font-semibold text-[#06214c] placeholder:font-normal placeholder:text-slate-400 outline-none"
              />
            </div>
          </label>

          {/* 3. Departure & Return Date (Both Optional) */}
          <div className="flex flex-col gap-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1.5 font-semibold text-[#06214c]">
                Departure Date (Optional)
                <input
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  className="h-10.5 rounded-xl border border-slate-200/90 bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:border-[#06214c] focus:bg-white"
                />
              </label>

              <label className="flex flex-col gap-1.5 font-semibold text-[#06214c]">
                Return Date (Optional)
                <input
                  type="date"
                  value={returnDate}
                  min={journeyDate || undefined}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className={`h-10.5 rounded-xl border bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:bg-white ${
                    !datesValid
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-200/90 focus:border-[#06214c]"
                  }`}
                />
              </label>
            </div>
            {!datesValid && (
              <span className="text-[11px] font-medium text-rose-600">
                Return date cannot be earlier than departure date
              </span>
            )}
          </div>

          {/* 4. Vehicle Option */}
          <div className="flex flex-col gap-1.5">
            <span className="font-semibold text-[#06214c]">Vehicle Option</span>
            <StyledSelect
              value={vehicle}
              onChange={setVehicle}
              ariaLabel="Select Vehicle Option"
              icon={<Bus className="h-4 w-4 text-[#06214c]" />}
              options={CRM_VEHICLE_OPTIONS.map((v) => ({
                value: v,
                label: v,
              }))}
              menuClassName="w-full"
              triggerClassName="h-10.5 rounded-xl border border-slate-200/90 bg-[#f4f7fb] hover:bg-[#eef3fb] px-3 text-xs font-semibold text-[#06214c]"
            />
          </div>

          {/* Automatic Package Price & Total Breakdown */}
          {!isCustomTrip && perPersonFare > 0 && (
            <div className="rounded-2xl bg-[#eef3fb] border border-slate-200/70 px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Trip Fare Estimate
                </span>
                <span className="text-xs font-semibold text-[#06214c]">
                  ₹{perPersonFare.toLocaleString("en-IN")} ×{" "}
                  {familyMembers.length > 0
                    ? `1 + ${familyMembers.length} (${effectivePax} pax)`
                    : `${effectivePax} pax`}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Total Amount
                </span>
                <span className="text-base font-bold text-[#06214c]">
                  ₹{autoTotalFare.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          )}

          {/* CRM-Only Optional Fare Inputs (Text + Numeric Keyboard — Zero Spinner Arrows) */}
          {mode === "crm" && (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1 font-semibold text-[#06214c]">
                Total Fare (₹)
                <input
                  type="text"
                  inputMode="numeric"
                  value={totalFareText}
                  onChange={(e) => {
                    setFareManuallyEdited(true);
                    setTotalFareText(e.target.value.replace(/[^\d]/g, ""));
                  }}
                  placeholder="0"
                  className="h-10 rounded-xl border border-slate-200/90 bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:border-[#06214c] focus:bg-white"
                />
              </label>

              <label className="flex flex-col gap-1 font-semibold text-[#06214c]">
                Advance Paid (₹)
                <input
                  type="text"
                  inputMode="numeric"
                  value={advancePaidText}
                  onChange={(e) =>
                    setAdvancePaidText(e.target.value.replace(/[^\d]/g, ""))
                  }
                  placeholder="0"
                  className="h-10 rounded-xl border border-slate-200/90 bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:border-[#06214c] focus:bg-white"
                />
              </label>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-11 px-4 rounded-full border border-slate-200 bg-white hover:border-[#06214c] text-[#06214c] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="submit"
              disabled={!isStep1Valid || !isStep2Valid}
              className="flex-1 h-11 rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#06214c]"
            >
              {submitLabel ??
                (mode === "crm" ? "Create Booking" : "Confirm Booking")}
            </button>
          </div>
        </div>
      )}

      {/* Compact Modal to Add Multiple Family / Group Members Without Expanding Form */}
      {showGroupModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            onClick={() => setShowGroupModal(false)}
            className="fixed inset-0 bg-[#06214c]/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add Family or Group Members"
            className="relative z-10 w-full max-w-sm rounded-[24px] bg-white border border-slate-100 p-5 shadow-2xl flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-base font-bold text-[#06214c]">
                  Family / Group Members
                </h4>
                <p className="text-[11px] text-slate-500">
                  Adds +1 person automatically for each member.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                aria-label="Close group members dialog"
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={memberDraft}
                onChange={(e) => setMemberDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddFamilyMember();
                  } else if (e.key === "Escape") {
                    setShowGroupModal(false);
                  }
                }}
                placeholder="Enter member name..."
                className="flex-1 h-10 rounded-xl border border-slate-200 bg-[#f4f7fb] px-3 text-xs font-semibold text-[#06214c] outline-none focus:border-[#06214c] focus:bg-white"
              />
              <button
                type="button"
                disabled={!memberDraft.trim()}
                onClick={handleAddFamilyMember}
                className="h-10 px-3.5 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Plus className="h-3.5 w-3.5 text-[#f5b700]" />
                Add
              </button>
            </div>

            {familyMembers.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto py-1">
                {familyMembers.map((memberName, idx) => (
                  <span
                    key={`${memberName}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-3 py-1 text-xs font-semibold text-[#06214c]"
                  >
                    <span>{memberName}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFamilyMember(idx)}
                      aria-label={`Remove ${memberName}`}
                      className="text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-[#f4f7fb] p-3 text-center text-[11px] text-slate-500">
                No extra members added yet. Type a name and tap Add.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGroupModal(false)}
              className="h-10 w-full rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-xs font-bold cursor-pointer"
            >
              Done ({familyMembers.length > 0 ? `1 + ${familyMembers.length}` : "1 pax"})
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
