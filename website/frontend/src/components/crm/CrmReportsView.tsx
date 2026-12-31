import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Bus,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Download,
  Filter,
  IndianRupee,
  MapPin,
  PhoneCall,
  Printer,
  RotateCcw,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  hasPermission,
  type BookingStatus,
  type CrmBooking,
  type CrmCustomer,
  type CrmRoleId,
  type CustomerSegment,
} from "../../data/crmStore";
import type { TourPackage } from "../../data/packagesData";
import { StyledSelect } from "./StyledSelect";

type ReportTabId =
  | "trip"
  | "date"
  | "bus"
  | "customers"
  | "operations"
  | "ledger";

type DatePreset = "all" | "today" | "month" | "last30" | "custom";

interface BackendOverviewStats {
  totalCustomers: number;
  totalLeads: number;
  totalCalls: number;
  missedToday: number;
  answeredToday: number;
  pendingCallbacks: number;
  messagesSent: number;
  totalInvoices: number;
}

interface CrmReportsViewProps {
  bookings: CrmBooking[];
  customers: CrmCustomer[];
  packages: TourPackage[];
  role: CrmRoleId;
  onAuditExport?: (reportTitle: string, rowCount: number) => void;
}

const REPORT_TABS: {
  id: ReportTabId;
  label: string;
  icon: typeof MapPin;
}[] = [
  { id: "trip", label: "Trip-Wise", icon: MapPin },
  { id: "date", label: "Booking Date-Wise", icon: CalendarDays },
  { id: "bus", label: "Bus / Vehicle-Wise", icon: Bus },
  { id: "customers", label: "Customer Report", icon: Users },
  { id: "operations", label: "Sources & Pickups", icon: BarChart3 },
  { id: "ledger", label: "Full Booking Sheet", icon: Calendar },
];

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");
const ADMIN_KEY = (import.meta.env.VITE_CRM_ADMIN_KEY || "").trim();

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function toLocalYmd(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

interface AggregateRow {
  key: string;
  totalBookings: number;
  confirmed: number;
  enquiry: number;
  cancelled: number;
  passengers: number;
  totalFare: number;
  advancePaid: number;
  balanceDue: number;
  meta: string;
}

function buildGroupReport(
  items: CrmBooking[],
  keyFn: (b: CrmBooking) => string,
  metaFn: (group: CrmBooking[]) => string
): AggregateRow[] {
  const map = new Map<string, CrmBooking[]>();
  for (const b of items) {
    const k = keyFn(b).trim() || "Unspecified";
    const list = map.get(k);
    if (list) list.push(b);
    else map.set(k, [b]);
  }

  const rows: AggregateRow[] = [];
  for (const [key, group] of map.entries()) {
    let confirmed = 0;
    let enquiry = 0;
    let cancelled = 0;
    let passengers = 0;
    let totalFare = 0;
    let advancePaid = 0;

    for (const b of group) {
      if (b.status === "Confirmed") confirmed += 1;
      else if (b.status === "Cancelled") cancelled += 1;
      else enquiry += 1;

      passengers += Number(b.passengers) || 0;
      if (b.status !== "Cancelled") {
        totalFare += Number(b.totalFare) || 0;
        advancePaid += Number(b.advancePaid) || 0;
      }
    }

    rows.push({
      key,
      totalBookings: group.length,
      confirmed,
      enquiry,
      cancelled,
      passengers,
      totalFare,
      advancePaid,
      balanceDue: Math.max(0, totalFare - advancePaid),
      meta: metaFn(group),
    });
  }

  return rows;
}

export function CrmReportsView({
  bookings,
  customers,
  packages,
  role,
  onAuditExport,
}: CrmReportsViewProps) {
  const canExport =
    hasPermission(role, "reports", "manage") || role === "super_admin";

  const [activeReport, setActiveReport] = useState<ReportTabId>("trip");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | BookingStatus>("All");
  const [tripFilter, setTripFilter] = useState<string>("All");
  const [busFilter, setBusFilter] = useState<string>("All");
  const [segmentFilter, setSegmentFilter] = useState<"All" | CustomerSegment>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [dateSortAsc, setDateSortAsc] = useState(false);
  const [backendOverview, setBackendOverview] =
    useState<BackendOverviewStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const headers: Record<string, string> = {};
        if (ADMIN_KEY) headers["x-admin-key"] = ADMIN_KEY;
        const res = await fetch(`${API_BASE}/api/crm/overview`, { headers });
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          stats?: BackendOverviewStats;
        };
        if (!cancelled && data.ok && data.stats) {
          setBackendOverview(data.stats);
        }
      } catch {
        // Optional live backend metrics
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tripOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of packages) set.add(p.title);
    for (const b of bookings) if (b.routeLabel) set.add(b.routeLabel);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [packages, bookings]);

  const busOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) if (b.vehicle) set.add(b.vehicle);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bookings]);

  const effectiveDateBounds = useMemo(() => {
    const today = toLocalYmd();
    if (datePreset === "today") return { from: today, to: today };
    if (datePreset === "month") {
      return { from: `${today.slice(0, 7)}-01`, to: `${today.slice(0, 7)}-31` };
    }
    if (datePreset === "last30") {
      const start = new Date();
      start.setDate(start.getDate() - 30);
      return { from: toLocalYmd(start), to: today };
    }
    if (datePreset === "custom") return { from: dateFrom, to: dateTo };
    return { from: "", to: "" };
  }, [datePreset, dateFrom, dateTo]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const { from, to } = effectiveDateBounds;

    return bookings.filter((b) => {
      if (statusFilter !== "All" && b.status !== statusFilter) return false;
      if (tripFilter !== "All" && b.routeLabel !== tripFilter) return false;
      if (busFilter !== "All" && b.vehicle !== busFilter) return false;

      const jDate = (b.journeyDate || "").slice(0, 10);
      if (from && (!jDate || jDate < from)) return false;
      if (to && (!jDate || jDate > to)) return false;

      if (q) {
        const hay = [
          b.bookingCode,
          b.customerName,
          b.customerPhone,
          b.customerEmail || "",
          b.routeLabel,
          b.vehicle,
          b.pickupPoint,
          b.driverName,
          b.source,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    bookings,
    effectiveDateBounds,
    statusFilter,
    tripFilter,
    busFilter,
    searchQuery,
  ]);

  // Top KPI Metrics
  const kpis = useMemo(() => {
    let confirmedCount = 0;
    let enquiryCount = 0;
    let cancelledCount = 0;
    let totalPax = 0;
    let grossRevenue = 0;
    let advanceCollected = 0;
    const uniquePhones = new Set<string>();

    for (const b of filteredBookings) {
      if (b.status === "Confirmed") confirmedCount += 1;
      else if (b.status === "Cancelled") cancelledCount += 1;
      else enquiryCount += 1;

      if (b.customerPhone) uniquePhones.add(b.customerPhone);
      if (b.status !== "Cancelled") {
        totalPax += Number(b.passengers) || 0;
        grossRevenue += Number(b.totalFare) || 0;
        advanceCollected += Number(b.advancePaid) || 0;
      }
    }

    return {
      totalBookings: filteredBookings.length,
      confirmedCount,
      enquiryCount,
      cancelledCount,
      totalPax,
      grossRevenue,
      advanceCollected,
      balancePending: Math.max(0, grossRevenue - advanceCollected),
      uniqueCustomers: uniquePhones.size,
      totalCustomerProfiles: customers.length,
    };
  }, [filteredBookings, customers.length]);

  // 1. Trip-wise Report
  const tripReport = useMemo(() => {
    const rows = buildGroupReport(
      filteredBookings,
      (b) => b.routeLabel || `${b.fromCity} → ${b.toCity}`,
      (group) => {
        const buses = Array.from(
          new Set(group.map((g) => g.vehicle).filter(Boolean))
        );
        return buses.slice(0, 2).join(", ") + (buses.length > 2 ? ` +${buses.length - 2}` : "");
      }
    );
    return rows.sort((a, b) => b.totalBookings - a.totalBookings || b.totalFare - a.totalFare);
  }, [filteredBookings]);

  // 2. Booking Date-wise Report
  const dateReport = useMemo(() => {
    const rows = buildGroupReport(
      filteredBookings,
      (b) => (b.journeyDate || "").slice(0, 10) || "Date TBD",
      (group) => {
        const routes = Array.from(
          new Set(group.map((g) => g.routeLabel).filter(Boolean))
        );
        return routes.slice(0, 2).join(" · ") + (routes.length > 2 ? ` +${routes.length - 2}` : "");
      }
    );
    return rows.sort((a, b) => {
      if (a.key === "Date TBD") return 1;
      if (b.key === "Date TBD") return -1;
      return dateSortAsc
        ? a.key.localeCompare(b.key)
        : b.key.localeCompare(a.key);
    });
  }, [filteredBookings, dateSortAsc]);

  // 3. Bus / Vehicle-wise Report
  const busReport = useMemo(() => {
    const rows = buildGroupReport(
      filteredBookings,
      (b) => b.vehicle || "Pending Vehicle Selection",
      (group) => {
        const drivers = Array.from(
          new Set(
            group
              .map((g) => g.driverName)
              .filter((d) => d && d !== "Unassigned")
          )
        );
        return drivers.length > 0 ? `Drivers: ${drivers.join(", ")}` : "Driver unassigned";
      }
    );
    return rows.sort((a, b) => b.totalBookings - a.totalBookings || b.passengers - a.passengers);
  }, [filteredBookings]);

  // 4. Customer Report (combining CRM Customer profiles + filtered Booking aggregates)
  const customerReport = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const byCustomer = new Map<string, CrmBooking[]>();
    const normalize = (p: string) => p.replace(/\D/g, "").slice(-10);

    for (const b of filteredBookings) {
      const k = b.customerId || normalize(b.customerPhone) || b.customerName;
      const list = byCustomer.get(k);
      if (list) list.push(b);
      else byCustomer.set(k, [b]);
    }

    const rows = customers
      .filter((c) => {
        if (segmentFilter !== "All" && c.segment !== segmentFilter) return false;
        if (q) {
          const hay = [c.name, c.phone, c.email, c.city, c.segment]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((c) => {
        const matched = [
          ...(byCustomer.get(c.id) ?? []),
          ...(c.phone ? byCustomer.get(normalize(c.phone)) ?? [] : []),
        ];
        const uniqueMatched = Array.from(
          new Map(matched.map((m) => [m.id, m])).values()
        );
        const nonCancelled = uniqueMatched.filter(
          (m) => m.status !== "Cancelled"
        );
        const totalFare = nonCancelled.reduce(
          (s, m) => s + (Number(m.totalFare) || 0),
          0
        );
        const advancePaid = nonCancelled.reduce(
          (s, m) => s + (Number(m.advancePaid) || 0),
          0
        );
        const totalPax = nonCancelled.reduce(
          (s, m) => s + (Number(m.passengers) || 0),
          0
        );
        const confirmedCount = uniqueMatched.filter(
          (m) => m.status === "Confirmed"
        ).length;
        const lastTripDate =
          uniqueMatched
            .map((m) => m.journeyDate)
            .filter(Boolean)
            .sort()
            .pop() || c.lastActivityAt.slice(0, 10);

        return {
          customer: c,
          tripsCount: uniqueMatched.length,
          confirmedCount,
          totalPax,
          totalFare,
          advancePaid,
          balanceDue: Math.max(0, totalFare - advancePaid),
          lastTripDate,
        };
      });

    // If filters narrow bookings, prioritize active customers in result
    const hasBookingFilters =
      datePreset !== "all" ||
      statusFilter !== "All" ||
      tripFilter !== "All" ||
      busFilter !== "All";
    const visible = hasBookingFilters
      ? rows.filter((r) => r.tripsCount > 0)
      : rows;

    return visible.sort(
      (a, b) =>
        b.totalFare - a.totalFare ||
        b.tripsCount - a.tripsCount ||
        a.customer.name.localeCompare(b.customer.name)
    );
  }, [
    customers,
    filteredBookings,
    segmentFilter,
    searchQuery,
    datePreset,
    statusFilter,
    tripFilter,
    busFilter,
  ]);

  // 5. Source & Pickup Reports
  const sourceReport = useMemo(
    () =>
      buildGroupReport(
        filteredBookings,
        (b) => b.source || "Website Form",
        (g) =>
          `${Math.round(
            (g.filter((x) => x.status === "Confirmed").length /
              Math.max(1, g.length)) *
              100
          )}% confirmed`
      ).sort((a, b) => b.totalBookings - a.totalBookings),
    [filteredBookings]
  );

  const pickupReport = useMemo(
    () =>
      buildGroupReport(
        filteredBookings,
        (b) => b.pickupPoint || "Pickup TBD",
        (g) =>
          Array.from(new Set(g.map((x) => x.routeLabel).filter(Boolean)))
            .slice(0, 2)
            .join(", ")
      ).sort((a, b) => b.passengers - a.passengers || b.totalBookings - a.totalBookings),
    [filteredBookings]
  );

  const resetAllFilters = () => {
    setDatePreset("all");
    setDateFrom("");
    setDateTo("");
    setStatusFilter("All");
    setTripFilter("All");
    setBusFilter("All");
    setSegmentFilter("All");
    setSearchQuery("");
  };

  const handleExportCurrentReport = () => {
    const stamp = toLocalYmd();
    if (activeReport === "trip") {
      downloadCsvFile(
        `radha-trip-wise-report-${stamp}.csv`,
        [
          "Trip / Package",
          "Total Bookings",
          "Confirmed",
          "Enquiry",
          "Cancelled",
          "Passengers",
          "Gross Fare (INR)",
          "Advance Paid (INR)",
          "Balance Due (INR)",
          "Vehicles Used",
        ],
        tripReport.map((r) => [
          r.key,
          r.totalBookings,
          r.confirmed,
          r.enquiry,
          r.cancelled,
          r.passengers,
          r.totalFare,
          r.advancePaid,
          r.balanceDue,
          r.meta,
        ])
      );
      onAuditExport?.("Trip-Wise Report", tripReport.length);
      return;
    }

    if (activeReport === "date") {
      downloadCsvFile(
        `radha-date-wise-report-${stamp}.csv`,
        [
          "Journey Date",
          "Total Trips",
          "Confirmed",
          "Enquiry",
          "Cancelled",
          "Passengers",
          "Gross Fare (INR)",
          "Advance Paid (INR)",
          "Balance Due (INR)",
          "Routes",
        ],
        dateReport.map((r) => [
          r.key,
          r.totalBookings,
          r.confirmed,
          r.enquiry,
          r.cancelled,
          r.passengers,
          r.totalFare,
          r.advancePaid,
          r.balanceDue,
          r.meta,
        ])
      );
      onAuditExport?.("Booking Date-Wise Report", dateReport.length);
      return;
    }

    if (activeReport === "bus") {
      downloadCsvFile(
        `radha-bus-wise-report-${stamp}.csv`,
        [
          "Bus / Vehicle",
          "Total Trips",
          "Confirmed",
          "Enquiry",
          "Cancelled",
          "Passengers",
          "Gross Fare (INR)",
          "Advance Paid (INR)",
          "Balance Due (INR)",
          "Drivers",
        ],
        busReport.map((r) => [
          r.key,
          r.totalBookings,
          r.confirmed,
          r.enquiry,
          r.cancelled,
          r.passengers,
          r.totalFare,
          r.advancePaid,
          r.balanceDue,
          r.meta,
        ])
      );
      onAuditExport?.("Bus / Vehicle-Wise Report", busReport.length);
      return;
    }

    if (activeReport === "customers") {
      downloadCsvFile(
        `radha-customers-report-${stamp}.csv`,
        [
          "Customer Name",
          "Phone",
          "Email",
          "City",
          "Segment",
          "Bookings Count",
          "Confirmed",
          "Passengers",
          "Total Spend (INR)",
          "Advance Paid (INR)",
          "Balance Due (INR)",
          "Last Activity / Trip",
        ],
        customerReport.map((r) => [
          r.customer.name,
          r.customer.phone,
          r.customer.email,
          r.customer.city,
          r.customer.segment,
          r.tripsCount,
          r.confirmedCount,
          r.totalPax,
          r.totalFare,
          r.advancePaid,
          r.balanceDue,
          r.lastTripDate,
        ])
      );
      onAuditExport?.("Customer Report", customerReport.length);
      return;
    }

    if (activeReport === "operations") {
      downloadCsvFile(
        `radha-sources-pickups-report-${stamp}.csv`,
        [
          "Report Group",
          "Category / Point",
          "Bookings",
          "Confirmed",
          "Enquiry",
          "Passengers",
          "Gross Fare (INR)",
          "Notes",
        ],
        [
          ...sourceReport.map((r) => [
            "Booking Source",
            r.key,
            r.totalBookings,
            r.confirmed,
            r.enquiry,
            r.passengers,
            r.totalFare,
            r.meta,
          ]),
          ...pickupReport.map((r) => [
            "Pickup Point",
            r.key,
            r.totalBookings,
            r.confirmed,
            r.enquiry,
            r.passengers,
            r.totalFare,
            r.meta,
          ]),
        ]
      );
      onAuditExport?.(
        "Sources & Pickups Report",
        sourceReport.length + pickupReport.length
      );
      return;
    }

    downloadCsvFile(
      `radha-full-booking-sheet-${stamp}.csv`,
      [
        "Booking Code",
        "Journey Date",
        "Return Date",
        "Customer",
        "Phone",
        "Email",
        "Trip / Package",
        "Bus / Vehicle",
        "Pickup Point",
        "Driver",
        "Passengers",
        "Total Fare (INR)",
        "Advance Paid (INR)",
        "Balance Due (INR)",
        "Status",
        "Source",
      ],
      filteredBookings.map((b) => [
        b.bookingCode,
        b.journeyDate,
        b.returnDate || "",
        b.customerName,
        b.customerPhone,
        b.customerEmail || "",
        b.routeLabel,
        b.vehicle,
        b.pickupPoint,
        b.driverName,
        b.passengers,
        b.totalFare,
        b.advancePaid,
        Math.max(0, (Number(b.totalFare) || 0) - (Number(b.advancePaid) || 0)),
        b.status,
        b.source,
      ])
    );
    onAuditExport?.("Full Booking Sheet", filteredBookings.length);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Filter & Export Controls */}
      <div className="rounded-2xl border border-slate-200/85 bg-white p-4 sm:p-5 shadow-2xs flex flex-col gap-3.5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#06214c]">
            <Filter className="h-4 w-4 text-[#c58800]" />
            <span>Report Filters</span>
            <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#8c5d00]">
              {filteredBookings.length} of {bookings.length} Bookings
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetAllFilters}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:border-[#06214c] text-xs font-semibold text-[#06214c] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="h-3.5 w-3.5 text-[#c58800]" />
              <span>Print</span>
            </button>

            {canExport && (
              <button
                type="button"
                onClick={handleExportCurrentReport}
                className="h-9 px-4 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-[#f5b700]" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, code, phone..."
              className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#06214c] outline-none"
            />
          </div>

          <StyledSelect
            value={datePreset}
            onChange={(val) => setDatePreset(val as DatePreset)}
            ariaLabel="Date range preset"
            options={[
              { value: "all", label: "All Dates" },
              { value: "today", label: "Today's Trips" },
              { value: "month", label: "This Month" },
              { value: "last30", label: "Last 30 Days" },
              { value: "custom", label: "Custom Date Range" },
            ]}
            triggerClassName="h-9.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
          />

          <StyledSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as "All" | BookingStatus)}
            ariaLabel="Booking status filter"
            options={[
              { value: "All", label: "All Statuses" },
              ...BOOKING_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
            triggerClassName="h-9.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
          />

          <StyledSelect
            value={tripFilter}
            onChange={setTripFilter}
            ariaLabel="Trip filter"
            options={[
              { value: "All", label: "All Trips / Packages" },
              ...tripOptions.map((t) => ({ value: t, label: t })),
            ]}
            triggerClassName="h-9.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
          />

          <StyledSelect
            value={busFilter}
            onChange={setBusFilter}
            ariaLabel="Bus or vehicle filter"
            options={[
              { value: "All", label: "All Buses / Vehicles" },
              ...busOptions.map((v) => ({ value: v, label: v })),
            ]}
            triggerClassName="h-9.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
          />
        </div>

        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span>From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span>To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800"
              />
            </label>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Bookings</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#06214c]">
            {kpis.totalBookings}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {kpis.confirmedCount} Confirmed · {kpis.enquiryCount} Enquiry
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Total Passengers</span>
            <Users className="h-4 w-4 text-[#234d8c]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#06214c]">
            {kpis.totalPax}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Active seats booked
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Gross Billing</span>
            <IndianRupee className="h-4 w-4 text-[#c58800]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#06214c]">
            {formatInr(kpis.grossRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Excludes cancelled
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Advance Collected</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-emerald-700">
            {formatInr(kpis.advanceCollected)}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-700 font-medium">
            Pending: {formatInr(kpis.balancePending)}
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Customers</span>
            <Users className="h-4 w-4 text-[#c58800]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#06214c]">
            {kpis.totalCustomerProfiles}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {kpis.uniqueCustomers} active in filter
          </p>
        </div>
      </div>

      {/* Report Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 print:hidden">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={`h-9.5 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? "bg-[#06214c] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-[#06214c]/40 hover:text-[#06214c]"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  active ? "text-[#f5b700]" : "text-slate-400"
                }`}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Report Table */}
      {(activeReport === "trip" ||
        activeReport === "date" ||
        activeReport === "bus") && (
        <div className="rounded-2xl border border-slate-200/85 bg-white shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#06214c]">
              {activeReport === "trip"
                ? "Trip / Package-Wise Breakdown"
                : activeReport === "date"
                  ? "Booking Journey Date-Wise Breakdown"
                  : "Bus / Vehicle-Wise Breakdown"}
            </h3>

            {activeReport === "date" && (
              <button
                type="button"
                onClick={() => setDateSortAsc((p) => !p)}
                className="text-xs font-semibold text-[#234d8c] hover:underline cursor-pointer"
              >
                Sort: {dateSortAsc ? "Oldest First ↑" : "Newest First ↓"}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3 px-4 font-bold">
                    {activeReport === "trip"
                      ? "Trip / Package"
                      : activeReport === "date"
                        ? "Journey Date"
                        : "Bus / Vehicle"}
                  </th>
                  <th className="py-3 px-3 font-bold text-right">Bookings</th>
                  <th className="py-3 px-3 font-bold text-right">Confirmed</th>
                  <th className="py-3 px-3 font-bold text-right">Enquiry</th>
                  <th className="py-3 px-3 font-bold text-right">Pax</th>
                  <th className="py-3 px-3 font-bold text-right">Gross Fare</th>
                  <th className="py-3 px-3 font-bold text-right">Advance</th>
                  <th className="py-3 px-4 font-bold text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeReport === "trip"
                  ? tripReport
                  : activeReport === "date"
                    ? dateReport
                    : busReport
                ).length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-slate-400"
                    >
                      No bookings match the selected filters.
                    </td>
                  </tr>
                ) : (
                  (activeReport === "trip"
                    ? tripReport
                    : activeReport === "date"
                      ? dateReport
                      : busReport
                  ).map((row) => (
                    <tr key={row.key} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#06214c]">
                          {row.key}
                        </div>
                        {row.meta && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {row.meta}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-800">
                        {row.totalBookings}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                        {row.confirmed}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-amber-700">
                        {row.enquiry}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-700">
                        {row.passengers}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#06214c]">
                        {formatInr(row.totalFare)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                        {formatInr(row.advancePaid)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-700">
                        {formatInr(row.balanceDue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer-Wise Report */}
      {activeReport === "customers" && (
        <div className="rounded-2xl border border-slate-200/85 bg-white shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <h3 className="text-sm font-bold text-[#06214c]">
              Customer Report ({customerReport.length})
            </h3>
            <div className="w-48 print:hidden">
              <StyledSelect
                value={segmentFilter}
                onChange={(val) =>
                  setSegmentFilter(val as "All" | CustomerSegment)
                }
                ariaLabel="Customer segment filter"
                options={[
                  { value: "All", label: "All Segments" },
                  { value: "VIP Family", label: "VIP Family" },
                  { value: "Corporate", label: "Corporate" },
                  { value: "Pilgrim Group", label: "Pilgrim Group" },
                  { value: "First-Time", label: "First-Time" },
                ]}
                triggerClassName="h-8.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3 px-4 font-bold">Customer</th>
                  <th className="py-3 px-3 font-bold">Segment / City</th>
                  <th className="py-3 px-3 font-bold text-right">Trips</th>
                  <th className="py-3 px-3 font-bold text-right">Pax</th>
                  <th className="py-3 px-3 font-bold text-right">Total Spend</th>
                  <th className="py-3 px-3 font-bold text-right">Paid</th>
                  <th className="py-3 px-3 font-bold text-right">Balance</th>
                  <th className="py-3 px-4 font-bold text-right">Last Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerReport.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-slate-400"
                    >
                      No customers match your current filter.
                    </td>
                  </tr>
                ) : (
                  customerReport.map((row) => (
                    <tr key={row.customer.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#06214c]">
                          {row.customer.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {row.customer.phone}
                          {row.customer.email && row.customer.email !== "—"
                            ? ` · ${row.customer.email}`
                            : ""}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex rounded-full bg-[#fef7dc] border border-[#f5b700]/50 px-2 py-0.5 text-[10.5px] font-semibold text-[#8c5d00]">
                          {row.customer.segment}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {row.customer.city}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-800">
                        {row.tripsCount}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-700">
                        {row.totalPax}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#06214c]">
                        {formatInr(row.totalFare)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                        {formatInr(row.advancePaid)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-rose-700">
                        {formatInr(row.balanceDue)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                        {row.lastTripDate}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sources, Pickups & Backend Operational Summary */}
      {activeReport === "operations" && (
        <div className="flex flex-col gap-4">
          {backendOverview && (
            <div className="rounded-2xl border border-[#dfd6c7] bg-[#faf7f2] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#06214c] mb-3">
                <PhoneCall className="h-4 w-4 text-[#c58800]" />
                <span>Live Server &amp; Telephony Operations Summary</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <span className="text-slate-500 block">Calls Logged</span>
                  <strong className="text-base text-[#06214c]">
                    {backendOverview.totalCalls}
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Pending Callback: {backendOverview.pendingCallbacks}
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <span className="text-slate-500 block">WhatsApp Dispatched</span>
                  <strong className="text-base text-emerald-700">
                    {backendOverview.messagesSent}
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Queued &amp; Sent
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <span className="text-slate-500 block">CRM Leads (DB)</span>
                  <strong className="text-base text-[#06214c]">
                    {backendOverview.totalLeads}
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Customers: {backendOverview.totalCustomers}
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <span className="text-slate-500 block">E-Bills Issued</span>
                  <strong className="text-base text-[#06214c]">
                    {backendOverview.totalInvoices}
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Zero-storage PDF bills
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200/85 bg-white shadow-2xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-[#06214c]">
                  Booking Source Breakdown
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <th className="py-2.5 px-4 font-bold">Source</th>
                      <th className="py-2.5 px-3 font-bold text-right">Total</th>
                      <th className="py-2.5 px-3 font-bold text-right">Confirmed</th>
                      <th className="py-2.5 px-4 font-bold text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sourceReport.map((r) => (
                      <tr key={r.key} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#06214c]">{r.key}</div>
                          <div className="text-[11px] text-slate-500">{r.meta}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold">{r.totalBookings}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">{r.confirmed}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#06214c]">{formatInr(r.totalFare)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/85 bg-white shadow-2xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-[#06214c]">
                  Pickup Point Boarding Report
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <th className="py-2.5 px-4 font-bold">Pickup Point</th>
                      <th className="py-2.5 px-3 font-bold text-right">Bookings</th>
                      <th className="py-2.5 px-3 font-bold text-right">Pax</th>
                      <th className="py-2.5 px-4 font-bold text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pickupReport.map((r) => (
                      <tr key={r.key} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#06214c]">{r.key}</div>
                          {r.meta && <div className="text-[11px] text-slate-500">{r.meta}</div>}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold">{r.totalBookings}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-700">{r.passengers}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#06214c]">{formatInr(r.totalFare)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Filtered Booking Ledger Sheet */}
      {activeReport === "ledger" && (
        <div className="rounded-2xl border border-slate-200/85 bg-white shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#06214c]">
              Full Booking Ledger ({filteredBookings.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-3 px-4 font-bold">Code / Date</th>
                  <th className="py-3 px-3 font-bold">Customer</th>
                  <th className="py-3 px-3 font-bold">Trip / Pickup</th>
                  <th className="py-3 px-3 font-bold">Bus / Vehicle</th>
                  <th className="py-3 px-3 font-bold text-right">Pax</th>
                  <th className="py-3 px-3 font-bold text-right">Fare</th>
                  <th className="py-3 px-3 font-bold text-right">Paid</th>
                  <th className="py-3 px-4 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-slate-400"
                    >
                      No bookings match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#06214c]">{b.bookingCode}</div>
                        <div className="text-[11px] text-slate-500">{b.journeyDate || "TBD"}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{b.customerName}</div>
                        <div className="text-[11px] text-slate-500">{b.customerPhone}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{b.routeLabel}</div>
                        <div className="text-[11px] text-slate-500">{b.pickupPoint}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{b.vehicle}</div>
                        <div className="text-[11px] text-slate-500">{b.source}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">{b.passengers}</td>
                      <td className="py-3 px-3 text-right font-semibold text-[#06214c]">{formatInr(b.totalFare)}</td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700">{formatInr(b.advancePaid)}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                            b.status === "Confirmed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : b.status === "Cancelled"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
