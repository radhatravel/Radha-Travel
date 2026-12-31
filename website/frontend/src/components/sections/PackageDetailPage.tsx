import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import type { TourPackage } from "../../data/packagesData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

interface PackageDetailPageProps {
  pkg: TourPackage;
  onBack: () => void;
}

/**
 * Dedicated SEO/GEO-optimized Package Detail Page displaying full itinerary,
 * route stops, pricing tiers, travel benefits, guidelines, and tour contact numbers.
 */
export function PackageDetailPage({ pkg, onBack }: PackageDetailPageProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title = pkg.seoTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute("content", pkg.seoDescription);
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, [pkg]);

  return (
    <article
      aria-label={pkg.title}
      className="min-h-[calc(100vh-4rem)] w-full pb-12 sm:pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-5 sm:gap-9">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer transition-colors hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Packages
          </motion.button>

          <span className="inline-flex items-center rounded-full bg-[var(--brand-teal)] px-3.5 py-1 text-xs font-semibold tracking-wide text-white">
            {pkg.category} Package
          </span>
        </div>

        {/* Full-Width Location Hero Banner */}
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="relative overflow-hidden w-full min-h-[250px] sm:min-h-[360px] lg:min-h-[400px] rounded-[20px] sm:rounded-[30px] bg-[#161b22] p-5 sm:p-10 flex flex-col justify-end shadow-[0_24px_60px_rgba(22,27,34,0.16)]"
        >
          <img
            src={pkg.image}
            alt={`${pkg.locationName} tour destination`}
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#11161d]/90 via-[#11161d]/40 to-[#11161d]/20" />

          <div className="relative z-10 max-w-3xl flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-200">
              Radha Travels · {pkg.fromCity} Departure
            </p>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-white leading-tight">
              {pkg.title}
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              {pkg.slogan}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white">
                <Calendar className="h-3.5 w-3.5 text-amber-300" />
                {pkg.duration}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white">
                <Bus className="h-3.5 w-3.5 text-amber-300" />
                {pkg.vehicle}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--skeleton-accent)] px-3.5 py-1.5 text-xs font-bold text-white">
                {pkg.priceLabel}
              </span>
            </div>
          </div>
        </motion.header>

        {/* Main 12-Column Detail Content + Sticky Booking Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Main Content */}
          <div className="lg:col-span-8 min-w-0 flex flex-col gap-6 sm:gap-8">
            {/* Route & Pickup Points */}
            <section
              aria-label="Route and pickup points"
              className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-white p-4 sm:p-7 flex flex-col gap-4 sm:gap-5"
            >
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#161b22]">
                  Route &amp; Destinations Covered
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#5a6270]">
                  {pkg.seoDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pkg.routeStops.map((stop, idx) => (
                  <div key={`${stop}-${idx}`} className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd6c7] bg-[#faf7f2] px-3 py-1.5 text-xs font-semibold text-[#161b22]">
                      <MapPin className="h-3 w-3 text-[var(--skeleton-accent)]" />
                      {stop}
                    </span>
                    {idx < pkg.routeStops.length - 1 && (
                      <span className="text-xs font-bold text-[#9ca3af]">
                        →
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {((pkg.pickupSchedules && pkg.pickupSchedules.length > 0) ||
                (pkg.pickupPoints && pkg.pickupPoints.length > 0)) && (
                <div className="pt-4 border-t border-[#efe7da]">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand-teal)] mb-3">
                    Pune Pickup Points &amp; Reporting Schedule
                  </p>
                  {pkg.pickupSchedules && pkg.pickupSchedules.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {pkg.pickupSchedules.map((group) => {
                        const isEvening = group.points.some((p) => /\bPM\b/i.test(p));
                        return (
                          <div
                            key={group.vehicleLabel}
                            className="rounded-2xl border border-[#dfd6c7] bg-white shadow-2xs overflow-hidden flex flex-col transition-all hover:border-[#cfc3af] hover:shadow-[0_10px_24px_rgba(22,27,34,0.06)]"
                          >
                            {/* Compact Vehicle Header */}
                            <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#faf7f2] to-[#f4ead6]/60 border-b border-[#e8dfd1] flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="h-7 w-7 rounded-lg bg-[var(--brand-teal)]/10 text-[var(--brand-teal)] flex items-center justify-center shrink-0">
                                  <Bus className="h-3.5 w-3.5" />
                                </span>
                                <span className="font-display text-xs sm:text-[13px] font-bold text-[#06214c] leading-tight">
                                  {group.vehicleLabel}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  isEvening
                                    ? "bg-[#234d8c]/10 text-[#234d8c]"
                                    : "bg-[#f5b700]/20 text-[#926200]"
                                }`}
                              >
                                {isEvening ? "Evening" : "Morning"}
                              </span>
                            </div>

                            {/* Connected Boarding Timeline */}
                            <ul className="px-3.5 py-3 flex flex-col gap-2.5">
                              {group.points.map((pickup, idx) => {
                                const [rawTime, ...rest] = pickup.split(/\s*[—-]\s*/);
                                const hasSplit = rest.length > 0;
                                const timeText = hasSplit ? rawTime.trim() : "";
                                const stopText = hasSplit
                                  ? rest.join(" — ").trim()
                                  : pickup;
                                const isLast = idx === group.points.length - 1;

                                return (
                                  <li
                                    key={pickup}
                                    className="relative flex items-center justify-between gap-2.5"
                                  >
                                    {!isLast && (
                                      <span
                                        aria-hidden="true"
                                        className="absolute left-[4.5px] top-3.5 -bottom-3 w-px bg-[#dfd6c7]"
                                      />
                                    )}
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        aria-hidden="true"
                                        className={`relative z-10 h-2.5 w-2.5 rounded-full ring-2 ring-white shrink-0 ${
                                          idx === 0
                                            ? "bg-[var(--brand-teal)]"
                                            : "bg-[var(--skeleton-accent)]"
                                        }`}
                                      />
                                      <span className="text-xs font-semibold text-[#161b22] truncate">
                                        {stopText}
                                      </span>
                                    </div>

                                    {timeText && (
                                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#06214c] bg-[#faf7f2] border border-[#e6dccb] rounded-full px-2.5 py-0.5 tabular-nums whitespace-nowrap">
                                        {timeText}
                                      </span>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {pkg.pickupPoints?.map((pickup) => (
                        <li
                          key={pickup}
                          className="flex items-center gap-2 rounded-xl bg-[#faf7f2] border border-[#e8dfd1] px-3 py-2 text-xs font-medium text-[#161b22]"
                        >
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--skeleton-accent)]" />
                          <span>{pickup}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            {/* Day-by-Day Itinerary */}
            <section
              aria-label="Day-by-day itinerary"
              className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-white p-4 sm:p-7 flex flex-col gap-4 sm:gap-5"
            >
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#161b22]">
                Day-by-Day Tour Itinerary
              </h2>

              <div className="flex flex-col gap-4">
                {pkg.itinerary.map((step, index) => (
                  <div
                    key={step.day}
                    className="rounded-2xl border border-[#e6dccb] bg-[#faf7f2]/75 p-4 sm:p-5 flex flex-col gap-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-full bg-[var(--brand-teal)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                        {step.day}
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-semibold text-[#161b22]">
                        {index + 1}. {step.title}
                      </h3>
                    </div>
                    <ul className="space-y-1.5 pl-1">
                      {step.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2 text-xs sm:text-sm text-[#47505e] leading-relaxed"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--skeleton-accent)] shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Travel Benefits & Exclusions */}
            <section
              aria-label="Package benefits and exclusions"
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              <div className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-white p-4 sm:p-6 flex flex-col gap-3.5">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#161b22]">
                  Travel Benefits Included
                </h2>
                <ul className="space-y-2.5">
                  {pkg.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#3a4250] leading-relaxed"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#c58800] mt-0.5" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-white p-4 sm:p-6 flex flex-col gap-3.5">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#161b22]">
                  Not Included / Optional Extras
                </h2>
                <ul className="space-y-2.5">
                  {pkg.exclusions.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#5a6270] leading-relaxed"
                    >
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Important Travel Guidelines */}
            {pkg.guidelines.length > 0 && (
              <section
                aria-label="Important traveler guidelines"
                className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-[#f4ead6]/55 p-4 sm:p-6 flex flex-col gap-3"
              >
                <h2 className="font-display text-lg font-semibold text-[#161b22] flex items-center gap-2">
                  <Info className="h-4 w-4 text-[var(--brand-teal)]" />
                  Important Guidelines &amp; Travel Policy
                </h2>
                <ul className="space-y-2">
                  {pkg.guidelines.map((rule) => (
                    <li
                      key={rule}
                      className="flex items-start gap-2 text-xs sm:text-sm text-[#47505e] leading-relaxed"
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-teal)] mt-0.5" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Right Sticky Pricing & Direct Booking Sidebar */}
          <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-24 flex flex-col gap-5">
            {/* Pricing & Seat Tiers Card */}
            <div className="rounded-[20px] sm:rounded-[24px] border border-[#dfd6c7] bg-white p-4 sm:p-6 shadow-sm flex flex-col gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
                  Package Pricing
                </p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
                  {pkg.priceLabel}
                </p>
                {pkg.advanceLabel && (
                  <p className="mt-1 text-xs font-semibold text-[var(--brand-teal)]">
                    Seat Confirmation: {pkg.advanceLabel}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#efe7da]">
                {pkg.pricingTiers.map((tier) => (
                  <div
                    key={tier.label}
                    className="rounded-2xl border border-[#e6dccb] bg-[#faf7f2] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#161b22]">
                        {tier.label}
                      </span>
                      <span className="font-display text-base font-bold text-[var(--skeleton-accent)] shrink-0">
                        {tier.price}
                      </span>
                    </div>
                    {tier.note && (
                      <p className="mt-1 text-[11px] text-[#5a6270]">
                        {tier.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Booking & Contact Numbers Card */}
            <div className="rounded-[24px] bg-[var(--brand-teal)] text-white p-6 shadow-[0_18px_42px_rgba(15,76,92,0.2)] flex flex-col gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200">
                  Booking &amp; Enquiry Desk
                </p>
                <p className="mt-0.5 font-display text-xl font-semibold">
                  Radha Travels · {RADHA_BRAND.leader}
                </p>
                <p className="mt-1 text-xs text-white/80">
                  Faith, Service, and Safety on Every Journey
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {RADHA_BRAND.contacts.map((contact) => (
                  <a
                    key={contact.id}
                    href={`tel:+${contact.raw}`}
                    className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 flex items-center justify-between text-sm font-bold text-white hover:bg-white/20 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Phone className="h-4 w-4 text-amber-300 shrink-0" />
                      <span>
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-200/90 leading-none mb-0.5">
                          {contact.label}
                        </span>
                        {contact.display}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-amber-200">
                      Call Now
                    </span>
                  </a>
                ))}
              </div>

              <motion.a
                href={buildWhatsAppUrl(
                  `Hello Radha Travels, I would like to book or enquire about "${pkg.title}" (${pkg.duration}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -2, scale: 1.02, transition: SPRING_TACTILE }}
                whileTap={{ scale: 0.97 }}
                className="h-11 rounded-xl bg-[#16a34a] px-4 text-sm font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-colors hover:bg-[#15803d]"
              >
                <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
                Book on WhatsApp
              </motion.a>

              <p className="text-[11px] text-white/70 text-center">
                {RADHA_BRAND.address} · {RADHA_BRAND.email}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
