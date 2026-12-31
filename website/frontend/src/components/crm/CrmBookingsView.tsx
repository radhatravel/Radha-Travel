import { useEffect, useState } from "react";
import {
  Bus,
  Calendar,
  Layers,
  Mail,
  MapPin,
  Phone,
  Plus,
  QrCode,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  BOOKING_STATUSES,
  CRM_VEHICLE_OPTIONS,
  estimatePackagePerPersonFare,
  loadManagedPackages,
  type BookingStatus,
  type CrmBooking,
  type CrmCustomer,
  type CrmRoleId,
  hasPermission,
} from "../../data/crmStore";
import { buildWhatsAppUrl } from "../../data/radhaTravelData";
import { ConfirmDeleteModal } from "./ConfirmDeleteModal";
import { ShareBookingQrModal } from "./ShareBookingQrModal";
import { StyledSelect } from "./StyledSelect";
import {
  TwoStepBookingForm,
  buildBookingFromTwoStepPayload,
  type TwoStepBookingPayload,
} from "./TwoStepBookingForm";

interface CrmBookingsViewProps {
  bookings: CrmBooking[];
  customers: CrmCustomer[];
  role: CrmRoleId;
  onUpdateBookings: (next: CrmBooking[], action: string, target: string, details: string) => void;
  onEnsureCustomer: (name: string, phone: string, city: string) => string;
}

const VEHICLE_OPTIONS: string[] = [...CRM_VEHICLE_OPTIONS];

const STATUS_BADGE: Record<BookingStatus, string> = {
  Enquiry: "bg-[#fef7dc] text-[#946200] border-[#f5b700]/70",
  Confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_DOT: Record<BookingStatus, string> = {
  Enquiry: "bg-amber-500",
  Confirmed: "bg-emerald-500",
  Cancelled: "bg-rose-500",
};

const SOURCE_OPTIONS = [
  { value: "All", label: "All Sources" },
  { value: "Direct Invoice", label: "Direct Invoice" },
  { value: "Website Form", label: "Website Form" },
  { value: "Phone Desk", label: "Phone Desk" },
  { value: "WhatsApp", label: "WhatsApp" },
  { value: "CRM Manual", label: "CRM Manual" },
];

const STATUS_SELECT_OPTIONS = BOOKING_STATUSES.map((st) => ({
  value: st,
  label: st,
  dotClass: STATUS_DOT[st],
}));

function getNameInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return "CU";
}

function getGroupExtraCount(notes?: string): number {
  if (!notes) return 0;
  const match = notes.match(/Group\/Family Members:\s*([^·|]+)/i);
  if (!match) return 0;
  return match[1]
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean).length;
}

function getEffectiveTotalFare(bk: CrmBooking): number {
  if (bk.totalFare > 0) return bk.totalFare;
  const matchedPkg = loadManagedPackages().find(
    (p) =>
      p.title.toLowerCase() === bk.routeLabel.toLowerCase() ||
      bk.routeLabel.toLowerCase().includes(p.locationName.toLowerCase())
  );
  if (!matchedPkg) return 0;
  const perPerson = estimatePackagePerPersonFare(matchedPkg, bk.vehicle);
  return perPerson > 0 ? perPerson * Math.max(1, bk.passengers) : 0;
}

