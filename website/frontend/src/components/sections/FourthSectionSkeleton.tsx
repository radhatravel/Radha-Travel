import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Bus,
  CheckCircle2,
  MapPin,
  Phone,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import {
  SPRING_SETTLE,
  SPRING_TACTILE,
  ShimmerSweep,
} from "../motion/skeletonMotion";

/**
 * Page 4 — Instant WhatsApp Booking & Transparent E-Billing Showcase Banner
 * featuring live mobile quote & itinerary previews in overlapping dual phones.
 */
interface FourthSectionSkeletonProps {
  showSlotLabels?: boolean;
}

export function FourthSectionSkeleton(_props: FourthSectionSkeletonProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const backPhoneY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const frontPhoneY = useTransform(scrollYProgress, [0, 1], [40, -40]);
  const primaryContact = RADHA_BRAND.contacts[0];

  return (
    <section
      ref={sectionRef}
      id="fourth-section"
      aria-label="Instant WhatsApp booking and verified billing"
      className="sm:min-h-[calc(100vh-4rem)] scroll-mt-16 w-full bg-transparent flex items-center overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 pt-10 pb-10 sm:pt-28 sm:pb-20 lg:pt-32 lg:pb-24">
        {/* Main Banner Container (overflow-visible so phones break out of the top edge) */}
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={SPRING_SETTLE}
          className="relative w-full rounded-[24px] sm:rounded-[32px] bg-gradient-to-r from-[#234d8c] via-[#2c5da8] to-[#3972c4] shadow-[0_26px_60px_rgba(35,77,140,0.24)] px-5 py-7 sm:px-10 sm:py-11 lg:px-14 lg:py-14 flex flex-col md:flex-row items-center justify-between gap-9 md:gap-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[32px]"
          >
            <ShimmerSweep delay={0.5} />
          </div>

          {/* Left Content: Instant WhatsApp Booking & E-Billing Copy */}
          <div className="relative z-10 w-full md:w-[55%] flex flex-col items-start gap-3 sm:gap-4">
            <motion.span
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.08 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/12 backdrop-blur-xs border border-[#f5b700]/45 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5b700]"
            >
              <Receipt className="h-3.5 w-3.5 text-[#f5b700]" />
              Instant Quote &amp; Transparent E-Billing
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.14 }}
              className="font-display text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-[1.15]"
            >
              Book AC Urbania &amp; Sleeper Coaches Directly on WhatsApp
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.2 }}
              className="text-xs sm:text-[15px] text-white/90 leading-relaxed max-w-xl"
            >
              Get real-time seat availability, Pune and Mumbai pickup schedules,
              full rate cards, and verified trip receipts sent directly to your
              phone—with clear per-kilometre billing and zero hidden charges.
            </motion.p>

            <motion.ul
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.24 }}
              className="flex flex-wrap items-center gap-2 pt-0.5"
            >
              {[
                "Live Seat & Fare Card",
                "Verified Trip E-Bill",
                "24/7 Highway Assist",
              ].map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] sm:text-xs font-semibold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#f5b700] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </motion.ul>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ ...SPRING_SETTLE, delay: 0.3 }}
              className="mt-2 w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3.5"
            >
              <motion.a
                href={buildWhatsAppUrl(
                  "Hello Radha Travel, please share available seats, bus rates, and pickup details."
                )}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -2, scale: 1.02, transition: SPRING_TACTILE }}
                whileTap={{ scale: 0.96, transition: SPRING_TACTILE }}
                className="h-11 sm:h-12 px-4 sm:px-6 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm transition-colors"
              >
                <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Chat on WhatsApp</span>
              </motion.a>

              <motion.a
                href={`tel:+${primaryContact.raw}`}
                whileHover={{ y: -2, scale: 1.02, transition: SPRING_TACTILE }}
                whileTap={{ scale: 0.96, transition: SPRING_TACTILE }}
                className="h-11 sm:h-12 px-4 sm:px-6 rounded-xl bg-white hover:bg-[#faf7f2] text-[#06214c] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm transition-colors"
              >
                <Phone className="h-4 w-4 text-[#c58800] shrink-0" />
                <span>{primaryContact.display}</span>
              </motion.a>
            </motion.div>
          </div>

          {/* Right Overlapping Dual-Phone Live Previews */}
          <div
            aria-label="Mobile trip itinerary and WhatsApp quote previews"
            className="relative z-10 w-full md:w-[42%] flex justify-center md:justify-end items-end md:-mt-28 lg:-mt-36 md:-mb-4"
          >
            <div className="relative flex items-end justify-center w-[256px] sm:w-[300px] lg:w-[330px] h-[250px] sm:h-[300px] lg:h-[330px]">
              {/* Back Taller Phone Frame: Live Fare & Pickup Card */}
              <motion.div
                style={{ y: backPhoneY }}
                initial={{ opacity: 0, y: 40, rotate: -2 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...SPRING_SETTLE, delay: 0.2 }}
                whileHover={{ y: -10, rotate: -1.5, transition: SPRING_TACTILE }}
                className="relative w-[144px] sm:w-[168px] lg:w-[184px] h-[248px] sm:h-[296px] lg:h-[326px] -translate-x-2 sm:-translate-x-9 rounded-[26px] sm:rounded-[30px] border-[5px] border-[#161b22] bg-[#faf7f2] shadow-[0_18px_40px_rgba(22,27,34,0.22)] p-2.5 sm:p-3 flex flex-col gap-2 overflow-hidden"
              >
                <div className="mx-auto h-2 w-10 rounded-full bg-[#161b22]" />

                <div className="rounded-xl bg-[var(--brand-teal)] px-2.5 py-1.5 text-white flex items-center justify-between">
                  <span className="text-[9px] sm:text-[10px] font-bold tracking-wide">
                    Radha Travels
                  </span>
                  <Bus className="h-3 w-3 text-amber-300" />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg border border-[#dfd6c7] bg-white p-1.5">
                    <p className="text-[8px] font-semibold text-[#5a6270] truncate">
                      Ujjain Yatra
                    </p>
                    <p className="font-display text-[11px] sm:text-xs font-bold text-[var(--skeleton-accent)]">
                      ₹3,999/-
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#dfd6c7] bg-white p-1.5">
                    <p className="text-[8px] font-semibold text-[#5a6270] truncate">
                      Goa Urbania
                    </p>
                    <p className="font-display text-[11px] sm:text-xs font-bold text-[var(--brand-teal)]">
                      ₹6,111/-
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#e6dccb] bg-white p-2 flex flex-col gap-1">
                  <p className="text-[8px] font-bold uppercase tracking-wider text-[var(--brand-teal)] flex items-center gap-1">
                    <MapPin className="h-2.5 w-2.5 text-[var(--skeleton-accent)]" />
                    Pune Pickups
                  </p>
                  <p className="text-[8.5px] sm:text-[9.5px] font-medium text-[#161b22] leading-snug">
                    Hadapsar · Pune RTO · Nashik Phata
                  </p>
                </div>

                <div className="mt-auto rounded-lg bg-[#234d8c] px-2 py-1.5 text-center text-[8.5px] sm:text-[9px] font-semibold text-white flex items-center justify-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-[#f5b700] shrink-0" />
                  <span>Verified Trip E-Bill</span>
                </div>
              </motion.div>

              {/* Front Overlapping Phone Frame: WhatsApp Booking Desk */}
              <motion.div
                style={{ y: frontPhoneY }}
                initial={{ opacity: 0, y: 56, rotate: 2 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...SPRING_SETTLE, delay: 0.32 }}
                whileHover={{ y: -12, scale: 1.03, transition: SPRING_TACTILE }}
                className="relative z-10 w-[132px] sm:w-[150px] lg:w-[164px] h-[220px] sm:h-[256px] lg:h-[282px] -ml-14 sm:-ml-16 rounded-[24px] sm:rounded-[28px] border-[5px] border-[#161b22] bg-gradient-to-b from-[#234d8c] to-[#3367b3] shadow-[0_22px_48px_rgba(22,27,34,0.28)] p-2.5 sm:p-3 flex flex-col items-center justify-between overflow-hidden"
              >
                <ShimmerSweep delay={1.4} />
                <div className="h-2 w-10 rounded-full bg-[#161b22]" />

                <div className="flex flex-col items-center gap-1.5 text-center">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-[#16a34a] shadow-sm flex items-center justify-center">
                    <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <p className="text-[9.5px] sm:text-[10.5px] font-bold text-white leading-tight">
                    WhatsApp Desk
                  </p>
                </div>

                <div className="w-full rounded-xl bg-white/12 border border-white/15 p-2 text-left">
                  <p className="text-[8px] sm:text-[9px] text-white/90 leading-snug">
                    Thank you for connecting with Radha Travels! Share route &amp;
                    date for instant quote.
                  </p>
                </div>

                <div className="w-full rounded-full bg-[#f5b700] px-2 py-1 text-center text-[8.5px] sm:text-[9.5px] font-bold text-[#06214c] whitespace-nowrap">
                  {primaryContact.display}
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
