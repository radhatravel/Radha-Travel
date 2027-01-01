import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarCheck,
  IndianRupee,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  ROLE_META,
  hasPermission,
  type CrmAuditLog,
  type CrmBooking,
  type CrmCustomer,
  type CrmModule,
  type CrmRoleId,
} from "../../data/crmStore";
import type { TourPackage } from "../../data/packagesData";
import {
  fetchGooglePlaceReviews,
  type GooglePlaceSummaryData,
  type PublicReview,
} from "../../data/reviewSystemStore";

interface CrmDashboardViewProps {
  role: CrmRoleId;
  packages: TourPackage[];
  bookings: CrmBooking[];
  customers: CrmCustomer[];
  reviews: PublicReview[];
  auditLogs: CrmAuditLog[];
  onNavigateTab: (tab: CrmModule) => void;
}

export function CrmDashboardView({
  role,
  packages,
  bookings,
  customers,
  reviews,
  auditLogs,
  onNavigateTab,
}: CrmDashboardViewProps) {
  const [googlePlace, setGooglePlace] = useState<GooglePlaceSummaryData | null>(
    null
  );

  useEffect(() => {
    let active = true;
    fetchGooglePlaceReviews().then((data) => {
      if (active && data?.ok) {
        setGooglePlace(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const canViewAudit = hasPermission(role, "audit", "view");
  const canViewBookings = hasPermission(role, "bookings", "view");
  const publishedPkgCount = packages.filter((p) => p.publishedOnGrid).length;
  const activeBookings = bookings.filter(
    (b) => b.status !== "Cancelled"
  );
  const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalFare, 0);
  const totalAdvance = activeBookings.reduce(
    (sum, b) => sum + b.advancePaid,
    0
  );
  const avgRating =
    googlePlace?.rating && googlePlace.rating > 0
      ? googlePlace.rating.toFixed(1)
      : reviews.length > 0
        ? (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1)
        : "5.0";
  const displayReviewCount =
    googlePlace?.userRatingCount && googlePlace.userRatingCount > 0
      ? googlePlace.userRatingCount
      : reviews.length;

  const kpis = [
    {
      label: "Packages",
      value: `${publishedPkgCount} / ${packages.length}`,
      sub: "Live tours published",
      icon: MapPin,
      tab: "packages" as CrmModule,
    },
    {
      label: "Bookings",
      value: `${activeBookings.length}`,
      sub: `₹${totalAdvance.toLocaleString("en-IN")} advance collected`,
      icon: CalendarCheck,
      tab: "bookings" as CrmModule,
    },
    {
      label: "Customers",
      value: `${customers.length}`,
      sub: `₹${totalRevenue.toLocaleString("en-IN")} total fare`,
      icon: Users,
      tab: "customers" as CrmModule,
    },
    {
      label: "Reviews",
      value: `${displayReviewCount} · ${avgRating}/5`,
      sub: googlePlace?.ok
        ? `Live Google · ${auditLogs.length} audit logs`
        : canViewAudit
          ? `${auditLogs.length} audit logs`
          : "Customer feedback",
      icon: MessageSquareText,
      tab: "reviews" as CrmModule,
    },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* KPI Cards — Clean 2x2 (1/2) app grid on mobile, 4-column strip on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const isGoldAccent = idx % 2 === 1;
          const canNavigate = hasPermission(role, kpi.tab, "view");
          return (
            <button
              key={kpi.label}
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && onNavigateTab(kpi.tab)}
              className={`group rounded-[22px] border border-slate-200/80 bg-white p-4 sm:p-5 text-left shadow-[0_2px_12px_rgba(6,33,76,0.035)] transition-all duration-200 flex flex-col justify-between gap-3 sm:gap-3.5 min-w-0 ${
                canNavigate
                  ? "hover:border-[#06214c]/35 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(6,33,76,0.08)] active:scale-[0.985] cursor-pointer"
                  : "opacity-90 cursor-default"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    isGoldAccent
                      ? "bg-[#fef7dc] text-[#b47b00]"
                      : "bg-[#06214c]/8 text-[#06214c]"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-[#06214c] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                  {kpi.label}
                </p>
                <p className="mt-0.5 font-display text-[22px] sm:text-[28px] font-bold text-[#06214c] leading-none tracking-tight tabular-nums truncate">
                  {kpi.value}
                </p>
              </div>

              <p className="flex items-center gap-1.5 text-[10.5px] sm:text-xs font-medium text-slate-500 min-w-0">
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    isGoldAccent ? "bg-[#f5b700]" : "bg-[#06214c]"
                  }`}
                />
                <span className="truncate">{kpi.sub}</span>
              </p>
            </button>
          );
        })}
      </div>

      {/* Booking Stage Funnel + Latest Bookings & Enquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <div className="lg:col-span-5 rounded-[24px] border border-slate-200/80 bg-white p-4 sm:p-6 shadow-[0_6px_24px_rgba(6,33,76,0.04)] flex flex-col gap-3.5 sm:gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#06214c] flex items-center gap-2">
              <IndianRupee className="h-4.5 w-4.5 text-[#c58800]" />
              Booking Stage Funnel
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("bookings")}
              className="text-xs font-semibold text-[#06214c] hover:underline cursor-pointer"
            >
              Manage Bookings →
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {BOOKING_STATUSES.map((status) => {
              const count = bookings.filter((b) => b.status === status).length;
              const pct =
                bookings.length > 0
                  ? Math.round((count / bookings.length) * 100)
                  : 0;
              return (
                <div key={status} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                    <span>{status}</span>
                    <span className="font-semibold tabular-nums text-[#06214c]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#eef3fb] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#234d8c] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Bookings & Website Enquiries */}
        <div className="lg:col-span-7 rounded-[24px] border border-slate-200/80 bg-white overflow-hidden shadow-[0_6px_24px_rgba(6,33,76,0.04)]">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#06214c]">
              Latest Bookings &amp; Enquiries
            </h2>
            {canViewBookings && (
              <button
                type="button"
                onClick={() => onNavigateTab("bookings")}
                className="text-xs font-semibold text-[#06214c] hover:underline cursor-pointer shrink-0"
              >
                Full Pipeline →
              </button>
            )}
          </div>

          {/* Mobile Compact Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {bookings.slice(0, 5).map((bk) => (
              <div key={bk.id} className="p-4 flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11.5px] font-semibold text-[#06214c]">
                    {bk.bookingCode}
                  </span>
                  <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-2.5 py-0.5 text-[10.5px] font-bold text-[#06214c]">
                    {bk.status}
                  </span>
                </div>
                <p className="font-semibold text-[#06214c]">
                  {bk.customerName} ·{" "}
                  <span className="font-mono text-[11px] font-normal text-slate-500">
                    {bk.customerPhone}
                  </span>
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate font-medium text-[#06214c]">
                    {bk.routeLabel} ({bk.vehicle})
                  </span>
                  <span className="shrink-0 font-mono text-[10.5px] text-slate-400">
                    {bk.journeyDate}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f7fb] border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Route &amp; Vehicle</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.slice(0, 5).map((bk) => (
                  <tr key={bk.id} className="hover:bg-[#f4f7fb]/60">
                    <td className="px-4 py-2.5 font-mono text-[11.5px] font-semibold text-[#06214c] whitespace-nowrap">
                      {bk.bookingCode}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[#06214c]">{bk.customerName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{bk.customerPhone}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#06214c]">{bk.routeLabel}</p>
                      <p className="text-[11px] text-slate-500">{bk.vehicle}</p>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {bk.journeyDate}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-2.5 py-0.5 text-[11px] font-bold text-[#06214c]">
                        {bk.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Audit Trail — Strictly visible only to users with Audit permission */}
      {canViewAudit && (
        <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 sm:p-6 shadow-[0_6px_24px_rgba(6,33,76,0.04)] flex flex-col gap-3.5 sm:gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#06214c] flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-[#c58800]" />
              Recent System Audit Trail
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("audit")}
              className="text-xs font-semibold text-[#06214c] hover:underline cursor-pointer shrink-0"
            >
              Full Audit Log →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
            {auditLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-slate-200/70 bg-[#f8fafd] p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
                    <span className="font-mono text-[11px] font-semibold tracking-tight text-[#06214c]">
                      {log.action}
                    </span>
                    <span className="rounded-full bg-[#fef7dc] px-2 py-0.5 text-[10px] font-semibold text-[#06214c]">
                      {log.module}
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] text-slate-400">
                    {new Date(log.timestamp).toLocaleString("en-IN", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{log.details}</p>
                <p className="text-[10.5px] font-medium text-slate-500">
                  By {log.actorName} ({ROLE_META[log.actorRole]?.label ?? log.actorRole})
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
