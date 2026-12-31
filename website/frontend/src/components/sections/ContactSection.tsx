import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

/**
 * Page 6 — Direct Contact Hub (Phone, Email, Hadapsar Pune Office & WhatsApp)
 */
export function ContactSection() {
  return (
    <section
      id="contact-section"
      aria-label="Contact Radha Travel"
      className="scroll-mt-16 w-full bg-transparent border-t border-[#e1d4bc]/65 py-9 sm:py-14 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
        {/* Left Column: Heading & Quick Direct Actions */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={SPRING_SETTLE}
          className="lg:col-span-5 flex flex-col items-start gap-3 sm:gap-4"
        >
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
            Contact Us
          </span>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#161b22]">
            Feel Free To Reach &amp; Contact Us!
          </h2>

          <p className="text-xs sm:text-base text-[#5a6270] leading-relaxed">
            Need a bus, Tempo Traveller, or Force Urbania in Pune or across
            Maharashtra? Connect directly with {RADHA_BRAND.leader} by phone,
            email, or WhatsApp for quick availability and rates.
          </p>

          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-0.5">
            <motion.a
              href={buildWhatsAppUrl(
                "Hello Radha Travel, I want to enquire about booking a vehicle."
              )}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -2, scale: 1.02, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#16a34a] px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-[#15803d]"
            >
              <WhatsAppIcon className="h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0" />
              Chat on WhatsApp
            </motion.a>

            <motion.a
              href={`tel:+${RADHA_BRAND.phoneRaw}`}
              whileHover={{ y: -2, scale: 1.02, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[#cfc3af] bg-white px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#161b22] whitespace-nowrap transition-colors hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
            >
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[var(--skeleton-accent)]" />
              Call Now
            </motion.a>
          </div>
        </motion.div>

        {/* Right Column: Compact Contact Bento Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={SPRING_SETTLE}
          className="lg:col-span-7 grid grid-cols-2 gap-2 sm:gap-3"
        >
          {RADHA_BRAND.contacts.map((contact) => (
            <a
              key={contact.id}
              href={`tel:+${contact.raw}`}
              className="rounded-xl sm:rounded-2xl border border-[#dfd6c7] bg-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2 sm:gap-3 transition-all hover:border-[var(--skeleton-accent)] hover:shadow-sm min-w-0"
            >
              <div className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-lg sm:rounded-xl border border-[#e5ddd0] bg-[#faf7f2] text-[var(--brand-teal)] flex items-center justify-center">
                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10.5px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.1em] text-[#5a6270] truncate leading-tight">
                  {contact.label}
                </p>
                <p className="mt-0.5 font-display text-[11px] min-[390px]:text-[12px] sm:text-base font-semibold text-[#161b22] whitespace-nowrap leading-tight">
                  {contact.display}
                </p>
              </div>
            </a>
          ))}

          <a
            href={`mailto:${RADHA_BRAND.email}`}
            className="rounded-xl sm:rounded-2xl border border-[#dfd6c7] bg-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2 sm:gap-3 transition-all hover:border-[var(--skeleton-accent)] hover:shadow-sm min-w-0"
          >
            <div className="h-7 w-7 sm:h-9 sm:w-9 shrink-0 rounded-lg sm:rounded-xl border border-[#e5ddd0] bg-[#faf7f2] text-[var(--skeleton-accent)] flex items-center justify-center">
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] sm:text-[10.5px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.1em] text-[#5a6270] leading-tight">
                Office Email
              </p>
              <p className="mt-0.5 font-display text-[11px] min-[390px]:text-[12px] sm:text-base font-semibold text-[#161b22] truncate leading-tight">
                {RADHA_BRAND.email}
              </p>
            </div>
          </a>

          <div className="col-span-2 rounded-2xl border border-[#183b66] bg-gradient-to-br from-[#0A2240] to-[#0f345d] p-3.5 sm:p-5 text-white flex flex-col gap-3.5 shadow-[0_14px_34px_rgba(10,34,64,0.18)] transition-all hover:border-[#25528a]">
            <div className="flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <MapPin className="h-4.5 w-4.5 sm:h-5 sm:w-5 shrink-0 text-white" />
                <div className="min-w-0">
                  <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#f5b700] leading-tight">
                    Office Address
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white leading-snug">
                    {RADHA_BRAND.address}
                  </p>
                </div>
              </div>

              <a
                href="https://www.google.com/maps/place/Radha+Travel/@18.5194551,73.9770114,1164m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3bc2e984c247009f:0x75b308fb616cb8d!8m2!3d18.51945!4d73.9795863!16s%2Fg%2F11xt9dz_tt?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/12 hover:bg-white/20 px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors"
              >
                View Map
                <ArrowUpRight className="h-3.5 w-3.5 text-[#f5b700]" />
              </a>
            </div>

            <div className="w-full h-44 sm:h-52 rounded-xl overflow-hidden border border-white/15 bg-[#07182e]">
              <iframe
                title="Radha Travel Hadapsar Pune Location Map"
                src="https://maps.google.com/maps?q=18.51945,73.9795863&z=16&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
                allowFullScreen
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
