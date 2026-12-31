import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Bus,
  Calendar,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  PACKAGES_STORE_EVENT,
  type PackageCategory,
  type TourPackage,
  getManagedPackages,
} from "../../data/packagesData";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

interface PackagesPageProps {
  onBack: () => void;
  onSelectPackage: (pkg: TourPackage) => void;
}

type CategoryFilter = "All" | PackageCategory;

const FILTER_TABS: CategoryFilter[] = [
  "All",
  "Pilgrim",
  "Konkan",
  "Leisure",
  "Monsoon Trip",
];

/**
 * Dedicated Tour & Yatra Packages Page (/packages & #packages)
 */
export function PackagesPage({ onBack, onSelectPackage }: PackagesPageProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [catalogRevision, setCatalogRevision] = useState(0);

  useEffect(() => {
    const sync = () => setCatalogRevision((v) => v + 1);
    window.addEventListener(PACKAGES_STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PACKAGES_STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const publishedPackages = useMemo(
    () => getManagedPackages().filter((pkg) => pkg.publishedOnGrid),
    [catalogRevision]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "All Tour & Yatra Packages from Pune | AC Urbania & Sleeper Bus | Radha Travel";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: publishedPackages.length,
      Pilgrim: 0,
      Konkan: 0,
      Leisure: 0,
      "Monsoon Trip": 0,
    };
    for (const pkg of publishedPackages) {
      counts[pkg.category] += 1;
    }
    return counts;
  }, [publishedPackages]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPackages.filter((pkg) => {
      if (activeCategory !== "All" && pkg.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        pkg.locationName.toLowerCase().includes(q) ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.toCity.toLowerCase().includes(q) ||
        pkg.fromCity.toLowerCase().includes(q) ||
        pkg.category.toLowerCase().includes(q) ||
        pkg.routeStops.some((stop) => stop.toLowerCase().includes(q))
      );
    });
  }, [publishedPackages, activeCategory, searchQuery]);

  const primaryContact = RADHA_BRAND.contacts[0];

  return (
    <section
      id="packages"
      aria-label="All Radha Travel Tour and Yatra Packages"
      className="min-h-[calc(100vh-4rem)] w-full pb-12 sm:pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8">
        {/* Top Breadcrumb Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer transition-colors hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </motion.button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] px-3.5 py-1 text-xs font-semibold tracking-wide text-white">
            <MapPin className="h-3.5 w-3.5 text-[#f5b700]" />
            {publishedPackages.length} Curated Tours from Pune
          </span>
        </div>

        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center border-b border-[#e1d4bc] pb-6 sm:pb-8"
        >
          <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-3.5">
            <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Radha Travel · Hadapsar, Pune
            </span>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#161b22] leading-[1.14]">
              All Tour &amp; Yatra Packages from Pune
            </h1>
            <p className="text-xs sm:text-[15px] text-[#5a6270] leading-relaxed max-w-2xl">
              Explore all Jyotirlinga yatras, Konkan coastal getaways, South
              India temple circuits, and monsoon trips in AC Force Urbania vans
              and luxury AC Sleeper buses.
            </p>

            {/* Search Input + Quick Trust Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5a6270]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Ujjain, Kedarnath, Goa, Kerala, Konkan..."
                  aria-label="Search tour packages"
                  className="w-full h-10 sm:h-11 rounded-xl border border-[#dfd6c7] bg-white pl-10 pr-9 text-xs sm:text-sm text-[#161b22] placeholder:text-[#7c8594] focus:border-[#06214c] focus:outline-none shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full hover:bg-[#f2ece1] text-[#5a6270] flex items-center justify-center cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {["All-Inclusive Yatras", "Verified Drivers"].map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#dfd6c7] px-2.5 py-1 text-[10.5px] sm:text-xs font-semibold text-[#161b22]"
                  >
                    <ShieldCheck className="h-3 w-3 text-[#c58800] shrink-0" />
                    <span>{badge}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Navy Custom Group Quote Box */}
          <div className="lg:col-span-5 flex flex-col gap-3 rounded-2xl bg-gradient-to-br from-[#06214c] to-[#0e3470] text-white p-5 sm:p-6 shadow-[0_18px_40px_rgba(6,33,76,0.18)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#f5b700]">
                Custom Group &amp; Family Yatras
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                13–49 Seater
              </span>
            </div>
            <p className="font-display text-lg font-semibold leading-snug">
              Planning a custom group date with {RADHA_BRAND.leader} &amp; Team?
            </p>
            <p className="text-xs text-white/80 leading-relaxed">
              Get per-seat yatra fares or private Force Urbania / Sleeper bus
              charter rates for your preferred travel dates.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={buildWhatsAppUrl(
                  "Hello Radha Travel, please share upcoming yatra dates and package rates from Pune."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>WhatsApp Quote</span>
              </a>
              <a
                href={`tel:+${primaryContact.raw}`}
                className="h-10 px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5 text-[#f5b700] shrink-0" />
                <span>{primaryContact.display}</span>
              </a>
            </div>
          </div>
        </motion.header>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter tour packages by category"
            className="flex flex-wrap items-center gap-2 sm:gap-2.5"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(tab)}
                  className={`relative h-9 sm:h-10 px-3.5 sm:px-5 rounded-full inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-[#3a4250] border border-[#cfc3af] bg-white hover:bg-[#f2ece1]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="packages-page-active-tab"
                      transition={SPRING_TACTILE}
                      className="absolute inset-0 rounded-full bg-[#06214c] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                  <span
                    className={`relative z-10 text-[10.5px] font-bold px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? "bg-[#f5b700] text-[#06214c]"
                        : "bg-[#f4eee3] text-[#5a6270]"
                    }`}
                  >
                    {categoryCounts[tab]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-[#5a6270]">
            Showing {filteredPackages.length} of {publishedPackages.length}{" "}
            packages
          </p>
        </div>

        {/* Packages Grid */}
        {filteredPackages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredPackages.map((pkg, index) => (
              <motion.article
                key={pkg.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_SETTLE, delay: Math.min(index * 0.04, 0.25) }}
                className="group rounded-[22px] border border-[#dfd6c7] bg-white overflow-hidden shadow-[0_12px_30px_rgba(22,27,34,0.06)] flex flex-col transition-all hover:border-[#06214c]/40 hover:shadow-[0_18px_38px_rgba(6,33,76,0.12)]"
              >
                {/* Package Card Image */}
                <button
                  type="button"
                  onClick={() => onSelectPackage(pkg)}
                  aria-label={`Open ${pkg.locationName} full itinerary`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-[#06214c] text-left cursor-pointer"
                >
                  <img
                    src={pkg.image}
                    alt={pkg.locationName}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06214c]/85 via-[#06214c]/15 to-transparent" />

                  {/* Category + Duration Pills */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#06214c]/90 border border-white/15 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#f5b700]">
                      {pkg.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#06214c] shadow-2xs">
                      <Calendar className="h-3 w-3 text-[#c58800]" />
                      {pkg.duration}
                    </span>
                  </div>

                  {/* Bottom Title + Price Tag Overlay */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-white leading-tight drop-shadow-sm">
                      {pkg.locationName}
                    </h2>
                    <span className="shrink-0 rounded-full bg-[#f5b700] px-2.5 py-1 text-[11px] font-bold text-[#06214c] shadow-xs whitespace-nowrap">
                      {pkg.priceLabel}
                    </span>
                  </div>
                </button>

                {/* Package Details + Actions */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="flex flex-col gap-2">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#161b22] leading-snug line-clamp-2">
                      {pkg.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#5a6270]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#06214c]">
                        <MapPin className="h-3 w-3 text-[#c58800]" />
                        {pkg.fromCity} → {pkg.toCity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Bus className="h-3 w-3 text-[#c58800] shrink-0" />
                        <span className="truncate">{pkg.vehicle}</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectPackage(pkg)}
                      className="col-span-8 h-9.5 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>View Full Itinerary</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#f5b700]" />
                    </button>

                    <a
                      href={buildWhatsAppUrl(
                        `Hello Radha Travel, I want to enquire about "${pkg.title}" (${pkg.duration}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Enquire about ${pkg.locationName} on WhatsApp`}
                      className="col-span-4 h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      <span>Book</span>
                    </a>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#dfd6c7] bg-white p-8 sm:p-12 text-center flex flex-col items-center gap-3">
            <p className="font-display text-lg font-semibold text-[#161b22]">
              No matching packages found for "{searchQuery}"
            </p>
            <p className="text-xs sm:text-sm text-[#5a6270] max-w-md">
              Try searching another city or reset filters to browse all{" "}
              {publishedPackages.length} tours and yatras.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
              }}
              className="mt-1 rounded-full bg-[#06214c] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#041633] transition-colors"
            >
              Show All Packages
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
