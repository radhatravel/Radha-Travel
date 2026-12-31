import { useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Menu, Phone, X } from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

const NAV_LINKS = [
  { label: "Home", href: "#hero-section" },
  { label: "Packages", href: "#packages" },
  { label: "About Us", href: "#about" },
  { label: "Services", href: "#bus-services" },
  { label: "Gallery", href: "#gallery" },
  { label: "Blog", href: "#blogs" },
  { label: "Contact", href: "#contact" },
] as const;

interface NavbarProps {
  activeHref?: string;
  onNavigateSection?: (sectionHash: string) => void;
}

export function Navbar({ activeHref, onNavigateSection }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={SPRING_SETTLE}
      className="sticky top-0 z-40 w-full bg-transparent md:bg-[#fdfaf3]/88 md:backdrop-blur-md md:border-b md:border-[#e1d4bc]/80"
    >
      {/* Mobile Stepped Floating Pill Navbar */}
      <div className="md:hidden w-full px-2.5 pt-2 pb-1.5">
        {/* Stepped White Pill Container */}
        <div className="relative flex items-end drop-shadow-[0_10px_24px_rgba(6,33,76,0.2)]">
          {/* Raised Left Logo Shoulder */}
          <a
            href="#hero-section"
            onClick={() => {
              setMobileOpen(false);
              onNavigateSection?.("#hero-section");
            }}
            className="h-14 bg-white rounded-l-[22px] pl-3 pr-1.5 flex items-center shrink-0"
          >
            {!logoError ? (
              <img
                src={RADHA_BRAND.logoUrl}
                alt={`${RADHA_BRAND.name} — ${RADHA_BRAND.subtitle}`}
                onError={() => setLogoError(true)}
                className="h-11 w-auto object-contain object-left shrink-0"
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="h-8 w-8 rounded-xl bg-[var(--brand-teal)] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                  RT
                </span>
                <span className="font-display text-xs font-bold text-[#06214c] whitespace-nowrap">
                  {RADHA_BRAND.name}
                </span>
              </div>
            )}
          </a>

          {/* Smooth S-Curve Step Connector (56px tall -> 44px lower bar) */}
          <svg
            viewBox="0 0 22 56"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-14 w-[22px] shrink-0 -mx-px block"
          >
            <path
              d="M 0,0 C 11,0 11,12 22,12 L 22,56 L 0,56 Z"
              fill="#ffffff"
            />
          </svg>

          {/* Lower Right Pill Bar */}
          <div className="flex-1 h-11 bg-white rounded-r-[22px] pr-1 pl-0.5 flex items-center justify-end gap-1.5 min-w-0">
            <a
              href={buildWhatsAppUrl(
                "Hello Radha Travel, I would like to get a quote for a bus/tempo traveller booking."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-full bg-[#16a34a] text-white text-[11px] font-semibold shadow-2xs transition-colors hover:bg-[#15803d] shrink-0"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>

            <a
              href={RADHA_BRAND.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Radha Travel on Instagram"
              title="Instagram"
              className="h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-[#06214c] flex items-center justify-center transition-colors hover:border-[#f5b700] hover:bg-[#fef7dc] shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="h-9.5 w-9.5 rounded-[13px] bg-[#234d8c] hover:bg-[#1b3d70] text-white flex items-center justify-center shadow-xs cursor-pointer transition-colors shrink-0"
            >
              {mobileOpen ? (
                <X className="h-4.5 w-4.5" />
              ) : (
                <Menu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Navbar (md+) */}
      <div className="hidden md:flex w-full max-w-[1320px] mx-auto px-8 lg:px-12 h-[72px] items-center justify-between gap-4">
        {/* Brand Logo */}
        <motion.a
          href="#hero-section"
          onClick={() => onNavigateSection?.("#hero-section")}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={SPRING_TACTILE}
          className="flex items-center gap-2.5 min-w-0 shrink-0"
        >
          {!logoError ? (
            <img
              src={RADHA_BRAND.logoUrl}
              alt={`${RADHA_BRAND.name} — ${RADHA_BRAND.subtitle}`}
              onError={() => setLogoError(true)}
              className="h-15 w-auto object-contain object-left shrink-0"
            />
          ) : (
            <div className="flex items-center gap-2">
              <span className="h-9 w-9 rounded-xl bg-[var(--brand-teal)] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                RT
              </span>
              <div className="leading-tight min-w-0">
                <span className="block font-display text-lg font-semibold tracking-tight text-[#161b22] whitespace-nowrap">
                  {RADHA_BRAND.name}
                </span>
                <span className="block text-[11px] font-medium tracking-wide text-[#6b7280]">
                  {RADHA_BRAND.subtitle}
                </span>
              </div>
            </div>
          )}
        </motion.a>

        {/* Center Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 lg:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigateSection?.(link.href)}
                className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[#06214c]/10 text-[#06214c]"
                    : "text-[#47505e] hover:text-[#161b22] hover:bg-[#ede6da]/75"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={`tel:+${RADHA_BRAND.phoneRaw}`}
            className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-[#161b22] hover:text-[var(--skeleton-accent)] px-3.5 py-2 rounded-full border border-[#dfd6c7] bg-white/80 transition-colors"
          >
            <Phone className="h-3.5 w-3.5 text-[var(--skeleton-accent)]" />
            {RADHA_BRAND.phoneDisplay}
          </a>

          <motion.a
            href={buildWhatsAppUrl(
              "Hello Radha Travel, I would like to get a quote for a bus/tempo traveller booking."
            )}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_TACTILE}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-full bg-[#16a34a] text-white text-sm font-semibold shadow-xs transition-colors hover:bg-[#15803d]"
          >
            <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
            <span>WhatsApp</span>
          </motion.a>

          <motion.a
            href={RADHA_BRAND.socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Radha Travel on Instagram"
            title="Instagram"
            whileHover={{ scale: 1.06, y: -1 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_TACTILE}
            className="h-9 w-9 rounded-full border border-[#dfd6c7] bg-white text-[#06214c] flex items-center justify-center shadow-2xs transition-colors hover:border-[#f5b700] hover:bg-[#fef7dc]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </motion.a>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING_SETTLE}
            className="md:hidden overflow-hidden mx-2.5 mb-2 rounded-2xl border border-slate-200/90 bg-white/98 backdrop-blur-md shadow-xl px-3.5 pb-3.5 pt-2.5"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeHref === link.href;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateSection?.(link.href);
                    }}
                    className={`px-3 py-2.5 rounded-xl text-sm font-semibold ${
                      isActive
                        ? "bg-[#06214c]/10 text-[#06214c]"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <div className="mt-1 flex flex-col gap-1.5">
                {RADHA_BRAND.contacts.map((contact) => (
                  <a
                    key={contact.id}
                    href={`tel:+${contact.raw}`}
                    className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-[#06214c] bg-[#fef7dc]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#c58800]" />
                      {contact.display}
                    </span>
                    <span className="text-[11px] font-medium text-[#5a6270]">
                      {contact.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Scroll-Linked Navy & Gold Progress Hairline (Desktop) */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="hidden md:block h-[2.5px] w-full origin-left bg-gradient-to-r from-[#234d8c] via-[#f5b700] to-[#234d8c]"
      />
    </motion.header>
  );
}
