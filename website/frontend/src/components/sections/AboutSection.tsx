import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  BadgeIndianRupee,
  Bus,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  Route,
  ShieldCheck,
} from "lucide-react";
import { ABOUT_DATA } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

const PILLAR_ICONS = [
  HeartHandshake,
  Bus,
  BadgeIndianRupee,
  ShieldCheck,
  Award,
] as const;

const STAT_ICONS = [Route, Bus, MapPin] as const;

const MOBILE_AD_SLIDES = [
  {
    badge: "Personal Care",
    cta: "Plan Trip",
    href: "#contact-section",
    image: "/images/hero/ujjain.webp",
  },
  {
    badge: "AC Urbania & Bus",
    cta: "See Fleet",
    href: "#bus-services",
    image: "/images/packages/goa.webp",
  },
  {
    badge: "Direct Pune Fares",
    cta: "Get Quote",
    href: "#bus-services",
    image: "/images/hero/girnar.webp",
  },
  {
    badge: "Verified Billing",
    cta: "Book Now",
    href: "#contact-section",
    image: "/images/hero/kashi.webp",
  },
  {
    badge: "Proven Safety",
    cta: "Call Desk",
    href: "#contact-section",
    image: "/images/hero/kedarnath.webp",
  },
] as const;

/**
 * Page 3 — Editorial About Us section with Fraunces display typography,
 * hairline Vision/Mission rules, and an intentional asymmetric bento grid.
 */
