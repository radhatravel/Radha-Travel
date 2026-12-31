import { motion } from "framer-motion";
import {
  Building2,
  Bus,
  Headphones,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

const HIGHLIGHTS = [
  { icon: Bus, label: "AC Urbania & Sleeper Bus" },
  { icon: ShieldCheck, label: "Verified Highway Drivers" },
  { icon: Building2, label: "Hotel & Darshan Assist" },
  { icon: Headphones, label: "24/7 Pune Support" },
] as const;

/**
 * SEO & GEO-ready Custom Itinerary Desk band placed directly on the page canvas.
 */
export function HeroBottomCard() {
  return (
    <motion.section
      aria-label="Custom bus rental and yatra itinerary desk in Pune"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_SETTLE, delay: 0.28 }}
      className="w-full py-0.5 sm:py-3"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
        {/* SEO & Geo-Targeted Custom Tour Copy (hidden on mobile first-screen view; shown on sm+ / desktop) */}
        <div className="hidden sm:flex order-2 lg:order-1 lg:col-span-7 flex-col justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--skeleton-accent)]">
              Radha Travels · Hadapsar, Pune
            </p>

            <h1 className="font-display text-lg sm:text-[21px] font-semibold tracking-tight text-[#161b22] leading-snug">
              Explore India with Radha Travels, Pune – Luxury Force Urbania,
              Sleeper and Mono Bus Family &amp; Group Tours Packages.
            </h1>
            <p className="mt-1 text-xs sm:text-[13px] text-[#5a6270] leading-relaxed max-w-2xl">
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

          <div className="grid grid-cols-2 lg:flex lg:flex-nowrap items-center gap-1.5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              if (item.label === "AC Urbania & Sleeper Bus") {
                return (
                  <a
                    key={item.label}
                    href="#bus-services"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd6c7] bg-white/80 px-2.5 py-1 text-[10.5px] sm:text-[11px] font-medium text-[#161b22] min-w-0 lg:whitespace-nowrap transition-colors hover:border-[var(--skeleton-accent)] hover:bg-white"
                  >
                    <Icon className="h-3 w-3 shrink-0 text-[var(--skeleton-accent)]" />
                    <span className="truncate">{item.label}</span>
                  </a>
                );
              }
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd6c7] bg-white/80 px-2.5 py-1 text-[10.5px] sm:text-[11px] font-medium text-[#161b22] min-w-0 lg:whitespace-nowrap"
                >
                  <Icon className="h-3 w-3 shrink-0 text-[var(--skeleton-accent)]" />
                  <span className="truncate">{item.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Direct Pune Advisor & Instant Quote Actions (completes mobile first screen cleanly, right column on desktop) */}
        <div className="order-1 lg:order-2 lg:col-span-5 sm:border-b sm:pb-4 lg:border-b-0 lg:pb-0 lg:border-l border-dashed border-[#cfc3af] lg:pl-7 flex flex-col justify-between gap-2 sm:gap-2.5">
          {/* Directly on page canvas (no outer bg card, no underline line) */}
          <div className="flex flex-col items-start gap-1.5">
            <div className="inline-flex items-center gap-1 rounded-full bg-[#234d8c] border-r-[5px] border-[#f5b700] px-2.5 py-0.5 shadow-2xs">
              <MapPin className="h-2.5 w-2.5 text-white shrink-0" />
              <span className="text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-[0.11em] text-white whitespace-nowrap">
                Booking Desk
              </span>
            </div>

            <p className="font-display text-[15px] sm:text-[17px] font-bold text-[#06214c] leading-tight">
              Speak with {RADHA_BRAND.leader} &amp; Team
            </p>

            {/* Compact Inner Contact Box */}
            <div className="relative w-full rounded-xl border border-[#e7dfd1] bg-white px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-2xs">
              <div
                aria-hidden="true"
                className="hidden min-[360px]:block pointer-events-none absolute inset-y-2 left-1/2 w-px bg-[#e7dfd1]"
              />
              <div className="grid grid-cols-2 gap-x-2.5 sm:gap-x-4 gap-y-1.5 sm:gap-y-2">
                {RADHA_BRAND.contacts.map((contact) => {
                  const ContactIcon =
                    contact.id === "office"
                      ? Building2
                      : contact.id === "booking"
                      ? Headphones
                      : Phone;

                  return (
                    <a
                      key={contact.id}
                      href={`tel:+${contact.raw}`}
                      className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] min-[390px]:text-[12px] sm:text-[13px] font-bold tracking-tight text-[#06214c] hover:text-[var(--skeleton-accent)] transition-colors min-w-0"
                    >
                      <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#e9eff8] text-[#06214c] flex items-center justify-center shrink-0">
                        <ContactIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      </span>
                      <span className="leading-tight min-w-0">
                        <span className="block text-[8px] sm:text-[8.5px] font-bold uppercase tracking-[0.06em] text-[#355070] truncate">
                          {contact.label}
                        </span>
                        <span className="whitespace-nowrap block">
                          {contact.display}
                        </span>
                      </span>
                    </a>
                  );
                })}
                <a
                  href={`mailto:${RADHA_BRAND.email}`}
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] min-[390px]:text-[12px] sm:text-[13px] font-bold text-[#06214c] hover:text-[var(--skeleton-accent)] transition-colors min-w-0"
                >
                  <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#e9eff8] text-[#06214c] flex items-center justify-center shrink-0">
                    <Mail className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </span>
                  <span className="leading-tight min-w-0">
                    <span className="block text-[8px] sm:text-[8.5px] font-bold uppercase tracking-[0.06em] text-[#355070]">
                      Email
                    </span>
                    <span className="truncate block">{RADHA_BRAND.email}</span>
                  </span>
                </a>
              </div>
            </div>
          </div>

          <motion.a
            href={buildWhatsAppUrl(
              "Hello Radha Travel, I want to plan a custom bus/Urbania yatra itinerary from Pune."
            )}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ y: -2, scale: 1.01, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.98 }}
            className="w-full h-9.5 sm:h-11 rounded-xl bg-[#16a34a] px-4 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap shadow-xs transition-colors hover:bg-[#15803d]"
          >
            <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
            <span>Chat on WhatsApp</span>
          </motion.a>
        </div>
      </div>
    </motion.section>
  );
}
