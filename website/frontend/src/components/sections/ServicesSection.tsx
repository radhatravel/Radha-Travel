import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  FAQS,
  FEATURED_FLEET,
  buildWhatsAppUrl,
} from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

const MASK_REVEAL_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

function FleetCardItem({
  vehicle,
  index,
  immediate,
}: {
  vehicle: (typeof FEATURED_FLEET)[number];
  index: number;
  immediate: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, amount: 0.05 });
  const revealed = immediate || inView;
  const [failed, setFailed] = useState(false);

  const delay = index * 0.22;

  return (
    <div
      ref={cardRef}
      className="h-full md:last:odd:col-span-2 md:last:odd:w-full md:last:odd:max-w-[calc(50%-0.875rem)] md:last:odd:mx-auto"
    >
      <motion.article
        initial={{ opacity: 0, y: 28 }}
        animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
        transition={{ duration: 1.4, delay, ease: MASK_REVEAL_EASE }}
        whileHover={{ y: -6, transition: SPRING_TACTILE }}
        className="group h-full rounded-[22px] bg-white border border-[#dfd6c7] overflow-hidden flex flex-col justify-between shadow-2xs transition-shadow hover:border-[#cfc3af] hover:shadow-[0_18px_36px_rgba(22,27,34,0.08)]"
      >
        <div>
          <div className="relative aspect-[1600/683] w-full overflow-hidden border-b border-[#efe7d8] bg-[#5c081a]">
            {failed ? (
              <div className="h-full w-full bg-gradient-to-br from-[#f2ece1] to-[#e6ddd0] flex items-center justify-center text-[var(--brand-teal)]">
                <Bus className="h-12 w-12" />
              </div>
            ) : (
              <motion.div
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={
                  revealed
                    ? { clipPath: "inset(0 0% 0 0)" }
                    : { clipPath: "inset(0 100% 0 0)" }
                }
                transition={{
                  duration: 2.1,
                  delay: delay + 0.18,
                  ease: MASK_REVEAL_EASE,
                }}
                className="h-full w-full"
              >
                <motion.img
                  src={vehicle.image}
                  alt={vehicle.name}
                  loading="lazy"
                  decoding="async"
                  onError={() => setFailed(true)}
                  initial={{ scale: 1.12 }}
                  animate={revealed ? { scale: 1 } : { scale: 1.12 }}
                  transition={{
                    duration: 2.4,
                    delay: delay + 0.18,
                    ease: MASK_REVEAL_EASE,
                  }}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </motion.div>
            )}
          </div>

          <div className="p-5 sm:p-6 flex flex-col gap-3">
            <div className="overflow-hidden">
              <motion.div
                initial={{ y: "100%", opacity: 0 }}
                animate={
                  revealed ? { y: 0, opacity: 1 } : { y: "100%", opacity: 0 }
                }
                transition={{
                  duration: 1.25,
                  delay: delay + 0.45,
                  ease: MASK_REVEAL_EASE,
                }}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <h3 className="font-display text-lg sm:text-xl font-semibold text-[#161b22]">
                  {vehicle.name}
                </h3>
                <span className="inline-flex items-center rounded-full bg-[var(--brand-teal)] px-3 py-1 text-xs font-semibold text-white whitespace-nowrap">
                  {vehicle.priceLabel}
                </span>
              </motion.div>
            </div>

            <motion.div
              initial={{ clipPath: "inset(0 0 100% 0)", opacity: 0 }}
              animate={
                revealed
                  ? { clipPath: "inset(0 0 0% 0)", opacity: 1 }
                  : { clipPath: "inset(0 0 100% 0)", opacity: 0 }
              }
              transition={{
                duration: 1.35,
                delay: delay + 0.65,
                ease: MASK_REVEAL_EASE,
              }}
              className="flex flex-col gap-3"
            >
              <p className="text-xs sm:text-sm leading-relaxed text-[#5a6270]">
                {vehicle.summary}
              </p>
              <ul className="flex flex-wrap gap-1.5 pt-1">
                {vehicle.specs.map((spec) => (
                  <li
                    key={spec}
                    className="inline-flex items-center gap-1 rounded-full bg-[#faf7f2] border border-[#e8dfd1] px-2.5 py-1 text-[11px] font-medium text-[#3a4250]"
                  >
                    <CheckCircle2 className="h-3 w-3 text-[var(--skeleton-accent)]" />
                    {spec}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{
            duration: 1.1,
            delay: delay + 0.85,
            ease: MASK_REVEAL_EASE,
          }}
          className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1"
        >
          <a
            href={buildWhatsAppUrl(
              `Hello Radha Travel, I want to enquire about ${vehicle.name}.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#16a34a] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#15803d]"
          >
            <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
            Book on WhatsApp
          </a>
        </motion.div>
      </motion.article>
    </div>
  );
}

/**
 * Shared 2-column responsive fleet showcase grid with reliable mask reveal animations.
 */
export function FleetCardGrid({ immediate = false }: { immediate?: boolean }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
      {FEATURED_FLEET.map((vehicle, index) => (
        <FleetCardItem
          key={vehicle.id}
          vehicle={vehicle}
          index={index}
          immediate={immediate}
        />
      ))}
    </div>
  );
}

/**
 * Shared FAQ accordion used by both ServicesSection and BusServicesPage.
 */
export function RentalFaqList() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-3">
      {FAQS.map((faq, index) => {
        const isOpen = openFaqIndex === index;
        return (
          <div
            key={faq.question}
            className="rounded-2xl bg-white border border-[#dfd6c7] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenFaqIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#faf7f2] transition-colors"
            >
              <span className="text-sm sm:text-base font-semibold text-[#161b22]">
                {faq.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#5a6270] transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[var(--skeleton-accent)]" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={SPRING_SETTLE}
                  className="overflow-hidden"
                >
                  <p className="px-5 pb-4 text-sm leading-relaxed text-[#5a6270]">
                    {faq.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Page 5 — Services & Fleet Cards
 * Styled with warm sandstone linen surfaces, Fraunces display typography, and peacock-teal accents.
 */
export function ServicesSection() {
  return (
    <section
      id="services-section"
      aria-label="Radha Travel Services and Fleet"
      className="scroll-mt-16 w-full bg-[#f7efe0]/60 border-t border-[#e1d4bc]/65 pt-11 pb-5 sm:pt-18 sm:pb-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-10 sm:gap-14">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl flex flex-col gap-3">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Our Fleet &amp; Rental Services
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#161b22]">
              Radha Travel Force Urbania, Mono Bus &amp; Sleeper Rentals in Pune
            </h2>
            <p className="text-sm sm:text-base text-[#5a6270] leading-relaxed">
              From 13-seater and 17-seater AC Force Urbania vans to Mono buses and
              AC Sleeper coaches for Pune local and all-India yatras—backed by
              transparent pricing, on-time arrival, and accurate billing.
            </p>
          </div>

          <a
            href="#bus-services"
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-[var(--brand-teal)] hover:bg-[var(--brand-teal-hover)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Full Tariff &amp; Bus Services</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Featured Fleet Cards */}
        <FleetCardGrid />
      </div>
    </section>
  );
}

/**
 * Second-last home page section: Frequently Asked Questions (#faq-section)
 */
export function FaqSection() {
  return (
    <section
      id="faq-section"
      aria-label="Frequently Asked Questions"
      className="scroll-mt-16 w-full bg-[#f7efe0]/60 border-t border-[#e1d4bc]/65 py-11 sm:py-18 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 pt-1">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
            FAQ
          </span>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-[#5a6270]">
            Quick answers about vehicle inspections, included amenities, and
            group luggage support.
          </p>
        </div>

        <div className="lg:col-span-8">
          <RentalFaqList />
        </div>
      </div>
    </section>
  );
}
