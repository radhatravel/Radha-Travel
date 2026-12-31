import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowLeft,
  Bus,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  RADHA_BRAND,
  RATE_TABS,
  type RateTableRow,
  buildWhatsAppUrl,
} from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";
import { FleetCardGrid, RentalFaqList } from "./ServicesSection";

interface BusServicesPageProps {
  onBack: () => void;
}

interface MobileTariffStackCardProps {
  row: RateTableRow;
  index: number;
  headers: string[];
  tabLabel: string;
}

/**
 * Sticky scroll-linked stacking tariff card for mobile viewports.
 * Slides over earlier cards with subtle scale depth as the user scrolls down.
 */
function MobileTariffStackCard({
  row,
  index,
  headers,
  tabLabel,
}: MobileTariffStackCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ["start 20%", "end 8%"],
  });
  const stackScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);

  const cells = [
    { label: headers[1], value: row.col1 },
    { label: headers[2], value: row.col2 },
    { label: headers[3], value: row.col3 },
    ...(row.col4 && headers[4] ? [{ label: headers[4], value: row.col4 }] : []),
  ];

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...SPRING_SETTLE, delay: Math.min(index, 7) * 0.045 }}
      style={{
        top: `${74 + Math.min(index, 6) * 5}px`,
        zIndex: index + 1,
        scale: stackScale,
      }}
      className="sticky origin-top rounded-2xl border border-[#dfd6c7] bg-white p-3.5 shadow-[0_-8px_22px_rgba(22,27,34,0.07)] flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-lg bg-[#faf7f2] border border-[#e6dccb] text-[var(--brand-teal)] flex items-center justify-center shrink-0">
            <Bus className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-sm font-bold text-[#161b22] truncate">
            {row.vehicle}
          </span>
        </div>

        <a
          href={buildWhatsAppUrl(
            `Hello Radha Travel, please share a quote for ${row.vehicle} (${tabLabel}).`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#16a34a] hover:bg-[#15803d] px-3 py-1 text-[11px] font-semibold text-white transition-colors"
        >
          <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
          Enquire
        </a>
      </div>

      <div
        className={`grid gap-2 ${cells.length === 4 ? "grid-cols-2" : "grid-cols-3"
          }`}
      >
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="rounded-xl bg-[#faf7f2]/85 border border-[#e8dfd1] px-2.5 py-2 min-w-0"
          >
            <p className="text-[9.5px] font-semibold uppercase tracking-wide text-[#5a6270] leading-tight">
              {cell.label}
            </p>
            <p className="mt-0.5 font-display text-xs font-bold text-[#161b22]">
              {cell.value}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/**
 * Dedicated Bus Services Route (#bus-services / /bus-services)
 * Showcases all 4 Radha Travels vehicles, Pune local & outstation tariff tables, and rental FAQs.
 */
export function BusServicesPage({ onBack }: BusServicesPageProps) {
  const [activeTabId, setActiveTabId] = useState<string>(RATE_TABS[0].id);
  const primaryContact = RADHA_BRAND.contacts[0];

  const activeRateTab =
    RATE_TABS.find((tab) => tab.id === activeTabId) ?? RATE_TABS[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "Bus Services & Rental Rates Pune | Force Urbania, Sleeper & Mono Bus — Radha Travels";

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Check Radha Travels Pune bus rental rates for 13 & 17-seater AC Force Urbania, AC Sleeper coaches, and Mono buses for local 8Hr/80KM and Maharashtra outstation trips."
      );
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, []);

  return (
    <article
      aria-label="Radha Travels Bus Rental Services and Tariff Rates"
      className="min-h-[calc(100vh-4rem)] w-full pb-12 sm:pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-7 sm:gap-12">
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

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-teal)] px-3.5 py-1 text-xs font-semibold tracking-wide text-white">
            <Bus className="h-3.5 w-3.5 text-amber-300" />
            13–49 Seater Pune Fleet
          </span>
        </div>

        {/* Dedicated Route Editorial Header (directly on warm page canvas) */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center border-b border-[#e1d4bc] pb-6 sm:pb-8"
        >
          <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-3.5">
            <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Radha Travels · Hadapsar, Pune
            </span>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#161b22] leading-[1.14]">
              Force Urbania, AC Sleeper &amp; Mono Bus Rentals in Pune
            </h1>
            <p className="text-xs sm:text-[15px] text-[#5a6270] leading-relaxed max-w-2xl">
              Hire 13 &amp; 17-seater AC Force Urbania vans, AC Sleeper buses,
              Mono buses, and 20–49 seater coaches for Pune local drops,
              corporate travel, weddings, and all-India yatras.
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {[
                "Transparent KM Billing",
                "Verified Drivers",
                "Pre-Trip Bus Inspection",
              ].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#dfd6c7] px-2.5 py-1 text-[10.5px] sm:text-xs font-semibold text-[#161b22]"
                >
                  <ShieldCheck className="h-3 w-3 text-[#c58800] shrink-0" />
                  <span>{badge}</span>
                </span>
              ))}
            </div>

            <div className="pt-1.5 grid grid-cols-2 sm:inline-flex items-center gap-2.5">
              <a
                href={buildWhatsAppUrl(
                  "Hello Radha Travel, I want to book a Force Urbania / Sleeper / Mono Bus from Pune. Please share availability and rates."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0" />
                <span>WhatsApp Quote</span>
              </a>
              <a
                href={`tel:+${primaryContact.raw}`}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl border border-[#dfd6c7] bg-white hover:bg-[#faf7f2] text-[#161b22] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--skeleton-accent)] shrink-0" />
                <span>{primaryContact.display}</span>
              </a>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-5 flex-col gap-3 rounded-2xl bg-gradient-to-br from-[#06214c] to-[#0e3470] text-white p-6 shadow-[0_18px_40px_rgba(6,33,76,0.18)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                Direct Pune Dispatch
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                8Hr Local &amp; Outstation
              </span>
            </div>
            <p className="font-display text-lg font-semibold leading-snug">
              Speak with {RADHA_BRAND.leader} &amp; Team
            </p>
            <div className="flex flex-col gap-2 pt-0.5">
              {RADHA_BRAND.contacts.map((contact) => (
                <a
                  key={contact.id}
                  href={`tel:+${contact.raw}`}
                  className="inline-flex items-center justify-between rounded-xl bg-white/10 hover:bg-white/18 px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-amber-300" />
                    {contact.display}
                  </span>
                  <span className="text-[11px] text-white/75">
                    {contact.label}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </motion.header>

        {/* All 4 Fleet Cards */}
        <section aria-label="Available buses and Force Urbania fleet" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Fleet Lineup
            </span>
            <h2 className="font-display text-xl sm:text-2xl lg:text-3xl font-semibold text-[#161b22]">
              Choose Your Vehicle Category
            </h2>
          </div>

          <FleetCardGrid immediate />
        </section>

        {/* Transparent Bus Tariff & Rate Card (directly on page canvas) */}
        <section
          aria-label="Bus and Tempo Traveller Tariff Rate Card"
          className="flex flex-col gap-5 pt-2"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
                Rate Card
              </span>
              <h2 className="mt-1 font-display text-xl sm:text-2xl lg:text-3xl font-semibold text-[#161b22]">
                Pune Local &amp; Outstation Bus Tariff
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5a6270]">
                Standard base rates from Pune. Toll, state border tax, parking,
                and driver allowance as applicable per itinerary.
              </p>
            </div>

            {/* Category Tabs */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {RATE_TABS.map((tab) => {
                const isActive = tab.id === activeRateTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    className={`rounded-full px-3 py-2 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer text-center whitespace-nowrap ${isActive
                        ? "bg-[var(--brand-teal)] text-white shadow-xs"
                        : "bg-white border border-[#dfd6c7] text-[#3a4250] hover:border-[var(--brand-teal)]"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Sticky Stack Tariff Cards */}
          <div className="md:hidden relative flex flex-col gap-3.5 pb-2">
            {activeRateTab.rows.map((row, index) => (
              <MobileTariffStackCard
                key={`${activeRateTab.id}-${row.vehicle}`}
                row={row}
                index={index}
                headers={activeRateTab.headers}
                tabLabel={activeRateTab.label}
              />
            ))}
          </div>

          {/* Desktop Tariff Table */}
          <div className="hidden md:block w-full overflow-x-auto rounded-2xl border border-[#dfd6c7] bg-white shadow-2xs">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="bg-[#f6efe2] border-b border-[#e6dccb]">
                  {activeRateTab.headers.map((header) => (
                    <th
                      key={header}
                      className="px-4 py-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[#161b22]"
                    >
                      {header}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[#161b22] text-right">
                    Booking
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe7d8] text-xs sm:text-sm">
                {activeRateTab.rows.map((row) => (
                  <tr
                    key={row.vehicle}
                    className="hover:bg-[#faf7f2]/80 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-[#161b22] whitespace-nowrap">
                      {row.vehicle}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#3a4250] whitespace-nowrap">
                      {row.col1}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#3a4250] whitespace-nowrap">
                      {row.col2}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#3a4250] whitespace-nowrap">
                      {row.col3}
                    </td>
                    {row.col4 && (
                      <td className="px-4 py-3 font-medium text-[#3a4250] whitespace-nowrap">
                        {row.col4}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <a
                        href={buildWhatsAppUrl(
                          `Hello Radha Travel, please share a quote for ${row.vehicle} (${activeRateTab.label}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#faf7f2] border border-[#dfd6c7] hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)] px-3 py-1 text-xs font-semibold text-[#161b22] transition-colors"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                        Enquire
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Rental FAQs (second-last) + Direct Contacts (last) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="pb-1">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
                Rental Guidelines
              </span>
              <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold text-[#161b22]">
                Frequently Asked Questions
              </h3>
            </div>
            <RentalFaqList />
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#0A2240] text-white p-6 flex flex-col gap-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
              Pune Booking Desk
            </span>
            <h3 className="font-display text-xl font-semibold">
              Speak Directly with {RADHA_BRAND.leader} &amp; Team
            </h3>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Need custom multi-day marriage buses, corporate monthly shuttles, or
              station pickups? Call our office directly for immediate dispatch.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              {RADHA_BRAND.contacts.map((contact) => (
                <a
                  key={contact.id}
                  href={`tel:+${contact.raw}`}
                  className="inline-flex items-center justify-between rounded-xl bg-white/10 hover:bg-white/18 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-amber-300" />
                    {contact.display}
                  </span>
                  <span className="text-[11px] text-white/75">
                    {contact.label}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}
