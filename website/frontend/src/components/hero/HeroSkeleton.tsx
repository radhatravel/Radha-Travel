import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, Bus, MapPin, ShieldCheck, X } from "lucide-react";
import { HERO_DESTINATIONS } from "../../data/heroDestinations";
import {
  REVIEW_STORE_EVENT,
  fetchGooglePlaceReviews,
  loadPublicReviews,
  type GooglePlaceSummaryData,
} from "../../data/reviewSystemStore";
import { SPRING_SETTLE } from "../motion/skeletonMotion";
import { HeroBottomCard } from "./HeroBottomCard";
import { HeroTripForm, type TargetedRoute } from "./HeroTripForm";

const SLIDE_DURATION_MS = 5200;

/**
 * Editorial Hero section (Page 1) featuring smooth crossfade + Ken Burns destination
 * showcase (Ujjain, Kedarnath, Girnar, Kashi, Gokarna), stepped trip search bar,
 * and bespoke concierge ticket-strip card.
 */
interface HeroSkeletonProps {
  onRouteTargeted?: (route: TargetedRoute) => void;
}

type MobileSlotPhase = "intro" | "closing-intro" | "form" | "closing-form";

export function HeroSkeleton({ onRouteTargeted }: HeroSkeletonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slotTimerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileSlotPhase, setMobileSlotPhase] =
    useState<MobileSlotPhase>("intro");
  const [reviewStats, setReviewStats] = useState(() => {
    const items = loadPublicReviews();
    const count = items.length;
    const avg =
      count > 0
        ? (
            items.reduce((sum, item) => sum + item.rating, 0) / count
          ).toFixed(1)
        : "5.0";
    const avatars = items
      .filter((item) => Boolean(item.avatarUrl))
      .slice(0, 3)
      .map((item) => ({ name: item.authorName, url: item.avatarUrl! }));
    return { count, avg, avatars, isGoogle: false };
  });

  useEffect(() => {
    let active = true;
    let latestGoogle: GooglePlaceSummaryData | null = null;

    const computeStats = (gp: GooglePlaceSummaryData | null) => {
      const items = loadPublicReviews();
      const hasGoogle = Boolean(gp?.ok && gp.userRatingCount > 0 && gp.rating > 0);
      const count = hasGoogle ? gp!.userRatingCount : items.length;
      const avg = hasGoogle
        ? gp!.rating.toFixed(1)
        : items.length > 0
          ? (
              items.reduce((sum, item) => sum + item.rating, 0) / items.length
            ).toFixed(1)
          : "5.0";
      const avatars = items
        .filter((item) => Boolean(item.avatarUrl))
        .slice(0, 3)
        .map((item) => ({ name: item.authorName, url: item.avatarUrl! }));
      setReviewStats({ count, avg, avatars, isGoogle: hasGoogle });
    };

    const syncStats = () => computeStats(latestGoogle);

    fetchGooglePlaceReviews().then((gp) => {
      if (!active || !gp?.ok) return;
      latestGoogle = gp;
      computeStats(gp);
    });

    window.addEventListener(REVIEW_STORE_EVENT, syncStats);
    window.addEventListener("storage", syncStats);
    return () => {
      active = false;
      window.removeEventListener(REVIEW_STORE_EVENT, syncStats);
      window.removeEventListener("storage", syncStats);
    };
  }, []);

  const mobileBookingOpen =
    mobileSlotPhase === "form" || mobileSlotPhase === "closing-intro";

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_DESTINATIONS.length);
    }, SLIDE_DURATION_MS);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (slotTimerRef.current !== null) {
        window.clearTimeout(slotTimerRef.current);
      }
    };
  }, []);

  const toggleMobileBooking = () => {
    if (slotTimerRef.current !== null) {
      window.clearTimeout(slotTimerRef.current);
    }

    if (mobileSlotPhase === "intro" || mobileSlotPhase === "closing-form") {
      setMobileSlotPhase("closing-intro");
      slotTimerRef.current = window.setTimeout(() => {
        setMobileSlotPhase("form");
      }, 190);
    } else {
      setMobileSlotPhase("closing-form");
      slotTimerRef.current = window.setTimeout(() => {
        setMobileSlotPhase("intro");
      }, 190);
    }
  };

  useEffect(() => {
    if (!mobileBookingOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileSlotPhase("closing-form");
        slotTimerRef.current = window.setTimeout(() => {
          setMobileSlotPhase("intro");
        }, 190);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileBookingOpen]);

  const handleMobileRouteTargeted = (route: TargetedRoute) => {
    if (slotTimerRef.current !== null) {
      window.clearTimeout(slotTimerRef.current);
    }
    setMobileSlotPhase("intro");
    onRouteTargeted?.(route);
  };

  const currentPlace = HERO_DESTINATIONS[activeIndex];

  // Gentle depth separation between the hero canvas and the stepped form on scroll
  const steppedBlockY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);

  return (
    <div
      ref={containerRef}
      id="hero-section"
      className="relative min-h-[calc(100svh-5.625rem)] sm:min-h-[calc(100vh-4rem)] scroll-mt-16 w-full bg-transparent flex flex-col justify-between overflow-x-clip"
    >
      {/* Mobile Top Trust/Fleet Bento Header (padded grid above full-bleed banner) */}
      <div className="sm:hidden w-full max-w-[1320px] mx-auto px-3.5 pt-2 pb-2.5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex flex-col gap-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
                Radha Travels · Hadapsar, Pune
              </p>
              <p className="mt-0.5 font-display text-[17px] font-bold tracking-tight text-[#161b22] leading-[1.18]">
                Sacred Yatras &amp; Luxury Group Travel from Pune
              </p>
            </div>
            <a
              href="#packages"
              aria-label="Open All Tour and Yatra Packages route"
              className="shrink-0 mt-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--brand-teal)] px-2.5 py-1 text-[10.5px] font-semibold text-white whitespace-nowrap shadow-xs"
            >
              <span>Packages</span>
              <ArrowRight className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="#reviews"
              aria-label={`View Radha Travels reviewer profiles and ${reviewStats.count} customer reviews`}
              className="group rounded-xl border border-[#dfd6c7] bg-white/95 px-2.5 py-2 shadow-2xs flex items-center gap-2 transition-all hover:border-[var(--skeleton-accent)]/60 hover:bg-white active:scale-[0.98]"
            >
              <div className="flex items-center -space-x-1.5 group-hover:-space-x-0.5 transition-all duration-300 shrink-0 py-0.5">
                {(reviewStats.avatars.length > 0
                  ? reviewStats.avatars
                  : [
                      { name: "Rohan", url: "/images/reviews/reviewer-1.webp" },
                      { name: "Sneha", url: "/images/reviews/reviewer-2.webp" },
                      { name: "Amit", url: "/images/reviews/reviewer-3.webp" },
                    ]
                ).map((avatar, idx) => (
                  <motion.img
                    key={avatar.name}
                    src={avatar.url}
                    alt={avatar.name}
                    decoding="async"
                    initial={{ opacity: 0, scale: 0.7, x: -6 }}
                    animate={{
                      opacity: 1,
                      scale: [1, 1.07, 1],
                      x: 0,
                      y: [0, -2.5, 0],
                    }}
                    transition={{
                      opacity: { duration: 0.35, delay: idx * 0.1 },
                      x: { duration: 0.35, delay: idx * 0.1 },
                      y: {
                        duration: 2.6,
                        repeat: Infinity,
                        repeatType: "mirror",
                        ease: "easeInOut",
                        delay: idx * 0.45,
                      },
                      scale: {
                        duration: 2.6,
                        repeat: Infinity,
                        repeatType: "mirror",
                        ease: "easeInOut",
                        delay: idx * 0.45,
                      },
                    }}
                    whileHover={{ scale: 1.18, y: -3, zIndex: 20 }}
                    className="relative h-6 w-6 rounded-full object-cover ring-1.5 ring-white bg-[#efe7d8] shadow-2xs"
                    style={{ zIndex: 3 - idx }}
                  />
                ))}
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-[#161b22] leading-tight truncate">
                  {reviewStats.count.toLocaleString("en-IN")} {reviewStats.isGoogle ? "Google Reviews" : "Reviews"} · {reviewStats.avg}/5
                </p>
                <p className="text-[10px] font-medium text-[#5a6270] flex items-center gap-0.5 truncate">
                  <ShieldCheck className="h-2.5 w-2.5 text-[#c58800] shrink-0" />
                  21,000+ Trips
                </p>
              </div>
            </a>

            <a
              href="#bus-services"
              aria-label="Open Bus Services and Fleet Rentals route"
              className="rounded-xl border border-[#dfd6c7] bg-white/95 px-2.5 py-2 shadow-2xs flex items-center gap-2 transition-all hover:border-[var(--skeleton-accent)]/60 hover:bg-white active:scale-[0.98]"
            >
              <span className="h-6 w-6 rounded-lg bg-[#f2ece1] text-[var(--brand-teal)] flex items-center justify-center shrink-0">
                <Bus className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-[#161b22] leading-tight truncate">
                  AC Urbania &amp; Sleepers
                </p>
                <p className="text-[10px] font-medium text-[#5a6270] truncate">
                  13–49 Seater Fleet
                </p>
              </div>
            </a>
          </div>
        </motion.div>
      </div>

      {/* Full-Bleed Edge-to-Edge Hero Canvas */}
      <section
        aria-label="Hero destination showcase"
        className="relative z-20 w-full flex-1 sm:flex-none min-h-[210px] sm:min-h-[500px] lg:min-h-[560px] bg-[#161b22] flex flex-col justify-between"
      >
        {/* Full-Bleed Destination Photography + Editorial Film Scrim */}
        <motion.div
          aria-hidden="true"
          style={{ scale: mediaScale }}
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[#161b22]"
        >
          <AnimatePresence mode="sync">
            <motion.img
              key={currentPlace.id}
              src={currentPlace.image}
              alt={`${currentPlace.name}, ${currentPlace.region}`}
              fetchPriority={activeIndex === 0 ? "high" : "auto"}
              decoding="async"
              initial={{ opacity: 0, scale: 1.09 }}
              animate={{ opacity: 1, scale: 1.01 }}
              exit={{ opacity: 0, scale: 1 }}
              transition={{
                opacity: { duration: 1.15, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 5.8, ease: "easeOut" },
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-t from-[#0c121b]/88 via-[#11161d]/30 to-[#11161d]/45" />
        </motion.div>

        {/* Centered Grid Content Floating Inside Full-Bleed Hero */}
        <div className="relative z-10 w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 py-3.5 sm:py-8 lg:py-10 flex-1 flex flex-col justify-between gap-4">
          {/* Top Row: Region Pill & Editorial Title */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`top-${currentPlace.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex flex-col items-start gap-1.5 sm:gap-2.5"
                >
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-2.5 py-0.5 sm:px-3.5 sm:py-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#fde68a]">
                    <MapPin className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[#f9a072]" />
                    {currentPlace.region}
                  </span>
                  <p className="hidden sm:block font-display text-4xl lg:text-[46px] font-semibold tracking-tight text-white leading-none drop-shadow-sm">
                    {currentPlace.name}
                    <span className="inline ml-3 font-sans text-base lg:text-lg font-normal text-white/90">
                      — {currentPlace.tagline}
                    </span>
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile Bottom Overlay Inside Full-Bleed Photo (Title + Book Toggle) */}
          <div className="sm:hidden flex items-end justify-between gap-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={`mob-title-${currentPlace.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35 }}
                className="max-w-[76%] pb-0.5"
              >
                <p className="font-display text-lg font-bold text-white leading-tight drop-shadow-sm">
                  {currentPlace.name}
                </p>
                <p className="text-[11px] font-medium text-white/85 truncate drop-shadow-xs">
                  {currentPlace.tagline}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={toggleMobileBooking}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold shadow-sm cursor-pointer transition-colors duration-200 inline-flex items-center gap-1 ${
                mobileBookingOpen
                  ? "bg-white text-[#161b22] hover:bg-[#f4ead6]"
                  : "bg-[var(--skeleton-accent)] hover:bg-[var(--skeleton-accent-hover)] text-white"
              }`}
            >
              {mobileBookingOpen ? (
                <>
                  <X className="h-3 w-3" />
                  <span>Close</span>
                </>
              ) : (
                <span>Book</span>
              )}
            </motion.button>
          </div>

          {/* Stepped L-Shaped Trip Search Form (Desktop/Tablet Inside Full-Bleed Hero) */}
          <motion.div
            style={{ y: steppedBlockY }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.16 }}
            className="hidden sm:block relative z-30 w-full mt-auto pt-4"
          >
            <HeroTripForm onRouteTargeted={onRouteTargeted} />
          </motion.div>
        </div>
      </section>

      {/* Below-Hero Grid: Mobile Interactive Slot + Bespoke Concierge Ticket Strip */}
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 pt-2.5 pb-5 sm:py-5 flex flex-col gap-2.5 sm:gap-4">
        {/* Mobile Inline Slot: Single-cell CSS Grid locks Hero Photo & Booking Desk static across toggles */}
        <div className="sm:hidden relative z-30 w-full grid items-center">
          {/* Layer 1: Booking Form */}
          <div
            aria-hidden={mobileSlotPhase !== "form"}
            inert={mobileSlotPhase !== "form" ? true : undefined}
            className={`col-start-1 row-start-1 w-full transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileSlotPhase === "form"
                ? "relative z-20 opacity-100 translate-y-0 duration-300"
                : mobileSlotPhase === "closing-form"
                ? "relative z-20 opacity-0 translate-y-2 duration-200 pointer-events-none"
                : "opacity-0 translate-y-2 invisible pointer-events-none duration-200"
            }`}
          >
            <HeroTripForm onRouteTargeted={handleMobileRouteTargeted} />
          </div>

          {/* Layer 2: SEO Route Copy */}
          <div
            aria-hidden={
              mobileSlotPhase === "form" || mobileSlotPhase === "closing-form"
            }
            inert={mobileSlotPhase !== "intro" ? true : undefined}
            className={`col-start-1 row-start-1 w-full px-0.5 py-1 transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileSlotPhase === "intro"
                ? "relative z-20 opacity-100 translate-y-0 duration-300"
                : mobileSlotPhase === "closing-intro"
                ? "relative z-20 opacity-0 -translate-y-2 duration-200 pointer-events-none"
                : "opacity-0 -translate-y-2 invisible pointer-events-none duration-200"
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
              Radha Travels · Hadapsar, Pune
            </p>
            <h2 className="mt-0.5 font-display text-[15px] font-bold tracking-tight text-[#161b22] leading-snug">
              Explore India with Radha Travels, Pune – Luxury Force Urbania,
              Sleeper and Mono Bus Family &amp; Group Tours Packages.
            </h2>
            <p className="mt-1 text-[11px] text-[#5a6270] leading-[1.45]">
              Book 13 and 17-seater AC Force Urbania vans, sleeper buses, and
              Mono bus from Pune/Mumbai to{" "}
              <strong className="font-semibold text-[#161b22]">
                Ujjain, Indore, Girnar, Khatu Shyam, Ayodhya, Kashi, Kedarnath,
                Kerala, Gokarna, Konkan, Ashtavinayak, Kaas Pathar, Matheran,
                Bhandardara, and Lalbaug Darshan
              </strong>{" "}
              for family trips, and corporate tours and travel with transparent
              billing.
            </p>
          </div>
        </div>

        {/* Bespoke Concierge Ticket Strip */}
        <HeroBottomCard />
      </div>
    </div>
  );
}
