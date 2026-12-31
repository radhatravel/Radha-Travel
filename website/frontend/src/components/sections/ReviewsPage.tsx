import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { RADHA_BRAND } from "../../data/radhaTravelData";
import {
  GOOGLE_PROFILE_URL,
  REVIEW_STORE_EVENT,
  loadPublicReviews,
} from "../../data/reviewSystemStore";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";
import { GoogleBadgeIcon, ReviewsSection } from "./ReviewsSection";

interface ReviewsPageProps {
  onBack: () => void;
}

const VERIFIED_PROFILES = [
  {
    id: "google-maps",
    name: "Google Maps",
    handle: "Hadapsar, Pune Listing",
    href: GOOGLE_PROFILE_URL,
    badgeBg: "bg-white border border-[#e2e8f0]",
  },
  {
    id: "instagram",
    name: "Instagram",
    handle: "@travel_with_akshay_09",
    href: RADHA_BRAND.socials.instagram,
    badgeBg:
      "bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white",
  },
  {
    id: "youtube",
    name: "YouTube",
    handle: "@travel_with_akshay_09",
    href: RADHA_BRAND.socials.youtube,
    badgeBg: "bg-[#ff0000] text-white",
  },
  {
    id: "facebook",
    name: "Facebook",
    handle: "Radha Travels Pune",
    href: RADHA_BRAND.socials.facebook,
    badgeBg: "bg-[#1877f2] text-white",
  },
] as const;

function ProfileGlyph({ id }: { id: (typeof VERIFIED_PROFILES)[number]["id"] }) {
  if (id === "google-maps") {
    return <GoogleBadgeIcon className="h-4.5 w-4.5" />;
  }
  if (id === "instagram") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4.5 w-4.5"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  if (id === "youtube") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4.5 w-4.5">
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.9 28.9 0 0 0 2 12a28.9 28.9 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.9 28.9 0 0 0 22 12a28.9 28.9 0 0 0-.42-4.81ZM10 15.15V8.85L15.45 12 10 15.15Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4.5 w-4.5">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
    </svg>
  );
}

/**
 * Dedicated Reviews & Official Profiles Route (#reviews / /reviews)
 */
export function ReviewsPage({ onBack }: ReviewsPageProps) {
  const [reviews, setReviews] = useState(loadPublicReviews);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "Google Reviews & Verified Profiles | Radha Travels Pune";

    const syncReviews = () => setReviews(loadPublicReviews());
    window.addEventListener(REVIEW_STORE_EVENT, syncReviews);
    window.addEventListener("storage", syncReviews);
    return () => {
      document.title = previousTitle;
      window.removeEventListener(REVIEW_STORE_EVENT, syncReviews);
      window.removeEventListener("storage", syncReviews);
    };
  }, []);

  const totalCount = reviews.length;
  const avgScore =
    totalCount > 0
      ? (
          reviews.reduce((sum, item) => sum + item.rating, 0) / totalCount
        ).toFixed(1)
      : "5.0";

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full pt-4 sm:pt-8 overflow-x-clip">
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </motion.button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] px-3.5 py-1 text-xs font-semibold text-white">
            <ShieldCheck className="h-3.5 w-3.5 text-[#f5b700]" />
            {totalCount} Reviews · {avgScore}/5 Average
          </span>
        </div>

        {/* Real Verified Profiles Directory */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          aria-label="Official Radha Travels Profiles"
          className="flex flex-col gap-4 border-b border-[#e1d4bc] pb-7"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Verified Profiles · {RADHA_BRAND.subtitle}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
              Official Profiles &amp; Customer Reviews
            </h1>
            <p className="text-xs sm:text-sm text-[#5a6270] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[var(--skeleton-accent)] shrink-0" />
              {RADHA_BRAND.address} · 21,000+ Completed Trips
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {VERIFIED_PROFILES.map((profile) => (
              <a
                key={profile.id}
                href={profile.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border border-[#dfd6c7] bg-white p-3 sm:p-3.5 flex items-center justify-between gap-2 shadow-2xs transition-all hover:border-[var(--brand-teal)] hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center shrink-0 ${profile.badgeBg}`}
                  >
                    <ProfileGlyph id={profile.id} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs sm:text-sm font-bold text-[#161b22] truncate">
                      {profile.name}
                    </p>
                    <p className="text-[10.5px] text-[#5a6270] truncate">
                      {profile.handle}
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-[#64748b] shrink-0" />
              </a>
            ))}
          </div>
        </motion.section>
      </div>

      {/* Shared Google Reviews Carousel & Smart Review Generator */}
      <ReviewsSection standalone />
    </div>
  );
}
