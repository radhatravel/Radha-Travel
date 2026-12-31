import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Phone, Tag } from "lucide-react";
import { RADHA_BRAND } from "../../data/radhaTravelData";

interface OfferItem {
  id: string;
  badge: string;
  text: string;
  shortText: string;
  packageSlug: string;
}

const SPECIAL_OFFERS: readonly OfferItem[] = [
  {
    id: "ujjain",
    badge: "Yatra Offer",
    text: "Pune to Ujjain & Omkareshwar Jyotirlinga Yatra from ₹3,999/-",
    shortText: "Ujjain Yatra from ₹3,999/-",
    packageSlug: "ujjain-omkareshwar-yatra",
  },
  {
    id: "matheran",
    badge: "Weekend Deal",
    text: "Pune to Matheran 1-Day AC Tour at ₹1,499/- per person",
    shortText: "Matheran 1-Day Trip ₹1,499/-",
    packageSlug: "matheran-1-day-trip",
  },
  {
    id: "ashtavinayak",
    badge: "Special Yatra",
    text: "Ashtavinayak Sacred Darshan by AC Urbania at ₹3,111/-",
    shortText: "Ashtavinayak Yatra ₹3,111/-",
    packageSlug: "ashtavinayak-darshan-yatra",
  },
  {
    id: "goa",
    badge: "Group Offer",
    text: "Pune to Goa AC Urbania (3D/2N + Stay + Breakfast) ₹6,111/-",
    shortText: "Goa AC Urbania (3D/2N) ₹6,111/-",
    packageSlug: "pune-to-goa-special",
  },
  {
    id: "ganpatipule",
    badge: "Konkan Deal",
    text: "Pune to Ganpatipule Konkan Weekend Tour at ₹4,111/-",
    shortText: "Ganpatipule Tour ₹4,111/-",
    packageSlug: "ganpatipule-special-trip",
  },
];

interface AnnouncementBarProps {
  onSelectOfferSlug?: (slug: string) => void;
}

export function AnnouncementBar({ onSelectOfferSlug }: AnnouncementBarProps) {
  const [offerIndex, setOfferIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOfferIndex((prev) => (prev + 1) % SPECIAL_OFFERS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const currentOffer = SPECIAL_OFFERS[offerIndex];
  const primaryContact = RADHA_BRAND.contacts[0];

  return (
    <div
      role="region"
      aria-label="Special tour offers and booking helpline"
      className="w-full bg-[var(--brand-teal)] text-white border-b border-white/15 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 py-1.5 min-h-[34px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Left/Center: Rotating Special Offer Link */}
        <a
          href={`#package/${currentOffer.packageSlug}`}
          onClick={(e) => {
            if (onSelectOfferSlug) {
              e.preventDefault();
              onSelectOfferSlug(currentOffer.packageSlug);
            }
          }}
          className="group min-w-0 flex-1 flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-xs font-medium text-white/95 hover:text-amber-200 transition-colors"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--skeleton-accent)] px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-white shrink-0">
            <Tag className="h-2.5 w-2.5 shrink-0" />
            <span className="sm:hidden">Offer</span>
            <span className="hidden sm:inline">{currentOffer.badge}</span>
          </span>

          <div className="relative min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                key={currentOffer.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28 }}
                className="flex items-center gap-1 min-w-0"
              >
                <span className="sm:hidden truncate">{currentOffer.shortText}</span>
                <span className="hidden sm:inline truncate">
                  {currentOffer.text}
                </span>
                <ArrowRight className="h-3 w-3 shrink-0 text-amber-300 transition-transform group-hover:translate-x-0.5" />
              </motion.span>
            </AnimatePresence>
          </div>
        </a>

        {/* Right: 1 Important Contact Number */}
        <a
          href={`tel:+${primaryContact.raw}`}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap transition-colors"
        >
          <Phone className="h-3 w-3 text-amber-300 shrink-0" />
          <span className="hidden md:inline text-white/80 font-normal">
            Booking Desk:
          </span>
          <span>{primaryContact.display}</span>
        </a>
      </div>
    </div>
  );
}
