import { useState, type FormEvent } from "react";
import { Mail, MapPin, Phone, Plus, Search, UserCheck, X } from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  type CrmBooking,
  type CrmCustomer,
  type CrmRoleId,
  type CustomerSegment,
  hasPermission,
} from "../../data/crmStore";
import { buildWhatsAppUrl } from "../../data/radhaTravelData";

interface CrmCustomersViewProps {
  customers: CrmCustomer[];
  bookings: CrmBooking[];
  role: CrmRoleId;
  onUpdateCustomers: (
    next: CrmCustomer[],
    action: string,
    target: string,
    details: string
  ) => void;
}

const SEGMENTS: CustomerSegment[] = [
  "VIP Family",
  "Pilgrim Group",
  "Corporate",
  "First-Time",
];

const SEGMENT_PILL_STYLES: Record<CustomerSegment, string> = {
  "VIP Family":
    "bg-[#fef7dc] text-[#946400] border border-[#f5b700]/45",
  "Pilgrim Group":
    "bg-[#e8f0fc] text-[#1f4987] border border-[#c8dbf7]",
  Corporate:
    "bg-indigo-50 text-indigo-700 border border-indigo-200/80",
  "First-Time":
    "bg-slate-100 text-slate-600 border border-slate-200/80",
};

export function CrmCustomersView({
  customers,
  bookings,
  role,
  onUpdateCustomers,
}: CrmCustomersViewProps) {
  const canEdit = hasPermission(role, "customers", "edit");

  const [query, setQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<"All" | CustomerSegment>("All");
  const [selectedId, setSelectedId] = useState<string>(customers[0]?.id ?? "");
  const [showAdd, setShowAdd] = useState(false);

  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    city: "Hadapsar, Pune",
    segment: "First-Time" as CustomerSegment,
    notes: "",
  });

  const filtered = customers.filter((c) => {
    if (segmentFilter !== "All" && c.segment !== segmentFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.segment.toLowerCase().includes(q)
    );
  });

  const activeCustomer =
    customers.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const customerBookings = activeCustomer
    ? bookings.filter(
        (b) =>
          b.customerId === activeCustomer.id ||
          b.customerPhone === activeCustomer.phone
      )
    : [];

  const handleSegmentUpdate = (cust: CrmCustomer, segment: CustomerSegment) => {
    if (!canEdit) return;
    const next = customers.map((c) =>
      c.id === cust.id
        ? { ...c, segment, lastActivityAt: new Date().toISOString() }
        : c
    );
    onUpdateCustomers(
      next,
      "CUSTOMER_SEGMENT_UPDATED",
      cust.name,
      `Changed ${cust.name} segment to "${segment}".`
    );
  };

  const handleNotesBlur = (cust: CrmCustomer, notes: string) => {
    if (!canEdit || notes === cust.notes) return;
    const next = customers.map((c) =>
      c.id === cust.id
        ? { ...c, notes, lastActivityAt: new Date().toISOString() }
        : c
    );
    onUpdateCustomers(
      next,
      "CUSTOMER_NOTES_UPDATED",
      cust.name,
      `Updated CRM follow-up notes for ${cust.name}.`
    );
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!canEdit || !newCustomer.name.trim()) return;
    const now = new Date().toISOString();
    const created: CrmCustomer = {
      id: `cust-${Date.now()}`,
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim() || "Pending",
      email: newCustomer.email.trim() || "—",
      city: newCustomer.city.trim() || "Pune",
      segment: newCustomer.segment,
      notes: newCustomer.notes.trim(),
      createdAt: now,
      lastActivityAt: now,
    };
    onUpdateCustomers(
      [created, ...customers],
      "CUSTOMER_CREATED",
      created.name,
      `Added customer profile ${created.name} (${created.segment}).`
    );
    setSelectedId(created.id);
    setShowAdd(false);
    setNewCustomer({
      name: "",
      phone: "",
      email: "",
      city: "Hadapsar, Pune",
      segment: "First-Time",
      notes: "",
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Directory */}
      <div className="lg:col-span-5 rounded-[24px] border border-slate-100 bg-white p-4 sm:p-5 flex flex-col gap-3.5 shadow-[0_6px_24px_rgba(6,33,76,0.045)]">
        <div className="flex items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer name, phone, city..."
              className="h-10 w-full rounded-full border border-slate-200/80 bg-[#f4f7fb] pl-9.5 pr-8 text-xs text-[#06214c] placeholder:text-slate-400 outline-none focus:border-[#06214c]/40 focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear customer search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="h-10 px-3.5 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-xs transition-colors"
            >
              <Plus className="h-3.5 w-3.5 text-[#f5b700]" />
              Add
            </button>
          )}
        </div>

        {/* Segment Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...SEGMENTS] as const).map((seg) => {
            const active = segmentFilter === seg;
            const count =
              seg === "All"
                ? customers.length
                : customers.filter((c) => c.segment === seg).length;
            return (
              <button
                key={seg}
                type="button"
                onClick={() => setSegmentFilter(seg)}
                className={`rounded-full px-3 py-1 text-[10.5px] font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#234d8c] text-white shadow-xs"
                    : "bg-[#f4f7fb] text-slate-600 hover:text-[#1f4987]"
                }`}
              >
                {seg} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 max-h-[460px] overflow-y-auto pr-1">
          {filtered.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-[#f4f7fb] p-4 text-center text-xs text-slate-500">
              No customers match your search or segment filter.
            </p>
          )}
          {filtered.map((cust) => {
            const count = bookings.filter(
              (b) => b.customerId === cust.id || b.customerPhone === cust.phone
            ).length;
            const active = activeCustomer?.id === cust.id;
            return (
              <button
                key={cust.id}
                type="button"
                onClick={() => setSelectedId(cust.id)}
                className={`rounded-2xl border p-3 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? "border-[#234d8c]/35 bg-[#eef3fb]/90"
                    : "border-slate-100 bg-[#f4f7fb]/60 hover:bg-[#eef3fb]/40"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#06214c] truncate">
                    {cust.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {cust.phone} · {cust.city}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${SEGMENT_PILL_STYLES[cust.segment]}`}
                  >
                    {cust.segment}
                  </span>
                  <p className="mt-1 text-[10.5px] font-medium text-slate-500">
                    {count} booking{count === 1 ? "" : "s"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Customer 360 Tracing Detail */}
      <div className="lg:col-span-7 rounded-[24px] border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(6,33,76,0.045)] flex flex-col gap-5">
        {activeCustomer ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#efe7da] pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
                  <UserCheck className="h-3.5 w-3.5" />
                  Customer
                </span>
                <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#06214c]">
                  {activeCustomer.name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#5a6270]">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-[#c58800]" />
                    {activeCustomer.phone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-[#c58800]" />
                    {activeCustomer.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#c58800]" />
                    {activeCustomer.city}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  disabled={!canEdit}
                  value={activeCustomer.segment}
                  onChange={(e) =>
                    handleSegmentUpdate(
                      activeCustomer,
                      e.target.value as CustomerSegment
                    )
                  }
                  aria-label="Customer segment"
                  className="h-9 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs font-semibold text-[#06214c] outline-none disabled:opacity-60"
                >
                  {SEGMENTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <a
                  href={buildWhatsAppUrl(
                    `Hello ${activeCustomer.name}, greetings from Radha Travel Pune! Let us know how we can help with your upcoming journey.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  Chat
                </a>
              </div>
            </div>

            {/* Staff Trace Notes */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cust-trace-notes"
                className="text-xs font-bold uppercase tracking-wider text-[#5a6270]"
              >
                Staff &amp; Preference Notes
              </label>
              <textarea
                id="cust-trace-notes"
                rows={2}
                disabled={!canEdit}
                key={activeCustomer.id}
                defaultValue={activeCustomer.notes}
                onBlur={(e) => handleNotesBlur(activeCustomer, e.target.value)}
                placeholder="Record preferred vehicles, pickup stops, or follow-up dates..."
                className="w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2] p-3 text-xs text-[#161b22] outline-none focus:border-[#06214c] disabled:opacity-60"
              />
            </div>

            {/* Linked Trip History */}
            <div className="flex flex-col gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5a6270]">
                Booking &amp; Enquiry Timeline ({customerBookings.length})
              </h3>
              {customerBookings.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {customerBookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="rounded-xl border border-[#efe7da] bg-[#faf7f2]/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#06214c]">
                          {bk.bookingCode} · {bk.routeLabel}
                        </p>
                        <p className="text-[11px] text-[#5a6270]">
                          {bk.journeyDate} · {bk.vehicle} · Driver: {bk.driverName}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="rounded-full bg-[#e8f0fc] border border-[#c8dbf7] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1f4987]">
                          {bk.status}
                        </span>
                        <p className="mt-1 font-bold text-[#161b22]">
                          ₹{bk.totalFare.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[#dfd6c7] p-4 text-xs text-[#5a6270]">
                  No trips logged yet for this customer.
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-[#5a6270]">Select a customer to view details.</p>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl bg-white border border-[#dfd6c7] p-5 sm:p-6 shadow-xl flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#06214c]">
                Add Customer Profile
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-8 w-8 rounded-full hover:bg-[#f4eee3] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 text-xs">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newCustomer.name}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, name: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] px-3 outline-none focus:border-[#06214c]"
              />
              <input
                type="tel"
                required
                placeholder="Phone (+91 ...)"
                value={newCustomer.phone}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, phone: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] px-3 outline-none focus:border-[#06214c]"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={newCustomer.email}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, email: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] px-3 outline-none focus:border-[#06214c]"
              />
              <input
                type="text"
                placeholder="City / Pickup Area"
                value={newCustomer.city}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, city: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] px-3 outline-none focus:border-[#06214c]"
              />
              <select
                value={newCustomer.segment}
                onChange={(e) =>
                  setNewCustomer({
                    ...newCustomer,
                    segment: e.target.value as CustomerSegment,
                  })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] px-3 outline-none focus:border-[#06214c]"
              >
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 px-4 rounded-xl border border-[#dfd6c7] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
