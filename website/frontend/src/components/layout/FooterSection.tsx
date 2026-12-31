import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  FEATURED_FLEET,
  RADHA_BRAND,
  buildWhatsAppUrl,
} from "../../data/radhaTravelData";

interface FooterSectionProps {
  onNavigateSection?: (sectionHash: string) => void;
}

const FOOTER_TRIPS = [
  { slug: "kedarnath-badrinath-2-dham", label: "Kedarnath & Badrinath" },
  { slug: "ujjain-omkareshwar-yatra", label: "Ujjain & Omkareshwar" },
  { slug: "ayodhya-kashi-prayagraj-yatra", label: "Ayodhya & Kashi" },
  { slug: "girnar-dwarka-somnath-yatra", label: "Girnar & Somnath" },
  { slug: "khatu-shyam-special-yatra", label: "Khatu Shyam Yatra" },
  { slug: "jagannath-puri-special-yatra", label: "Jagannath Puri" },
  { slug: "tirupati-balaji-7-temples", label: "Tirupati Balaji" },
  { slug: "akkalkot-srisailam-pithapuram", label: "Akkalkot & Srisailam" },
  { slug: "ashtavinayak-darshan-yatra", label: "Ashtavinayak Darshan" },
  { slug: "kerala-rameshwaram-south-tour", label: "Kerala & Rameshwaram" },
  { slug: "pune-to-goa-special", label: "Pune to Goa Tour" },
  { slug: "ganpatipule-special-trip", label: "Ganpatipule Konkan" },
] as const;

/**
 * Global Footer Section with Deep Charcoal-Teal base & Warm Saffron highlights.
 */