export function AboutSection() {
  const snapRef = useRef<HTMLDivElement>(null);
  const wrapTimerRef = useRef<number | null>(null);
  const activeSlideRef = useRef(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isMobilePaused, setIsMobilePaused] = useState(false);
  const [p0, p1, p2, p3, p4] = ABOUT_DATA.pillars;

  const totalMobileSlides = 6;

  const clearWrapTimer = () => {
    if (wrapTimerRef.current !== null) {
      window.clearTimeout(wrapTimerRef.current);
      wrapTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearWrapTimer();
  }, []);

  const syncSlideState = (idx: number) => {
    activeSlideRef.current = idx;
    setActiveSlide(idx);
  };

  const scrollToSlide = (targetIndex: number) => {
    const el = snapRef.current;
    if (!el || el.clientWidth === 0) return;
    clearWrapTimer();
    const step = el.clientWidth + 16;
    el.scrollTo({
      left: targetIndex * step,
      behavior: "smooth",
    });
    syncSlideState(targetIndex);
  };

  const scrollForwardOne = () => {
    const el = snapRef.current;
    if (!el || el.clientWidth === 0) return;
    clearWrapTimer();
    const step = el.clientWidth + 16;
    const current = activeSlideRef.current;

    if (current < totalMobileSlides - 1) {
      const next = current + 1;
      el.scrollTo({ left: next * step, behavior: "smooth" });
      syncSlideState(next);
    } else {
      // Advance smoothly right onto the seamless Slide-1 clone, then reset silently to index 0
      el.scrollTo({ left: totalMobileSlides * step, behavior: "smooth" });
      syncSlideState(0);
      wrapTimerRef.current = window.setTimeout(() => {
        el.scrollTo({ left: 0, behavior: "auto" });
      }, 500);
    }
  };

  const scrollSnapTrack = (direction: -1 | 1) => {
    if (direction === 1) {
      scrollForwardOne();
      return;
    }
    const prevIndex =
      (activeSlideRef.current - 1 + totalMobileSlides) % totalMobileSlides;
    scrollToSlide(prevIndex);
  };

  useEffect(() => {
    if (isMobilePaused) return;
    const timer = window.setInterval(() => {
      scrollForwardOne();
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isMobilePaused]);

  const handleSnapScroll = () => {
    const el = snapRef.current;
    if (!el || el.clientWidth === 0) return;
    const step = el.clientWidth + 16;
    if (step <= 0) return;
    const rawIdx = Math.round(el.scrollLeft / step);

    if (rawIdx >= totalMobileSlides) {
      syncSlideState(0);
      // If user swiped manually to the seamless clone, snap back to 0 once settled
      if (wrapTimerRef.current === null) {
        wrapTimerRef.current = window.setTimeout(() => {
          el.scrollTo({ left: 0, behavior: "auto" });
          wrapTimerRef.current = null;
        }, 160);
      }
      return;
    }

    syncSlideState(Math.max(0, Math.min(totalMobileSlides - 1, rawIdx)));
  };

  const cards = [
    { pillar: p0, icon: PILLAR_ICONS[0] },
    { pillar: p1, icon: PILLAR_ICONS[1] },
    { pillar: p2, icon: PILLAR_ICONS[2] },
    { pillar: p3, icon: PILLAR_ICONS[3] },
    { pillar: p4, icon: PILLAR_ICONS[4] },
  ];

  const renderMobileAdCard = (idx: number, keyPrefix: string) => {
    const item = cards[idx];
    const Icon = item.icon;
    const ad = MOBILE_AD_SLIDES[idx] ?? MOBILE_AD_SLIDES[0];
    return (
      <a
        key={`${keyPrefix}-${item.pillar.id ?? idx}`}
        href={ad.href}
        aria-hidden={keyPrefix === "clone" ? true : undefined}
        tabIndex={keyPrefix === "clone" ? -1 : undefined}
        className="relative overflow-hidden w-full min-h-[138px] snap-center snap-always shrink-0 rounded-[20px] bg-[#0A2240] p-4 flex flex-col justify-between gap-3 shadow-[0_14px_30px_rgba(10,34,64,0.2)] active:scale-[0.985] transition-transform"
      >
        <img
          src={ad.image}
          alt={item.pillar.title}
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A2240] via-[#0A2240]/88 to-[#0A2240]/35"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5b700] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#06214c] shadow-xs">
            <Icon className="h-3 w-3 shrink-0" />
            {ad.badge}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/90">
            Radha Travels
          </span>
        </div>

        <div className="relative z-10 flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold tracking-tight text-white leading-snug drop-shadow-xs">
              {item.pillar.title}
            </h3>
            <p className="mt-0.5 text-xs leading-snug text-white/85 line-clamp-2">
              {item.pillar.description}
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white text-[#0A2240] px-3 py-1.5 text-[11px] font-bold shadow-sm whitespace-nowrap">
            {ad.cta}
            <ArrowUpRight className="h-3 w-3 text-[var(--skeleton-accent)]" />
          </span>
        </div>
      </a>
    );
  };

  const renderCard = (
    cardIndex: number,
    delay: number,
    className: string
  ) => {
    const item = cards[cardIndex];
    const Icon = item.icon;
    return (
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ ...SPRING_SETTLE, delay }}
        whileHover={{ y: -6, scale: 1.02, transition: SPRING_TACTILE }}
        className={`rounded-[22px] border border-[#dfd6c7] bg-white p-4 sm:p-5 flex flex-col justify-between transition-shadow hover:border-[#cfc3af] hover:shadow-[0_18px_36px_rgba(22,27,34,0.07)] ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 shrink-0 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] text-[var(--brand-teal)] flex items-center justify-center">
            <Icon className="h-4 w-4" />
          </div>
          <div className="h-px flex-1 bg-[#e8dfd1]" />
        </div>

        <div className="mt-5">
          <h3 className="font-display text-base font-semibold text-[#161b22]">
            {item.pillar.title}
          </h3>
          <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#5a6270]">
            {item.pillar.description}
          </p>
        </div>
      </motion.div>
    );
  };

  return (
    <section
      id="third-section"
      aria-label="About Radha Travel"
      className="sm:min-h-[calc(100vh-4rem)] scroll-mt-16 w-full bg-[#fbf5e8]/55 flex items-center border-t border-[#e1d4bc]/65 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 py-10 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-stretch">
        {/* Left Column: Editorial Story, Vision/Mission & Navy Milestone Strip */}
        <div className="lg:col-span-5 flex flex-col justify-between items-start gap-6">
          <div className="flex flex-col items-start gap-4">
            <motion.span
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={SPRING_SETTLE}
              className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]"
            >
              {ABOUT_DATA.eyebrow}
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.06 }}
              className="font-display text-xl sm:text-2xl lg:text-[26px] xl:text-[29px] font-semibold tracking-tight text-[#161b22] leading-tight"
            >
              <span className="sm:whitespace-nowrap">
                “{ABOUT_DATA.headlineLine1}”
              </span>
              <span className="block italic text-[var(--brand-teal)] mt-1">
                {ABOUT_DATA.headlineLine2}
              </span>
            </motion.h2>

            <div className="space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-[#4f5764]">
              {ABOUT_DATA.paragraphs.map((paragraph, index) => (
                <motion.p
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ ...SPRING_SETTLE, delay: 0.1 + index * 0.06 }}
                >
                  {paragraph}
                </motion.p>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.26 }}
              className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#dfd6c7]"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-teal)]">
                  Our Vision
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5a6270]">
                  {ABOUT_DATA.vision}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
                  Our Mission
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5a6270]">
                  {ABOUT_DATA.mission}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Original-Location Navy Blue Horizontal Strip (edge-to-edge on mobile, flush in column on sm+) */}
          <div className="-mx-3.5 w-[calc(100%+1.75rem)] sm:mx-0 sm:w-full bg-[#0A2240] border-t-2 border-[var(--skeleton-accent)] px-2 py-3 sm:px-3 sm:py-3.5 grid grid-cols-3 divide-x divide-white/15">
            {ABOUT_DATA.stats.map((stat, idx) => {
              const StatIcon = STAT_ICONS[idx] ?? Route;
              return (
                <div
                  key={stat.label}
                  className="px-1.5 sm:px-3 flex flex-col items-center justify-center text-center min-w-0"
                >
                  <div className="inline-flex items-center justify-center gap-1.5">
                    <StatIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--skeleton-accent)] shrink-0" />
                    <p className="font-display text-base sm:text-xl font-bold tracking-tight text-white leading-none">
                      {stat.value}
                    </p>
                  </div>
                  <p className="text-[10px] sm:text-[11px] font-medium text-white/80 leading-tight mt-1">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Single-Card Horizontal Snap Carousel (sm:hidden) */}
        <div className="sm:hidden flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-teal)]">
              Why Choose Us · {activeSlide + 1}/{totalMobileSlides}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollSnapTrack(-1)}
                aria-label="Previous pillar card"
                className="h-7 w-7 rounded-full border border-[#cfc3af] bg-white text-[#161b22] flex items-center justify-center cursor-pointer transition-colors hover:border-[#161b22]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollSnapTrack(1)}
                aria-label="Next pillar card"
                className="h-7 w-7 rounded-full bg-[#161b22] text-white flex items-center justify-center cursor-pointer transition-colors hover:bg-black"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={snapRef}
            onScroll={handleSnapScroll}
            onTouchStart={() => setIsMobilePaused(true)}
            onTouchEnd={() => setIsMobilePaused(false)}
            onMouseEnter={() => setIsMobilePaused(true)}
            onMouseLeave={() => setIsMobilePaused(false)}
            aria-label="Radha Travel service pillars single-card snap slider"
            className="w-full flex items-stretch gap-4 overflow-x-auto snap-x snap-mandatory pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {cards.map((_, idx) => renderMobileAdCard(idx, "main"))}

            <a
              href="#contact-section"
              className="relative overflow-hidden w-full min-h-[138px] snap-center snap-always shrink-0 rounded-[20px] bg-[#234d8c] p-4 flex flex-col justify-between gap-3 text-white shadow-[0_14px_30px_rgba(35,77,140,0.22)] active:scale-[0.985] transition-transform"
            >
              <img
                src="/images/packages/hampi.webp"
                alt="Book a Journey with Radha Travels"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#234d8c] via-[#2c5da8]/90 to-[#234d8c]/45"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f5b700] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#06214c]">
                  Pune &amp; Mumbai Departures
                </span>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold tracking-tight leading-snug">
                    Book a Journey
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-white/90">
                    AC Force Urbania, Sleeper &amp; Mono Buses Ready.
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#f5b700] text-[#06214c] px-3.5 py-1.5 text-[11px] font-bold shadow-sm whitespace-nowrap">
                  Enquire Now
                  <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
            </a>

            {/* Seamless clone of Slide 1 so auto-slide flows 1→2→3→4→5→6→1 strictly in one direction */}
            {renderMobileAdCard(0, "clone")}
          </div>

          {/* Minimal Dot Indicators */}
          <div className="flex items-center justify-center gap-1.5 pt-0.5">
            {Array.from({ length: totalMobileSlides }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  activeSlide === idx
                    ? "w-5 bg-[var(--brand-teal)]"
                    : "w-1.5 bg-[#cfc3af]"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Desktop/Tablet Right Column: Staggered 3-Stack Bento Grid (hidden sm:grid) */}
        <div className="hidden sm:grid lg:col-span-7 sm:grid-cols-3 gap-4 lg:gap-5 items-start self-center">
          <div className="flex flex-col gap-4 lg:gap-5">
            {renderCard(0, 0.08, "w-full min-h-[152px]")}
            {renderCard(3, 0.22, "w-full sm:w-[86%] sm:ml-auto min-h-[178px]")}
          </div>

          <div className="flex flex-col gap-4 lg:gap-5 sm:mt-10 lg:mt-12">
            {renderCard(1, 0.14, "w-full min-h-[192px]")}

            <motion.a
              href="#contact-section"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...SPRING_SETTLE, delay: 0.28 }}
              whileHover={{ y: -5, scale: 1.03, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.96, transition: SPRING_TACTILE }}
              className="w-full min-h-[128px] rounded-[22px] bg-[#f5b700] p-5 flex flex-col items-center justify-center gap-2 text-[#06214c] text-center shadow-sm transition-colors hover:bg-[#e2a900]"
            >
              <div className="h-9 w-9 rounded-xl bg-[#06214c]/12 flex items-center justify-center">
                <ArrowUpRight className="h-5 w-5" />
              </div>
              <span className="font-display text-sm font-bold tracking-wide">
                Book a Journey
              </span>
            </motion.a>
          </div>

          <div className="flex flex-col gap-4 lg:gap-5">
            {renderCard(2, 0.18, "w-full sm:w-[88%] sm:mr-auto min-h-[186px]")}
            {renderCard(4, 0.32, "w-full min-h-[144px]")}
          </div>
        </div>
      </div>
    </section>
  );
}
