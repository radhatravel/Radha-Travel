import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Images,
  Phone,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import {
  loadCrmGallery,
  type CrmGalleryItem,
} from "../../data/crmContentData";
import {
  fetchCloudGalleryItems,
  mergeGalleryWithCloud,
} from "../../data/mediaApi";
import { CRM_STORE_EVENT } from "../../data/crmStore";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

function useLiveGallery(): CrmGalleryItem[] {
  const [localItems, setLocalItems] = useState<CrmGalleryItem[]>(loadCrmGallery);
  const [cloudItems, setCloudItems] = useState<CrmGalleryItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const syncLocal = () => setLocalItems(loadCrmGallery());
    const syncCloud = async () => {
      const remote = await fetchCloudGalleryItems();
      if (!cancelled && remote) {
        setCloudItems(remote);
      }
    };

    const syncAll = () => {
      syncLocal();
      void syncCloud();
    };

    void syncCloud();
    window.addEventListener(CRM_STORE_EVENT, syncAll);
    window.addEventListener("storage", syncLocal);
    return () => {
      cancelled = true;
      window.removeEventListener(CRM_STORE_EVENT, syncAll);
      window.removeEventListener("storage", syncLocal);
    };
  }, []);

  return mergeGalleryWithCloud(localItems, cloudItems);
}

interface AutoFitGalleryImageProps {
  src: string;
  alt: string;
  hoverZoom?: boolean;
  eager?: boolean;
}

/**
 * Auto-adjusts any photo aspect ratio (portrait, square, logo, landscape)
 * inside its card with zero cropping and a soft ambient color backdrop.
 */
export function AutoFitGalleryImage({
  src,
  alt,
  hoverZoom = true,
  eager = false,
}: AutoFitGalleryImageProps) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={`h-full w-full object-contain ${
          hoverZoom
            ? "transition-transform duration-500 group-hover:scale-[1.03]"
            : ""
        }`}
      />
    </div>
  );
}

interface GalleryLightboxProps {
  items: CrmGalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

function GalleryLightbox({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: GalleryLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === "ArrowLeft") {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, items.length, onClose, onChangeIndex]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const active = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-label={active.title}
      className="fixed inset-0 z-50 bg-[#faf7f2]/85 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl rounded-[24px] overflow-hidden bg-white border border-[#dfd6c7] shadow-[0_24px_60px_rgba(22,27,34,0.16)] text-[#161b22]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo preview"
          className="absolute top-3 right-3 z-20 h-9 w-9 rounded-full bg-white/95 hover:bg-[#fef7dc] border border-[#dfd6c7] text-[#161b22] flex items-center justify-center shadow-sm cursor-pointer transition-colors"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="relative h-[min(72vh,540px)] w-full bg-white">
          <AutoFitGalleryImage
            src={active.image}
            alt={active.title}
            hoverZoom={false}
            eager
          />
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((activeIndex - 1 + items.length) % items.length)
                }
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/95 hover:bg-[#fef7dc] border border-[#dfd6c7] text-[#161b22] flex items-center justify-center shadow-sm cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/95 hover:bg-[#fef7dc] border border-[#dfd6c7] text-[#161b22] flex items-center justify-center shadow-sm cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </>
          )}
        </div>

        <div className="px-4 py-3 bg-[#faf7f2] border-t border-[#efe7da] flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#5a6270]">
            Photo {activeIndex + 1} of {items.length}
          </span>
        </div>
      </div>
    </div>
  );
}

interface GallerySectionProps {
  onOpenGallery: () => void;
}

/**
 * Home Page Gallery Section placed after ReviewsSection.
 * Syncs live with CRM Gallery records & featured items.
 */
