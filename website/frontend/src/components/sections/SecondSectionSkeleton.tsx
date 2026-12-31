import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  PACKAGES_STORE_EVENT,
  type PackageCategory,
  type TourPackage,
  getPackagesByCategory,
} from "../../data/packagesData";
import type { TargetedRoute } from "../hero/HeroTripForm";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

interface SecondSectionSkeletonProps {
  targetedRoute?: TargetedRoute | null;
  onSelectPackage: (pkg: TourPackage) => void;
  onOpenAllPackages?: () => void;
}

const CATEGORIES: PackageCategory[] = [
  "Pilgrim",
  "Konkan",
  "Leisure",
  "Monsoon Trip",
];

/**
 * Page 2 — Packages Showcase Grid.
 * Displays 4 category tabs and clean 1/2-width (mobile) / 4-column (desktop)
 * location image cards. Clicking any card opens its dedicated package page.
 */
export function SecondSectionSkeleton({
  targetedRoute,
  onSelectPackage,
  onOpenAllPackages,
}: SecondSectionSkeletonProps) {
  const [activeCategory, setActiveCategory] =
    useState<PackageCategory>("Pilgrim");
  const [showAllInCategory, setShowAllInCategory] = useState(false);
  const [, setCatalogVersion] = useState(0);

  useEffect(() => {
    const refresh = () => setCatalogVersion((v) => v + 1);
    window.addEventListener(PACKAGES_STORE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PACKAGES_STORE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (!targetedRoute?.matchedPackage) return;
    setActiveCategory(targetedRoute.matchedPackage.category);
  }, [targetedRoute]);

  const categoryPackages = getPackagesByCategory(activeCategory);
  const visiblePackages = showAllInCategory
    ? categoryPackages
    : categoryPackages.slice(0, 4);

  const cycleCategory = (delta: number) => {
    const currentIdx = CATEGORIES.indexOf(activeCategory);
    const nextIdx =
      (currentIdx + delta + CATEGORIES.length) % CATEGORIES.length;
    setActiveCategory(CATEGORIES[nextIdx]);
    setShowAllInCategory(false);
  };

  return (
    <section
      id="second-section"
      aria-label="Tour and yatra packages"
      className="sm:min-h-[calc(100vh-4rem)] scroll-mt-16 w-full bg-transparent flex items-start overflow-x-clip border-t border-[#e1d4bc]/75 sm:border-t-0"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 pt-6 pb-10 sm:pt-7 sm:pb-12 lg:pt-8 lg:pb-14 flex flex-col gap-4 sm:gap-5 lg:gap-6">
        {/* Top Row: Section Heading + Mobile Top-Right Action Pill / Targeted Route Cue */}
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Curated Tours from Pune
            </span>
            <h2 className="mt-1 font-display text-xl sm:text-3xl font-semibold tracking-tight text-[#161b22] leading-snug">
              Explore Our Popular Tour &amp; Yatra Destinations
            </h2>
          </div>

          {categoryPackages.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllInCategory((prev) => !prev)}
              className="sm:hidden shrink-0 mt-1 rounded-full bg-[var(--brand-teal)] px-3 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              {showAllInCategory ? "Top 4" : `View All (${categoryPackages.length})`}
            </button>
          )}

          {targetedRoute?.matchedPackage && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING_TACTILE}
              onClick={() => onSelectPackage(targetedRoute.matchedPackage!)}
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-3.5 py-1.5 text-xs font-semibold text-[#06214c] cursor-pointer hover:bg-[#fdeeb8] transition-colors"
            >
              Open {targetedRoute.matchedPackage.fromCity} →{" "}
              {targetedRoute.matchedPackage.toCity} Package
            </motion.button>
          )}
        </div>

        {/* Mobile Wireframe Intro + Category Stepper Row */}
        <div className="sm:hidden flex items-center justify-between gap-3">
          <p className="text-xs text-[#5a6270] leading-relaxed">
            Tap any destination card to check dates, pickup times &amp; fare.
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => cycleCategory(-1)}
              aria-label="Previous tour category"
              className="h-8 w-8 rounded-full border border-[#cfc3af] bg-white text-[#161b22] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => cycleCategory(1)}
              aria-label="Next tour category"
              className="h-8 w-8 rounded-full bg-[#161b22] text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Category Filter Pill Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Tour package categories"
            className="flex flex-wrap items-center gap-1.5 sm:gap-3"
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <motion.button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(category);
                    setShowAllInCategory(false);
                  }}
                  whileHover={{ y: -2, transition: SPRING_TACTILE }}
                  whileTap={{ scale: 0.96, transition: SPRING_TACTILE }}
                  className={`relative h-8 sm:h-10 px-3 sm:px-5 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                    isActive
                      ? "text-white border border-transparent"
                      : "text-[#3a4250] border border-[#cfc3af] bg-white/80 hover:bg-[#f2ece1]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="second-section-active-tab"
                      transition={SPRING_TACTILE}
                      className="absolute inset-0 rounded-full bg-[var(--brand-teal)] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {categoryPackages.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllInCategory((prev) => !prev)}
                className="hidden sm:inline text-xs font-semibold text-[var(--skeleton-accent)] hover:underline cursor-pointer"
              >
                {showAllInCategory
                  ? "Show Top 4"
                  : `View All ${categoryPackages.length} ${activeCategory} Tours`}
              </button>
            )}
            {onOpenAllPackages && (
              <a
                href="#packages"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAllPackages();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>All Packages</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#f5b700]" />
              </a>
            )}
          </div>
        </div>

        {/* Location Image Cards (Mobile: notched card with top-right arrow circle + bottom white label bar; Desktop: clean image + bottom caption) */}
        <div
          key={`${activeCategory}-${showAllInCategory}`}
          aria-label={`${activeCategory} destination image cards`}
          className="w-full grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-7 mt-1"
        >
          {visiblePackages.map((pkg, index) => (
            <motion.button
              key={pkg.id}
              type="button"
              onClick={() => onSelectPackage(pkg)}
              aria-label={`View ${pkg.locationName} tour package details`}
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING_SETTLE, delay: index * 0.05 }}
              whileHover={{ y: -6, scale: 1.015, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.98, transition: SPRING_TACTILE }}
              className="group relative overflow-hidden w-full aspect-[4/5] sm:aspect-auto sm:min-h-[260px] lg:min-h-[310px] rounded-[20px] sm:rounded-[26px] border border-[#dfd6c7] bg-[#161b22] text-left cursor-pointer shadow-[0_12px_28px_rgba(22,27,34,0.08)]"
            >
              <img
                src={pkg.image}
                alt={pkg.locationName}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11161d]/80 via-[#11161d]/10 to-transparent" />

              {/* Mobile Wireframe Top-Right Circular Badge */}
              <span
                aria-hidden="true"
                className="sm:hidden absolute top-2.5 right-2.5 z-10 h-7 w-7 rounded-full bg-white/95 text-[#161b22] shadow-sm flex items-center justify-center"
              >
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
              </span>

              {/* Direct Location Caption Overlay (matches clean photo style across mobile & desktop) */}
              <span className="relative z-10 flex h-full w-full items-end p-3.5 sm:p-5">
                <span className="font-display text-[13.5px] sm:text-lg font-semibold text-white leading-tight drop-shadow-sm">
                  {pkg.locationName}
                </span>
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
