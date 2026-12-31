import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bus,
  CheckCircle2,
  Compass,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  ABOUT_DATA,
  FEATURED_FLEET,
  RADHA_BRAND,
  buildWhatsAppUrl,
} from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

interface AboutPageProps {
  onBack: () => void;
}

const PILLAR_ICONS = [
  Users,
  ShieldCheck,
  Award,
  CheckCircle2,
  Compass,
] as const;

/**
 * Dedicated About Us Page (/about & #about)
 * Presents Radha Travel's story from existing site data, Vision & Mission,
 * Founder Akshay Salunkhe & Pune Booking Leadership, Trust Pillars, and Fleet.
 */
export function AboutPage({ onBack }: AboutPageProps) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % FEATURED_FLEET.length);
    }, 3500);
    return () => window.clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "About Radha Travel Pune | Founder Akshay Salunkhe & 15+ Years Legacy";

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Learn about Radha Travel in Hadapsar, Pune—led by Akshay Salunkhe with 15+ years of trust, 21,000+ completed trips, 30+ AC Urbania, Sleeper & Mono Bus vehicles across Maharashtra & India."
      );
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, []);

  const officeContact = RADHA_BRAND.contacts[0];
  const akshayContact = RADHA_BRAND.contacts[1];
  const deskContact = RADHA_BRAND.contacts[2];

  return (
    <article
      id="about"
      aria-label="About Radha Travel Pune"
      className="min-h-[calc(100vh-4rem)] w-full pb-12 sm:pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-8 sm:gap-12">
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
            Back to Home
          </motion.button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] px-3.5 py-1 text-xs font-semibold tracking-wide text-white">
            <Award className="h-3.5 w-3.5 text-[#f5b700]" />
            15+ Years of Trusted Travel
          </span>
        </div>

        {/* Hero Story Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center border-b border-[#e1d4bc] pb-7 sm:pb-10"
        >
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              {ABOUT_DATA.eyebrow} · Hadapsar, Pune
            </span>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#161b22] leading-[1.15]">
              {ABOUT_DATA.headlineLine1}
              <span className="block text-[#06214c]">
                {ABOUT_DATA.headlineLine2}
              </span>
            </h1>

            <div className="flex flex-col gap-3 text-xs sm:text-[15px] text-[#47505e] leading-relaxed pt-1">
              {ABOUT_DATA.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          {/* Right Highlight Metrics + Visual Banner Card */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-[24px] border border-[#183b66] bg-[#06214c] text-white p-5 sm:p-6 shadow-[0_18px_40px_rgba(6,33,76,0.2)] flex flex-col gap-4">
              <img
                src="/images/packages/hampi.webp"
                alt="Radha Travel heritage tours across India"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
              />
              <div className="relative z-10 flex flex-col gap-3">
                <span className="self-start rounded-full bg-[#f5b700] px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#06214c]">
                  Proven Track Record
                </span>
                <p className="font-display text-lg sm:text-xl font-semibold leading-snug">
                  Serving Pune families, corporate teams &amp; pilgrimage yatras
                  across Maharashtra &amp; India.
                </p>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {ABOUT_DATA.stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl bg-white/10 border border-white/15 p-3 text-center"
                    >
                      <p className="font-display text-lg sm:text-xl font-bold text-[#f5b700]">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-white/80 leading-tight">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-1 flex items-center gap-2 text-xs text-white/85">
                  <MapPin className="h-4 w-4 text-[#f5b700] shrink-0" />
                  <span>{RADHA_BRAND.address}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.header>

        {/* Leadership Section: Founder & Operations Co-Leadership */}
        <section aria-label="Founder and Leadership Team" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Leadership &amp; Management
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
              Founder &amp; Pune Operations Desk
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {/* Founder Card */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="h-12 w-12 rounded-2xl bg-[#06214c] text-[#f5b700] font-display text-lg font-bold flex items-center justify-center shrink-0">
                      AS
                    </span>
                    <div>
                      <span className="inline-block rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#06214c]">
                        Founder &amp; Director
                      </span>
                      <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#06214c]">
                        {RADHA_BRAND.leader}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#47505e] leading-relaxed">
                  Under the visionary leadership of {RADHA_BRAND.leader}, an
                  expert in travel and tourism, Radha Travel has grown in
                  Hadapsar, Pune to deliver safe highway travel, punctual group
                  yatras, clean vehicles, and transparent billing across 25+
                  cities.
                </p>
              </div>

              <div className="pt-3 border-t border-[#efe7da] flex items-center gap-2">
                <a
                  href={`tel:+${akshayContact.raw}`}
                  className="flex-1 min-w-0 h-9.5 px-2.5 sm:px-3.5 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#f5b700] shrink-0" />
                  <span className="truncate">{akshayContact.display}</span>
                </a>
                <a
                  href={buildWhatsAppUrl(
                    `Hello ${RADHA_BRAND.leader}, I would like to connect regarding a trip booking with Radha Travel.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0 h-9.5 px-2.5 sm:px-3.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={RADHA_BRAND.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @travel_with_akshay_09"
                  title="@travel_with_akshay_09"
                  className="h-9.5 w-9.5 shrink-0 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] hover:bg-[#fef7dc] text-[#06214c] inline-flex items-center justify-center transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 text-[#06214c]"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
                <a
                  href={`mailto:${RADHA_BRAND.email}`}
                  aria-label={`Email ${RADHA_BRAND.email}`}
                  title={RADHA_BRAND.email}
                  className="h-9.5 w-9.5 shrink-0 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] hover:bg-[#fef7dc] text-[#06214c] inline-flex items-center justify-center transition-colors"
                >
                  <Mail className="h-4 w-4 text-[#06214c]" />
                </a>
              </div>
            </div>

            {/* Co-Founder & Operations Desk Card */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-12 w-12 rounded-2xl bg-[#fef7dc] border border-[#f5b700]/60 text-[#06214c] font-display text-lg font-bold flex items-center justify-center shrink-0">
                    RT
                  </span>
                  <div>
                    <span className="inline-block rounded-full bg-[#06214c] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#f5b700]">
                      Co-Founder &amp; Operations Desk
                    </span>
                    <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#06214c]">
                      Hadapsar Booking &amp; Dispatch Team
                    </h3>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#47505e] leading-relaxed">
                  Our Hadapsar headquarters and dispatch desk coordinate
                  verified drivers, pre-trip vehicle inspections, itinerary
                  planning, and transparent GST/non-GST billing for family,
                  corporate, and outstation pilgrimage tours.
                </p>
              </div>

              <div className="pt-3 border-t border-[#efe7da] flex flex-wrap items-center gap-2">
                <a
                  href={`tel:+${officeContact.raw}`}
                  className="flex-1 min-w-[140px] h-9.5 px-3 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
                  <span>Office: {officeContact.display}</span>
                </a>
                <a
                  href={`tel:+${deskContact.raw}`}
                  className="flex-1 min-w-[140px] h-9.5 px-3 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
                  <span>Desk: {deskContact.display}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Vision & Mission — Editorial content set directly on page */}
        <section
          aria-label="Vision and Mission"
          className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10 border-y border-[#e1d4bc] py-6 sm:py-8"
        >
          <div className="border-l-4 border-[#06214c] pl-4 sm:pl-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
              Our Vision
            </span>
            <p className="mt-1.5 font-display text-base sm:text-lg font-medium text-[#161b22] leading-relaxed">
              {ABOUT_DATA.vision}
            </p>
          </div>
          <div className="border-l-4 border-[#f5b700] pl-4 sm:pl-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
              Our Mission
            </span>
            <p className="mt-1.5 font-display text-base sm:text-lg font-medium text-[#161b22] leading-relaxed">
              {ABOUT_DATA.mission}
            </p>
          </div>
        </section>

        {/* 5 Core Service Pillars */}
        <section aria-label="Why Travel With Us" className="flex flex-col gap-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Why Families Trust Us
            </span>
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
              Our 5 Core Service Commitments
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {ABOUT_DATA.pillars.map((pillar, index) => {
              const Icon = PILLAR_ICONS[index] ?? ShieldCheck;
              const isLast = index === ABOUT_DATA.pillars.length - 1;
              return (
                <div
                  key={pillar.id}
                  className={`rounded-2xl border border-[#dfd6c7] bg-white p-3.5 sm:p-4.5 shadow-2xs flex flex-col gap-2 sm:gap-2.5 ${
                    isLast ? "col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <span className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-[#06214c] text-[#f5b700] flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </span>
                  <h3 className="font-display text-xs sm:text-base font-bold text-[#06214c] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#5a6270] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Fleet & Links Strip with Full-Bleed Sliding Bus Background */}
        <section className="relative overflow-hidden rounded-[24px] bg-[#06214c] text-white p-6 sm:p-8 lg:p-10 shadow-[0_18px_40px_rgba(6,33,76,0.22)]">
          {/* Background Bus Slideshow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <AnimatePresence initial={false} mode="sync">
              <motion.img
                key={FEATURED_FLEET[activeSlideIndex].id}
                src={FEATURED_FLEET[activeSlideIndex].image}
                alt={FEATURED_FLEET[activeSlideIndex].name}
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                initial={{ x: "100%", opacity: 0.45, scale: 1.04 }}
                animate={{ x: "0%", opacity: 1, scale: 1 }}
                exit={{ x: "-35%", opacity: 0 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </AnimatePresence>
            {/* Brand Navy Scrim so text stays crisp while bus photos slide clearly */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#06214c]/95 via-[#06214c]/80 to-[#06214c]/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06214c]/85 via-transparent to-[#06214c]/40" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl flex flex-col gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5b700]">
                <Bus className="h-3.5 w-3.5" />
                {FEATURED_FLEET.length} Dedicated Vehicle Classes
              </span>
              <h2 className="font-display text-xl sm:text-2xl lg:text-[28px] font-semibold leading-tight">
                Explore Our Pune Fleet &amp; Upcoming Tour Packages
              </h2>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Inspect 13 &amp; 17-seater AC Force Urbania vans, AC Sleeper
                coaches, and Mono buses or check per-seat yatra itineraries.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href="#packages"
                  className="h-10.5 px-5 rounded-xl bg-[#f5b700] hover:bg-[#e2a900] text-[#06214c] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span>Browse Packages</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="#bus-services"
                  className="h-10.5 px-5 rounded-xl border border-white/30 bg-[#06214c]/55 hover:bg-white/15 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>View Fleet &amp; Tariffs</span>
                  <ArrowUpRight className="h-4 w-4 text-[#f5b700]" />
                </a>
              </div>
            </div>

            {/* Active Background Vehicle Caption & Slide Dots */}
            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#06214c]/75 backdrop-blur-sm px-3.5 py-1.5 text-[11px] font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f5b700]" />
                <span>{FEATURED_FLEET[activeSlideIndex].name}</span>
              </span>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Fleet background slides">
                {FEATURED_FLEET.map((vehicle, index) => {
                  const isCurrent = index === activeSlideIndex;
                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(index)}
                      aria-label={`Show ${vehicle.name}`}
                      aria-selected={isCurrent}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        isCurrent
                          ? "w-6 bg-[#f5b700]"
                          : "w-2 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}