export function GallerySection({ onOpenGallery }: GallerySectionProps) {
  const galleryItems = useLiveGallery();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const prioritized = [
    ...galleryItems.filter((item) => item.featured),
    ...galleryItems.filter((item) => !item.featured),
  ];

  // Chunk unique photos into up to 3 per slide — never duplicate photos
  const slidePages: CrmGalleryItem[][] = [];
  for (let i = 0; i < prioritized.length; i += 3) {
    slidePages.push(prioritized.slice(i, i + 3));
  }

  const totalSlides = slidePages.length;

  const goToSlide = (targetIdx: number) => {
    const el = trackRef.current;
    if (!el || totalSlides <= 1) return;
    const clamped = ((targetIdx % totalSlides) + totalSlides) % totalSlides;
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setActiveSlide(clamped);
  };

  useEffect(() => {
    if (totalSlides <= 1 || isPaused || lightboxIdx !== null) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % totalSlides;
        const el = trackRef.current;
        if (el) {
          el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
        }
        return next;
      });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [totalSlides, isPaused, lightboxIdx]);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(Math.max(0, Math.min(totalSlides - 1, idx)));
  };

  if (prioritized.length === 0) return null;

  return (
    <section
      id="gallery-section"
      aria-label="Trip and Yatra Photo Gallery"
      className="w-full py-12 sm:py-16 border-t border-[#e1d4bc]/65 bg-[#faf7f2] overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
              Trip &amp; Yatra Gallery
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#161b22]">
              Memorable Journeys &amp; Yatra Highlights
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#5a6270] leading-relaxed">
              Explore highlights from our Pune-departing family yatras, temple
              darshans, coastal holidays, and scenic group tours across India.
            </p>
          </div>

          <motion.a
            href="#gallery"
            onClick={(e) => {
              e.preventDefault();
              onOpenGallery();
            }}
            whileHover={{ y: -2, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-[#06214c] hover:bg-[#041633] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors whitespace-nowrap"
          >
            <Images className="h-4 w-4 text-[#f5b700]" />
            <span>View Full Gallery</span>
            <ArrowUpRight className="h-4 w-4 text-[#f5b700]" />
          </motion.a>
        </div>

        {/* Swipeable 3-Card Slides Carousel */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="flex flex-col gap-4"
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex w-full items-stretch overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {slidePages.map((group, slideIdx) => {
              const gridColsClass =
                group.length === 1
                  ? "grid-cols-1"
                  : group.length === 2
                    ? "grid-cols-1 grid-rows-2 lg:grid-cols-2 lg:grid-rows-1"
                    : "grid-cols-2 lg:grid-cols-3";
              return (
                <div
                  key={`slide-${slideIdx}`}
                  className={`w-full shrink-0 snap-center snap-always grid gap-2.5 sm:gap-4 ${gridColsClass}`}
                >
                  {group.map((item, cardIdx) => {
                    const isWideBottom = group.length === 3 && cardIdx === 2;
                    const globalIdx = prioritized.findIndex(
                      (p) => p.id === item.id
                    );
                    const tileClass =
                      group.length === 1
                        ? "h-full min-h-[240px] max-h-[460px] aspect-[16/10] lg:aspect-[16/9]"
                        : group.length === 2
                          ? "h-full min-h-[160px] aspect-[16/10] lg:aspect-[4/3]"
                          : isWideBottom
                            ? "col-span-2 aspect-[16/10] lg:col-span-1 lg:aspect-[4/3]"
                            : "aspect-[4/5] sm:aspect-[4/3]";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setLightboxIdx(globalIdx >= 0 ? globalIdx : 0)
                        }
                        aria-label={item.title}
                        className={`group relative overflow-hidden rounded-2xl border border-[#dfd6c7]/70 bg-white shadow-2xs cursor-pointer transition-all hover:shadow-[0_14px_30px_rgba(6,33,76,0.16)] ${tileClass}`}
                      >
                        <AutoFitGalleryImage
                          src={item.image}
                          alt={item.title}
                        />
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {totalSlides > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Gallery photo slides"
              >
                {slidePages.map((_, idx) => {
                  const active = idx === activeSlide;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Show gallery slide ${idx + 1}`}
                      aria-selected={active}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        active
                          ? "w-7 bg-[#06214c]"
                          : "w-2 bg-[#dfd6c7] hover:bg-[#06214c]/40"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide - 1)}
                  aria-label="Previous 3 photos"
                  className="h-8.5 w-8.5 rounded-full border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#06214c] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide + 1)}
                  aria-label="Next 3 photos"
                  className="h-8.5 w-8.5 rounded-full border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#06214c] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <GalleryLightbox
        items={prioritized}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </section>
  );
}

interface GalleryPageProps {
  onBack: () => void;
}

/**
 * Dedicated Gallery Page (/gallery & #gallery)
 */
export function GalleryPage({ onBack }: GalleryPageProps) {
  const galleryItems = useLiveGallery();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "Trip Gallery | Radha Travel Pune — Yatra, Temple & Tour Photos";

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Browse scenic trip photos from Radha Travel Pune group tours — Ujjain, Kedarnath, Ayodhya, Kashi, Goa, Kerala, Ganpatipule, and Hampi yatras."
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
      aria-label="Radha Travel Trip and Tour Photo Gallery"
      className="min-h-[calc(100vh-4rem)] w-full pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col gap-7 sm:gap-9">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer hover:border-[#06214c] hover:text-[#06214c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </motion.button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] px-3.5 py-1.5 text-xs font-semibold text-white">
            <Images className="h-3.5 w-3.5 text-[#f5b700]" />
            {galleryItems.length} Curated Photos
          </span>
        </div>

        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex flex-col gap-3 border-b border-[#e1d4bc] pb-6"
        >
          <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
            {RADHA_BRAND.name} · Trip Showcase
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#161b22]">
            Pilgrimage, Coastal &amp; Group Trip Moments
          </h1>
          <p className="text-xs sm:text-sm text-[#47505e] max-w-2xl leading-relaxed">
            Explore sacred yatras, coastal vacations, hill-station trails, and
            heritage expeditions organized by Radha Travel from Hadapsar, Pune.
          </p>
        </motion.header>

        {/* Gallery Grid */}
        {galleryItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd6c7] bg-white p-10 text-center text-xs sm:text-sm text-[#5a6270]">
            No photos uploaded in the gallery yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
            {galleryItems.map((item, idx) => {
              const isLastOrphan =
                idx === galleryItems.length - 1 && idx % 3 === 0;
              const isWideMobile = idx % 3 === 2 || isLastOrphan;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`group relative overflow-hidden rounded-2xl border border-[#dfd6c7]/70 bg-white shadow-2xs cursor-pointer transition-all hover:shadow-[0_14px_30px_rgba(6,33,76,0.16)] ${
                    galleryItems.length === 1
                      ? "col-span-2 md:col-span-3 max-h-[460px] aspect-[16/10] sm:aspect-[16/9]"
                      : isWideMobile
                        ? "col-span-2 aspect-[16/10] md:col-span-1 md:aspect-[4/3]"
                        : "aspect-[4/5] sm:aspect-[4/3]"
                  }`}
                >
                  <AutoFitGalleryImage src={item.image} alt={item.title} />
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom CTA Strip */}
        <section className="rounded-[24px] bg-[#06214c] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-[0_18px_40px_rgba(6,33,76,0.2)]">
          <div className="max-w-xl flex flex-col gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5b700]">
              Ready to Book Your Coach?
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-semibold leading-tight">
              Get Instant Pune Availability &amp; Per-KM Tariff
            </h2>
            <p className="text-xs sm:text-sm text-white/80">
              Message Akshay Salunkhe&apos;s Hadapsar dispatch team for clean,
              well-maintained coaches across Maharashtra &amp; India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={buildWhatsAppUrl(
                "Hello Radha Travel, I viewed your gallery and would like to enquire about coach availability."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10.5 px-5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Chat on WhatsApp</span>
            </a>
            <a
              href={`tel:+${RADHA_BRAND.phoneRaw}`}
              className="h-10.5 px-4 rounded-xl bg-[#f5b700] hover:bg-[#e2a900] text-[#06214c] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{RADHA_BRAND.phoneDisplay}</span>
            </a>
          </div>
        </section>
      </div>

      <GalleryLightbox
        items={galleryItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </article>
  );
}