export function FooterSection({ onNavigateSection }: FooterSectionProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer
      aria-label="Radha Travel Footer"
      className="w-full bg-[#11191e] text-[#cbd5e1] pt-4 sm:pt-5 pb-4 sm:pb-5 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 pb-5 sm:pb-6 border-b border-white/10">
        {/* Brand Column */}
        <div className="lg:col-span-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            {!logoError ? (
              <img
                src={RADHA_BRAND.footerLogoUrl}
                alt={`${RADHA_BRAND.name} — ${RADHA_BRAND.subtitle}`}
                onError={() => setLogoError(true)}
                className="h-14 sm:h-16 w-auto object-contain"
              />
            ) : (
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl bg-[var(--skeleton-accent)] text-white font-display font-bold flex items-center justify-center">
                  RT
                </span>
                <div>
                  <p className="font-display text-lg font-semibold text-white">
                    {RADHA_BRAND.name}
                  </p>
                  <p className="text-xs text-white/60">{RADHA_BRAND.tagline}</p>
                </div>
              </div>
            )}
          </div>
          <p className="text-xs sm:text-[13px] leading-snug text-white/70">
            Pune’s premier Bus &amp; Tempo Traveller rental provider based in
            Hadapsar, Pune, operating across all of Maharashtra with clean
            vehicles, experienced drivers, and transparent billing.
          </p>

          <div className="flex items-center gap-2.5 pt-0.5">
            <a
              href={RADHA_BRAND.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Radha Travels on Instagram"
              title="Instagram"
              className="h-8 w-8 rounded-full border border-[#dd2a7b]/35 bg-[#dd2a7b]/15 text-[#f472b6] flex items-center justify-center hover:bg-[#dd2a7b]/25 hover:border-[#dd2a7b]/60 transition-all"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4.5 w-4.5"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <a
              href={RADHA_BRAND.socials.youtube}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Radha Travels on YouTube"
              title="YouTube"
              className="h-8 w-8 rounded-full border border-red-500/35 bg-red-500/15 text-red-400 flex items-center justify-center hover:bg-red-500/25 hover:border-red-500/60 transition-all"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4.5 w-4.5"
              >
                <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.9 28.9 0 0 0 2 12a28.9 28.9 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.9 28.9 0 0 0 22 12a28.9 28.9 0 0 0-.42-4.81ZM10 15.15V8.85L15.45 12 10 15.15Z" />
              </svg>
            </a>

            <a
              href={RADHA_BRAND.socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Radha Travels on Facebook"
              title="Facebook"
              className="h-8 w-8 rounded-full border border-[#3b82f6]/35 bg-[#3b82f6]/15 text-[#60a5fa] flex items-center justify-center hover:bg-[#3b82f6]/25 hover:border-[#3b82f6]/60 transition-all"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4.5 w-4.5"
              >
                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Useful Links + Services (side-by-side 2-col on mobile, separate grid cols on sm+) */}
        <div className="grid grid-cols-2 gap-4 sm:contents">
          {/* Useful Links */}
          <div className="lg:col-span-2 flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-amber-200/90">
              Useful Links
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-white/70">
              <li>
                <a
                  href="#hero-section"
                  onClick={() => onNavigateSection?.("#hero-section")}
                  className="hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#packages"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection?.("#packages");
                  }}
                  className="hover:text-white transition-colors"
                >
                  Packages
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={() => onNavigateSection?.("#about")}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="#bus-services"
                  onClick={() => onNavigateSection?.("#bus-services")}
                  className="hover:text-white transition-colors"
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="#reviews"
                  onClick={() => onNavigateSection?.("#reviews")}
                  className="hover:text-white transition-colors"
                >
                  Reviews
                </a>
              </li>
              <li>
                <a
                  href="#gallery"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection?.("#gallery");
                  }}
                  className="hover:text-white transition-colors"
                >
                  Gallery
                </a>
              </li>
              <li>
                <a
                  href="#blogs"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection?.("#blogs");
                  }}
                  className="hover:text-white transition-colors"
                >
                  Blog
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={() => onNavigateSection?.("#contact")}
                  className="hover:text-white transition-colors"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Our Services */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-amber-200/90">
              Our Services
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-white/70">
              {FEATURED_FLEET.map((item) => (
                <li key={item.id}>
                  <a
                    href="#bus-services"
                    onClick={() => onNavigateSection?.("#bus-services")}
                    className="hover:text-white transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quick Contact */}
        <div className="lg:col-span-3 flex flex-col gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-amber-200/90">
            Quick Contact
          </h3>
          <ul className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-white/70">
            <li className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--skeleton-accent)] mt-0.5" />
              <span>{RADHA_BRAND.address}</span>
            </li>
            {RADHA_BRAND.contacts.map((contact) => (
              <li key={contact.id} className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--skeleton-accent)]" />
                <a
                  href={`tel:+${contact.raw}`}
                  className="hover:text-white transition-colors"
                >
                  {contact.label}: {contact.display}
                </a>
              </li>
            ))}
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[var(--skeleton-accent)]" />
              <a
                href={`mailto:${RADHA_BRAND.email}`}
                className="hover:text-white transition-colors"
              >
                {RADHA_BRAND.email}
              </a>
            </li>
          </ul>

          <a
            href={buildWhatsAppUrl("Hello Radha Travel, I have an enquiry.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex w-fit items-center gap-2 rounded-full bg-[#16a34a] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803d] transition-colors"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0" />
            WhatsApp Us
          </a>
        </div>
      </div>

      {/* Structured & Balanced Popular Trips Strip */}
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 py-3.5 sm:py-4 border-b border-white/10">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200/90">
            Popular Trips &amp; Yatras
          </h3>
          <a
            href="#packages"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection?.("#packages");
            }}
            className="text-[11px] font-semibold text-[#f5b700] hover:underline whitespace-nowrap"
          >
            View All Packages →
          </a>
        </div>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-1.5">
          {FOOTER_TRIPS.map((trip) => (
            <li key={trip.slug} className="min-w-0">
              <a
                href={`#package/${trip.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection?.(`#package/${trip.slug}`);
                }}
                className="inline-flex items-center gap-1.5 max-w-full text-xs text-white/70 hover:text-[#f5b700] transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="h-1 w-1 rounded-full bg-[#f5b700]/80 shrink-0"
                />
                <span className="truncate">{trip.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 pt-3.5 sm:pt-4 flex flex-col gap-2.5 text-[11px] text-white/60">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 pb-2 border-b border-white/10">
          {[
            { label: "Privacy Policy", hash: "#privacy-policy" },
            { label: "Refund Policy", hash: "#refund-policy" },
            { label: "Terms & Conditions", hash: "#terms-and-conditions" },
            { label: "Data Security Policy", hash: "#data-security-policy" },
          ].map((policy) => (
            <a
              key={policy.hash}
              href={policy.hash}
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection?.(policy.hash);
              }}
              className="hover:text-[#f5b700] transition-colors"
            >
              {policy.label}
            </a>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left">
          <p>Copyright © 2026 {RADHA_BRAND.name}. All rights reserved.</p>
          <p>
            Designed &amp; Developed by{" "}
            <span className="font-semibold text-[#f5b700]">AXENOR STUDIO</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