export function CrmBookingsView({
  bookings,
  customers,
  role,
  onUpdateBookings,
  onEnsureCustomer,
}: CrmBookingsViewProps) {
  const canEdit = hasPermission(role, "bookings", "edit");
  const canManage = hasPermission(role, "bookings", "manage");
  const canDelete = hasPermission(role, "bookings", "delete");

  const [statusFilter, setStatusFilter] = useState<"All" | BookingStatus>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("All");
  const [vehicleFilter, setVehicleFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CrmBooking | null>(null);
  const [profileBooking, setProfileBooking] = useState<CrmBooking | null>(null);

  useEffect(() => {
    if (!profileBooking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileBooking(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [profileBooking]);

  const resolveCustomerForBooking = (bk: CrmBooking): CrmCustomer | null => {
    const cleanPhone = bk.customerPhone.replace(/\s+/g, "");
    return (
      customers.find(
        (c) =>
          c.id === bk.customerId ||
          (cleanPhone &&
            cleanPhone !== "Pending" &&
            c.phone.replace(/\s+/g, "") === cleanPhone) ||
          (bk.customerEmail &&
            c.email.toLowerCase() === bk.customerEmail.toLowerCase())
      ) ?? null
    );
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter !== "All" && b.status !== statusFilter) return false;
    if (sourceFilter !== "All" && b.source !== sourceFilter) return false;
    if (vehicleFilter !== "All" && b.vehicle !== vehicleFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.bookingCode.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerPhone.toLowerCase().includes(q) ||
      b.routeLabel.toLowerCase().includes(q) ||
      b.vehicle.toLowerCase().includes(q)
    );
  });

  const handleStatusChange = (booking: CrmBooking, nextStatus: BookingStatus) => {
    if (!canEdit) return;
    const next = bookings.map((b) =>
      b.id === booking.id
        ? { ...b, status: nextStatus, updatedAt: new Date().toISOString() }
        : b
    );
    onUpdateBookings(
      next,
      "BOOKING_STATUS_CHANGED",
      booking.bookingCode,
      `Moved ${booking.bookingCode} (${booking.customerName}) from ${booking.status} to ${nextStatus}.`
    );
  };

  const handleVehicleDriverChange = (
    booking: CrmBooking,
    field: "vehicle" | "driverName",
    value: string
  ) => {
    if (!canEdit) return;
    const next = bookings.map((b) =>
      b.id === booking.id
        ? { ...b, [field]: value, updatedAt: new Date().toISOString() }
        : b
    );
    onUpdateBookings(
      next,
      "FLEET_ASSIGNMENT_UPDATED",
      booking.bookingCode,
      `Updated ${field} to "${value}" for ${booking.bookingCode}.`
    );
  };

  const handleCreateFromTwoStep = (payload: TwoStepBookingPayload) => {
    if (!canManage) return;
    const custId = onEnsureCustomer(
      payload.customerName,
      payload.customerPhone || "Pending",
      payload.fromCity
    );
    const created = buildBookingFromTwoStepPayload(payload, {
      customerId: custId,
      existingCount: bookings.length,
      source: "CRM Manual",
      status: "Enquiry",
    });
    onUpdateBookings(
      [created, ...bookings],
      "BOOKING_CREATED",
      created.bookingCode,
      `Created booking ${created.bookingCode} for ${created.customerName} (${created.routeLabel}).`
    );
    setShowModal(false);
  };

  const handleDelete = (booking: CrmBooking) => {
    if (!canDelete) return;
    setPendingDelete(booking);
  };

  const confirmDelete = () => {
    if (!canDelete || !pendingDelete) return;
    const next = bookings.filter((b) => b.id !== pendingDelete.id);
    onUpdateBookings(
      next,
      "BOOKING_DELETED",
      pendingDelete.bookingCode,
      `Removed booking ${pendingDelete.bookingCode} (${pendingDelete.customerName}).`
    );
    setPendingDelete(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Minimal Pill Search, Source/Vehicle Dropdowns & Stage Chips */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, customer, phone or route..."
              className="h-11 w-full rounded-full border border-slate-200/80 bg-white pl-10 pr-9 text-xs text-[#06214c] placeholder:text-slate-400 shadow-[0_2px_10px_rgba(6,33,76,0.03)] outline-none focus:border-[#06214c]/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear booking search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <StyledSelect
              value={sourceFilter}
              onChange={setSourceFilter}
              ariaLabel="Filter booking source"
              icon={<Layers className="h-3.5 w-3.5 text-[#06214c]" />}
              options={SOURCE_OPTIONS}
              triggerClassName="h-10 rounded-full border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-[#06214c] shadow-[0_2px_10px_rgba(6,33,76,0.025)] hover:border-[#06214c]/30"
            />

            <StyledSelect
              value={vehicleFilter}
              onChange={setVehicleFilter}
              ariaLabel="Filter vehicle"
              icon={<Bus className="h-3.5 w-3.5 text-[#06214c]" />}
              options={[
                { value: "All", label: "All Vehicles" },
                ...VEHICLE_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
              menuAlign="right"
              triggerClassName="h-10 rounded-full border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-[#06214c] shadow-[0_2px_10px_rgba(6,33,76,0.025)] hover:border-[#06214c]/30"
            />

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              aria-label="Share Booking Form QR"
              title="Share Booking Form QR"
              className="h-10 px-4 rounded-full border border-slate-200/90 bg-white hover:border-[#06214c] text-[#06214c] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_2px_10px_rgba(6,33,76,0.025)] cursor-pointer transition-colors"
            >
              <QrCode className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
              <span>QR</span>
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="h-10 px-4 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#f5b700] shrink-0" />
                <span>New Booking</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...BOOKING_STATUSES] as const).map((st) => {
            const active = statusFilter === st;
            const count =
              st === "All"
                ? bookings.length
                : bookings.filter((b) => b.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#234d8c] text-white shadow-[0_4px_12px_rgba(35,77,140,0.2)]"
                    : "bg-white border border-slate-200/80 text-slate-600 hover:border-[#234d8c]/40 hover:text-[#1f4987]"
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Bookings Pipeline: Clean Minimal App Cards (Mobile) */}
      <div className="md:hidden flex flex-col gap-3.5">
        {filtered.map((bk) => {
          const displayFare = getEffectiveTotalFare(bk);
          const balance = Math.max(0, displayFare - bk.advancePaid);
          const groupExtra = getGroupExtraCount(bk.notes);
          return (
            <div
              key={bk.id}
              className="rounded-[24px] bg-white border border-slate-100 p-4 shadow-[0_6px_24px_rgba(6,33,76,0.045)] flex flex-col gap-3 text-xs"
            >
              {/* Card Header: 2-Letter Profile Avatar + Code/Source + Status Pill */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setProfileBooking(bk)}
                    aria-label={`View profile for ${bk.customerName}`}
                    title={`View Profile: ${bk.customerName}`}
                    className="h-11 w-11 rounded-2xl bg-[#eef3fb] hover:bg-[#dce6f7] border border-slate-200/70 text-[#06214c] font-display text-sm font-bold flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    {getNameInitials(bk.customerName)}
                  </button>
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[#06214c] leading-tight truncate">
                      {bk.bookingCode}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          bk.source === "Direct Invoice"
                            ? "bg-[#fef7dc] border border-[#f5b700]/75 text-[#8c5d00] font-bold"
                            : "bg-[#eef3fb] text-[#06214c]"
                        }`}
                      >
                        {bk.source}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {bk.tripType}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <StyledSelect
                    disabled={!canEdit}
                    fullWidth={false}
                    menuAlign="right"
                    value={bk.status}
                    onChange={(val) =>
                      handleStatusChange(bk, val as BookingStatus)
                    }
                    ariaLabel={`Stage for ${bk.bookingCode}`}
                    options={STATUS_SELECT_OPTIONS}
                    triggerClassName={`h-7 rounded-full border px-2.5 text-[10.5px] font-bold ${STATUS_BADGE[bk.status]}`}
                  />
                  <span className="text-[11px] font-medium text-slate-500">
                    {bk.customerPhone}
                  </span>
                </div>
              </div>

              {/* Traveler Name, Route & Date */}
              <div className="flex flex-col gap-1.5 pl-0.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setProfileBooking(bk)}
                    className="text-[13.5px] font-bold text-[#06214c] hover:underline truncate text-left cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span className="truncate">{bk.customerName}</span>
                    {groupExtra > 0 && (
                      <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-1.5 py-0.5 text-[10px] font-bold text-[#06214c] shrink-0">
                        +{groupExtra}
                      </span>
                    )}
                  </button>
                  {bk.customerEmail && (
                    <span className="text-[10.5px] text-slate-400 truncate max-w-[165px]">
                      {bk.customerEmail}
                    </span>
                  )}
                </div>

                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#06214c]">
                  <MapPin className="h-3.5 w-3.5 text-[#06214c]/70 shrink-0" />
                  <span className="truncate">{bk.routeLabel}</span>
                </p>

                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {bk.journeyDate}
                    {bk.returnDate ? ` → ${bk.returnDate}` : ""} ·{" "}
                    {groupExtra > 0
                      ? `1 + ${groupExtra} (${bk.passengers} pax)`
                      : `${bk.passengers} pax`}{" "}
                    · {bk.pickupPoint}
                  </span>
                </p>
              </div>

              {/* Vehicle Soft Pill */}
              <div className="pt-2 border-t border-slate-100">
                <StyledSelect
                  disabled={!canEdit}
                  value={bk.vehicle}
                  onChange={(val) =>
                    handleVehicleDriverChange(bk, "vehicle", val)
                  }
                  ariaLabel={`Assign vehicle for ${bk.bookingCode}`}
                  icon={<Bus className="h-3.5 w-3.5 text-slate-400" />}
                  options={[
                    ...(!VEHICLE_OPTIONS.includes(bk.vehicle)
                      ? [{ value: bk.vehicle, label: bk.vehicle }]
                      : []),
                    ...VEHICLE_OPTIONS.map((v) => ({ value: v, label: v })),
                  ]}
                  menuClassName="w-full"
                  triggerClassName="h-9.5 rounded-xl bg-[#f4f7fb] hover:bg-[#eef3fb] px-3 text-[11.5px] font-semibold text-[#06214c]"
                />
              </div>

              {/* Fare Summary & Action Pills */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-[15px] font-bold text-[#06214c] leading-tight">
                    ₹{displayFare.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    <span className="text-emerald-600 font-semibold">
                      Adv ₹{bk.advancePaid.toLocaleString("en-IN")}
                    </span>{" "}
                    · Bal ₹{balance.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <a
                    href={buildWhatsAppUrl(
                      `Radha Travel Update (${bk.bookingCode}): Your trip "${bk.routeLabel}" on ${bk.journeyDate} (${bk.vehicle}) is currently "${bk.status}".`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Send WhatsApp update"
                    className="h-9 px-4 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                    Update
                  </a>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(bk)}
                      aria-label={`Delete ${bk.bookingCode}`}
                      className="h-9 w-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Pipeline Table */}
      <div className="hidden md:block rounded-[24px] border border-slate-100 bg-white overflow-visible shadow-[0_6px_24px_rgba(6,33,76,0.045)]">
        <div className="overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f7fb] border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Booking / Source</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Route &amp; Date</th>
                <th className="px-4 py-3">Vehicle &amp; Driver</th>
                <th className="px-4 py-3">Fare / Balance</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe7da] text-xs">
              {filtered.map((bk) => {
                const displayFare = getEffectiveTotalFare(bk);
                const balance = Math.max(0, displayFare - bk.advancePaid);
                const groupExtra = getGroupExtraCount(bk.notes);
                return (
                  <tr key={bk.id} className="hover:bg-[#faf7f2]/60 align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-[#06214c]">{bk.bookingCode}</p>
                      <span
                        className={`inline-block mt-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          bk.source === "Direct Invoice"
                            ? "bg-[#fef7dc] border border-[#f5b700]/75 text-[#8c5d00] font-bold"
                            : "bg-[#f4eee3] text-[#5a6270]"
                        }`}
                      >
                        {bk.source}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setProfileBooking(bk)}
                        title={`View Profile: ${bk.customerName}`}
                        className="inline-flex items-center gap-2 text-left cursor-pointer group"
                      >
                        <span className="h-7 w-7 rounded-xl bg-[#eef3fb] group-hover:bg-[#dce6f7] text-[#06214c] font-display text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors">
                          {getNameInitials(bk.customerName)}
                        </span>
                        <span className="font-semibold text-[#06214c] group-hover:underline">
                          {bk.customerName}
                        </span>
                      </button>
                      <p className="text-[11px] text-[#5a6270] mt-0.5">
                        {bk.customerPhone}
                      </p>
                      {bk.customerEmail && (
                        <p className="text-[11px] text-[#5a6270] truncate max-w-[180px]">
                          {bk.customerEmail}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-[#06214c]">
                          {bk.routeLabel}
                        </p>
                        <span className="rounded bg-[#eef4ff] px-1.5 py-0.5 text-[10px] font-bold text-[#06214c] shrink-0">
                          {bk.tripType}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5a6270]">
                        {bk.journeyDate}
                        {bk.returnDate ? ` → ${bk.returnDate}` : ""} ·{" "}
                        {groupExtra > 0
                          ? `1 + ${groupExtra} (${bk.passengers} pax)`
                          : `${bk.passengers} pax`}{" "}
                        · {bk.pickupPoint}
                      </p>
                    </td>
                    <td className="px-4 py-3 min-w-[200px]">
                      <StyledSelect
                        disabled={!canEdit}
                        value={bk.vehicle}
                        onChange={(val) =>
                          handleVehicleDriverChange(bk, "vehicle", val)
                        }
                        ariaLabel={`Assign vehicle for ${bk.bookingCode}`}
                        icon={<Bus className="h-3.5 w-3.5 text-slate-400" />}
                        options={[
                          ...(!VEHICLE_OPTIONS.includes(bk.vehicle)
                            ? [{ value: bk.vehicle, label: bk.vehicle }]
                            : []),
                          ...VEHICLE_OPTIONS.map((v) => ({ value: v, label: v })),
                        ]}
                        triggerClassName="h-8.5 rounded-xl bg-[#f4f7fb] hover:bg-[#eef3fb] px-2.5 text-[11px] font-semibold text-[#06214c]"
                      />
                      <input
                        type="text"
                        disabled={!canEdit}
                        defaultValue={bk.driverName}
                        onBlur={(e) => {
                          if (e.target.value !== bk.driverName) {
                            handleVehicleDriverChange(
                              bk,
                              "driverName",
                              e.target.value
                            );
                          }
                        }}
                        placeholder="Driver name"
                        className="mt-1.5 w-full h-7 rounded-lg bg-[#f4f7fb] px-2.5 text-[11px] text-[#3a4250] outline-none focus:ring-1 focus:ring-[#06214c]/30 disabled:opacity-60"
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-[#06214c]">
                        ₹{displayFare.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        Adv: ₹{bk.advancePaid.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-[#5a6270]">
                        Bal: ₹{balance.toLocaleString("en-IN")}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StyledSelect
                        disabled={!canEdit}
                        fullWidth={false}
                        menuAlign="right"
                        value={bk.status}
                        onChange={(val) =>
                          handleStatusChange(bk, val as BookingStatus)
                        }
                        ariaLabel={`Stage for ${bk.bookingCode}`}
                        options={STATUS_SELECT_OPTIONS}
                        triggerClassName={`h-8 rounded-full border px-2.5 text-[11px] font-bold ${STATUS_BADGE[bk.status]}`}
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={buildWhatsAppUrl(
                            `Radha Travel Update (${bk.bookingCode}): Your trip "${bk.routeLabel}" on ${bk.journeyDate} (${bk.vehicle}) is currently "${bk.status}".`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Send WhatsApp update"
                          className="h-8 px-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                          Update
                        </a>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(bk)}
                            aria-label={`Delete ${bk.bookingCode}`}
                            className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Booking Modal (Clean 2-Step Wizard) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#06214c]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white border border-slate-100 p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#06214c]">
                Create Tracked Booking
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close booking form"
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <TwoStepBookingForm
              mode="crm"
              submitLabel="Create Booking"
              onSubmitBooking={handleCreateFromTwoStep}
            />
          </div>
        </div>
      )}

      <ShareBookingQrModal
        open={showQrModal}
        onClose={() => setShowQrModal(false)}
      />

      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        title={`Delete Booking ${pendingDelete?.bookingCode ?? ""}?`}
        description={
          pendingDelete
            ? `Are you sure you want to permanently remove the booking for ${pendingDelete.customerName} (${pendingDelete.routeLabel})?`
            : ""
        }
        confirmLabel="Yes, Delete Booking"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />

      {/* Customer Full Profile Modal */}
      {profileBooking && (() => {
        const matchedCustomer = resolveCustomerForBooking(profileBooking);
        const displayName =
          matchedCustomer?.name || profileBooking.customerName;
        const displayPhone =
          matchedCustomer?.phone || profileBooking.customerPhone;
        const displayEmail =
          profileBooking.customerEmail ||
          (matchedCustomer?.email && matchedCustomer.email !== "—"
            ? matchedCustomer.email
            : "Not provided");
        const displayCity =
          matchedCustomer?.city ||
          profileBooking.pickupPoint ||
          profileBooking.fromCity;
        const displaySegment = matchedCustomer?.segment || "Direct Booking";
        const initials = getNameInitials(displayName);

        const cleanPhone = displayPhone.replace(/\s+/g, "");
        const customerHistory = bookings.filter(
          (b) =>
            b.id === profileBooking.id ||
            (matchedCustomer && b.customerId === matchedCustomer.id) ||
            (cleanPhone &&
              cleanPhone !== "Pending" &&
              b.customerPhone.replace(/\s+/g, "") === cleanPhone)
        );
        const totalSpent = customerHistory
          .filter((b) => b.status !== "Cancelled")
          .reduce((s, b) => s + getEffectiveTotalFare(b), 0);
        const totalAdv = customerHistory
          .filter((b) => b.status !== "Cancelled")
          .reduce((s, b) => s + b.advancePaid, 0);

        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div
              onClick={() => setProfileBooking(null)}
              className="fixed inset-0 bg-[#06214c]/45 backdrop-blur-[2px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Customer profile for ${displayName}`}
              className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white border border-slate-100 p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-12 w-12 rounded-2xl bg-[#eef3fb] text-[#06214c] font-display text-sm font-bold flex items-center justify-center shrink-0">
                    {initials || <UserCheck className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#06214c] truncate">
                      {displayName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2.5 py-0.5 text-[10px] font-bold text-[#06214c]">
                        {displaySegment}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Ref: {profileBooking.bookingCode}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setProfileBooking(null)}
                  aria-label="Close customer profile"
                  className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Contact Info Card */}
              <div className="rounded-2xl bg-[#f4f7fb] p-3.5 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <Phone className="h-3.5 w-3.5 text-[#06214c]" />
                    Phone
                  </span>
                  <span className="font-semibold text-[#06214c]">
                    {displayPhone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <Mail className="h-3.5 w-3.5 text-[#06214c]" />
                    Email
                  </span>
                  <span className="font-semibold text-[#06214c] truncate max-w-[220px]">
                    {displayEmail}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#06214c]" />
                    City / Pickup
                  </span>
                  <span className="font-semibold text-[#06214c] truncate max-w-[220px]">
                    {displayCity}
                  </span>
                </div>
              </div>

              {/* Customer Summary KPIs */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-slate-100 bg-[#fafcff] p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Bookings
                  </p>
                  <p className="mt-0.5 text-base font-bold text-[#06214c]">
                    {customerHistory.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-[#fafcff] p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Value
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#06214c]">
                    ₹{totalSpent.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-[#fafcff] p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Advance Paid
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-emerald-600">
                    ₹{totalAdv.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Notes (Deduplicated) */}
              {(() => {
                const cleanNoteText = (raw?: string) =>
                  (raw || "")
                    .split(" · ")
                    .map((p) => p.trim())
                    .filter((p) => p && !p.toLowerCase().startsWith("email:"))
                    .join(" · ");
                const uniqueNotes = Array.from(
                  new Set(
                    [
                      cleanNoteText(matchedCustomer?.notes),
                      cleanNoteText(profileBooking.notes),
                    ].filter(Boolean)
                  )
                );
                if (uniqueNotes.length === 0) return null;
                return (
                  <div className="rounded-2xl border border-slate-100 bg-white p-3 text-xs flex flex-col gap-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Customer &amp; Booking Notes
                    </p>
                    {uniqueNotes.map((noteText, idx) => (
                      <p key={idx} className="text-[#06214c] font-medium">
                        {noteText}
                      </p>
                    ))}
                  </div>
                );
              })()}

              {/* Trip History */}
              <div className="flex flex-col gap-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Trip History ({customerHistory.length})
                </p>
                <div className="flex flex-col gap-2 max-h-44 overflow-y-auto pr-0.5">
                  {customerHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#f4f7fb] px-3 py-2.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#06214c] truncate">
                          {item.routeLabel}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.bookingCode} · {item.journeyDate} · {item.passengers} pax · {item.vehicle}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${STATUS_BADGE[item.status]}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                {cleanPhone && cleanPhone !== "Pending" && (
                  <a
                    href={`tel:${cleanPhone}`}
                    className="h-10 px-4 rounded-full border border-slate-200 bg-white hover:border-[#06214c] text-[#06214c] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                )}
                <a
                  href={buildWhatsAppUrl(
                    `Hello ${displayName}, this is Radha Travel Pune regarding your booking (${profileBooking.bookingCode}) for ${profileBooking.routeLabel}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-10 px-4 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
