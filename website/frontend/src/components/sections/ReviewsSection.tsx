import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  PenLine,
  RefreshCw,
  Send,
  Star,
} from "lucide-react";
import {
  GOOGLE_PROFILE_URL,
  REVIEW_STORE_EVENT,
  fetchGooglePlaceReviews,
  generateSeoReview,
  loadAdminConfig,
  loadPublicReviews,
  mergeGoogleAndLocalReviews,
  savePublicReviews,
  type GooglePlaceSummaryData,
  type PublicReview,
  type ReviewAdminConfig,
} from "../../data/reviewSystemStore";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

export function GoogleBadgeIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
    >
      <path
        d="M21.8 12.23c0-.7-.06-1.38-.18-2.03H12v3.84h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.45Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.98-3.46.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.28 13.74a6 6 0 0 1 0-3.48V7.62H2.87a10 10 0 0 0 0 8.76l3.41-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.99 14.76 2 12 2A10 10 0 0 0 2.87 7.62l3.41 2.64c.81-2.41 3.06-4.21 5.72-4.21Z"
        fill="#EA4335"
      />
    </svg>
  );
}

/**
 * Public Google Reviews Carousel & AI Keyword-to-Review Generator (#reviews-section / #reviews)
 */
export function ReviewsSection({ standalone = false }: { standalone?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const wrapTimerRef = useRef<number | null>(null);
  const activeIdxRef = useRef(0);

  const [adminConfig, setAdminConfig] =
    useState<ReviewAdminConfig>(loadAdminConfig);
  const [reviews, setReviews] = useState<PublicReview[]>(loadPublicReviews);
  const [isPaused, setIsPaused] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([
    "Ujjain Trip",
    "Great Experience",
  ]);
  const [comment, setComment] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState(false);

  const clearWrapTimer = () => {
    if (wrapTimerRef.current !== null) {
      window.clearTimeout(wrapTimerRef.current);
      wrapTimerRef.current = null;
    }
  };

  useEffect(() => {
    const syncFromStore = () => {
      setAdminConfig(loadAdminConfig());
      setReviews(loadPublicReviews());
    };
    window.addEventListener(REVIEW_STORE_EVENT, syncFromStore);
    window.addEventListener("storage", syncFromStore);
    return () => {
      clearWrapTimer();
      window.removeEventListener(REVIEW_STORE_EVENT, syncFromStore);
      window.removeEventListener("storage", syncFromStore);
    };
  }, []);

  const [googlePlace, setGooglePlace] = useState<GooglePlaceSummaryData | null>(
    null
  );

  useEffect(() => {
    let active = true;
    fetchGooglePlaceReviews().then((data) => {
      if (active && data?.ok) {
        setGooglePlace(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const enabledKeywords = adminConfig.keywords.filter((k) => k.enabled);

  const displayedReviews = mergeGoogleAndLocalReviews(
    googlePlace?.reviews,
    reviews,
    Boolean(googlePlace?.ok)
  );
  const cardCount = displayedReviews.length;
  const totalReviews =
    googlePlace?.userRatingCount && googlePlace.userRatingCount > 0
      ? googlePlace.userRatingCount
      : cardCount;
  const avgRaw =
    googlePlace?.rating && googlePlace.rating > 0
      ? googlePlace.rating
      : cardCount > 0
        ? displayedReviews.reduce((sum, item) => sum + item.rating, 0) /
          cardCount
        : 5;
  const avgLabel = Number.isInteger(avgRaw) ? `${avgRaw}` : avgRaw.toFixed(1);

  const cloneTail = displayedReviews.slice(0, Math.min(3, cardCount));

  const getCardStep = () => {
    const track = trackRef.current;
    if (!track) return 360;
    const firstCard = track.firstElementChild as HTMLElement | null;
    return (firstCard?.offsetWidth ?? 340) + 16;
  };

  const scrollForwardOne = () => {
    const track = trackRef.current;
    if (!track || cardCount <= 1) return;
    clearWrapTimer();
    const step = getCardStep();
    const current = activeIdxRef.current;

    if (current < cardCount - 1) {
      const next = current + 1;
      track.scrollTo({ left: next * step, behavior: "smooth" });
      activeIdxRef.current = next;
    } else {
      track.scrollTo({ left: cardCount * step, behavior: "smooth" });
      activeIdxRef.current = 0;
      wrapTimerRef.current = window.setTimeout(() => {
        track.scrollTo({ left: 0, behavior: "auto" });
      }, 520);
    }
  };

  const slideTrack = (direction: -1 | 1) => {
    if (direction === 1) {
      scrollForwardOne();
      return;
    }
    const track = trackRef.current;
    if (!track || cardCount <= 1) return;
    clearWrapTimer();
    const step = getCardStep();
    const prevIdx = (activeIdxRef.current - 1 + cardCount) % cardCount;
    track.scrollTo({ left: prevIdx * step, behavior: "smooth" });
    activeIdxRef.current = prevIdx;
  };

  useEffect(() => {
    if (isPaused || formOpen || cardCount <= 1) return;
    const timer = window.setInterval(() => {
      scrollForwardOne();
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isPaused, formOpen, cardCount]);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || cardCount <= 1) return;
    const step = getCardStep();
    if (step <= 0) return;
    const rawIdx = Math.round(track.scrollLeft / step);
    if (rawIdx >= cardCount) {
      activeIdxRef.current = 0;
      if (wrapTimerRef.current === null) {
        wrapTimerRef.current = window.setTimeout(() => {
          track.scrollTo({ left: 0, behavior: "auto" });
          wrapTimerRef.current = null;
        }, 180);
      }
      return;
    }
    activeIdxRef.current = Math.max(0, Math.min(cardCount - 1, rawIdx));
  };

  const toggleKeyword = (label: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleGenerateAiReview = async () => {
    setGenerating(true);
    setGenStatus("");
    const result = await generateSeoReview({
      keywords: selectedKeywords,
      rating,
      authorName,
      config: adminConfig,
    });
    setComment(result.text);
    setGenStatus(
      result.warning
        ? result.warning
        : "Fresh review drafted. Feel free to edit, copy for Google, or post below."
    );
    setGenerating(false);
  };

  const handleCopyReview = async () => {
    if (!comment.trim()) return;
    try {
      await navigator.clipboard.writeText(comment.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();
    if (!cleanName || !cleanComment) return;

    const entry: PublicReview = {
      id: `review-${Date.now()}`,
      authorName: cleanName,
      routeTaken: selectedKeywords[0] || "Radha Travels Tour",
      rating,
      comment: cleanComment,
      timeAgo: "Just now",
      keywordsUsed: selectedKeywords,
      generatedBy: adminConfig.geminiApiKey.trim() ? "gemini" : "local",
    };

    const next = [entry, ...reviews];
    setReviews(next);
    savePublicReviews(next);
    activeIdxRef.current = 0;

    setAuthorName("");
    setComment("");
    setGenStatus("");
    setRating(5);
    setFormOpen(false);
    setNotice(true);
    trackRef.current?.scrollTo({ left: 0, behavior: "smooth" });
    window.setTimeout(() => setNotice(false), 3800);
  };

  return (
    <section
      id={standalone ? undefined : "reviews-section"}
      aria-label="Google Customer Reviews"
      className={`scroll-mt-16 w-full pb-11 sm:pb-16 overflow-x-clip ${
        standalone ? "pt-2 sm:pt-4" : ""
      }`}
    >
      {!standalone && (
        <div
          aria-hidden="true"
          className="w-full border-b border-[#dfd2bc] bg-[#f7efe0]/60 pt-2 sm:pt-4 pointer-events-none select-none overflow-hidden"
        >
          <div className="w-full max-w-[1320px] mx-auto px-2 sm:px-8 lg:px-12 -mb-px">
            <img
              src="/images/temple-skyline.webp"
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-auto max-h-24 sm:max-h-36 lg:max-h-44 object-contain object-bottom mx-auto"
            />
          </div>
        </div>
      )}
      <div
        className={`w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8 ${
          standalone ? "pt-2" : "pt-9 sm:pt-14"
        }`}
      >
        {/* Top Centered Google Review Summary & Controls */}
        <div className="flex flex-col items-center text-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-white border border-[#e6dccb] shadow-xs flex items-center justify-center shrink-0">
              <GoogleBadgeIcon className="h-7 w-7" />
            </div>

            <div className="flex flex-col items-start text-left">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0f172a]">
                  Radha Travels
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#f5b700]/60 bg-[#fef7dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#06214c]">
                  <CheckCircle2 className="h-3 w-3 text-[#c58800]" />
                  Verified
                </span>
              </div>

              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#0f172a]">
                  {avgLabel}
                </span>
                <div
                  className="flex items-center gap-0.5 text-amber-400"
                  aria-label={`${avgLabel} out of 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((starIdx) => (
                    <Star
                      key={starIdx}
                      className={`h-4 w-4 ${
                        starIdx <= Math.round(avgRaw)
                          ? "fill-amber-400 text-amber-400"
                          : "fill-slate-200 text-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs sm:text-sm text-[#475569]">
                  ({totalReviews.toLocaleString("en-IN")} reviews)
                </span>
              </div>
            </div>
          </div>

          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => slideTrack(-1)}
              aria-label="Previous review"
              className="h-9 w-9 rounded-full border border-[#dfd6c7] bg-white text-[#0f172a] flex items-center justify-center shadow-2xs hover:border-[#0f172a]/35 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => slideTrack(1)}
              aria-label="Next review"
              className="h-9 w-9 rounded-full border border-[#dfd6c7] bg-white text-[#0f172a] flex items-center justify-center shadow-2xs hover:border-[#0f172a]/35 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <motion.button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              whileHover={{ scale: 1.02, transition: SPRING_TACTILE }}
              whileTap={{ scale: 0.97 }}
              className="h-9 rounded-full bg-[var(--brand-teal)] hover:bg-[var(--brand-teal-hover)] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center"
            >
              <span>{formOpen ? "Close form" : "Write a review"}</span>
            </motion.button>

            {!standalone ? (
              <a
                href="#reviews"
                className="h-9 rounded-full border border-[#e2e8f0] bg-[#f1f5f9] hover:bg-[#e2e8f0]/80 px-4 text-xs sm:text-sm font-semibold text-[#0f172a] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>All Reviews &amp; Profiles</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <a
                href={googlePlace?.reviewsUri || GOOGLE_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 rounded-full border border-[#e2e8f0] bg-[#f1f5f9] hover:bg-[#e2e8f0]/80 px-4 text-xs sm:text-sm font-semibold text-[#0f172a] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Live Google Customer Summary (Places API New + Attribution) */}
        {googlePlace?.ok && googlePlace.reviewSummary && (
          <div className="mx-auto w-full max-w-4xl rounded-2xl border border-[#e2e8f0] bg-white/95 px-4 sm:px-6 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A2240]">
                <GoogleBadgeIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Google Customer Summary</span>
                {googlePlace.reviewSummaryDisclosure && (
                  <span className="font-semibold normal-case tracking-normal text-[#64748b]">
                    · {googlePlace.reviewSummaryDisclosure}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-[13px] text-[#334155] leading-relaxed">
                {googlePlace.reviewSummary}
              </p>
            </div>
            <a
              href={
                googlePlace.writeAReviewUri ||
                googlePlace.reviewsUri ||
                GOOGLE_PROFILE_URL
              }
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 rounded-full border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#f1f5f9] px-3.5 py-1.5 text-xs font-semibold text-[#0f172a] transition-colors whitespace-nowrap"
            >
              <span>Review on Google</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Submission Toast */}
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mx-auto max-w-lg rounded-full border border-[#f5b700]/60 bg-[#fef7dc] px-4 py-2 text-xs sm:text-sm font-medium text-[#06214c] flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 text-[#c58800] shrink-0" />
              <span>Your review is now live in the carousel.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Smart Keyword Selector + Gemini AI SEO Review Generator */}
        <AnimatePresence initial={false}>
          {formOpen && (
            <motion.form
              onSubmit={handleSubmit}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={SPRING_SETTLE}
              className="overflow-hidden"
            >
              <div className="mx-auto max-w-3xl rounded-2xl border border-[#dfd6c7] bg-white p-4 sm:p-6 shadow-sm flex flex-col gap-4">
                <div className="pb-2 border-b border-[#efe7d8]">
                  <p className="text-xs sm:text-sm font-bold text-[#0f172a]">
                    Select Keywords &amp; Generate AI Review
                  </p>
                  <p className="text-[11px] text-[#5a6270]">
                    Tap a few trip keywords below and generate a fresh SEO
                    review in one click.
                  </p>
                </div>

                {/* Keyword Chips Grid */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[#0f172a]">
                    1. Choose Related Keywords ({selectedKeywords.length}{" "}
                    selected)
                  </span>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {enabledKeywords.map((kw) => {
                      const active = selectedKeywords.includes(kw.label);
                      return (
                        <button
                          key={kw.id}
                          type="button"
                          onClick={() => toggleKeyword(kw.label)}
                          className={`rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? "bg-[var(--brand-teal)] border-[var(--brand-teal)] text-white shadow-2xs"
                              : "bg-[#faf7f2] border-[#dfd6c7] text-[#3a4250] hover:border-[var(--brand-teal)]"
                          }`}
                        >
                          {active ? `✓ ${kw.label}` : `+ ${kw.label}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name + Star Rating + Generate CTA */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5 flex flex-col gap-1">
                    <label
                      htmlFor="g-review-name"
                      className="text-xs font-semibold text-[#0f172a]"
                    >
                      2. Your Name
                    </label>
                    <input
                      id="g-review-name"
                      type="text"
                      required
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="e.g. Swapnil Kulkarni"
                      className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/60 px-3 text-xs sm:text-sm text-[#0f172a] outline-none focus:border-[#0f172a]"
                    />
                  </div>

                  <div className="sm:col-span-3 flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#0f172a]">
                      3. Rating
                    </span>
                    <div className="flex items-center gap-0.5 h-10">
                      {([1, 2, 3, 4, 5] as const).map((starValue) => (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setRating(starValue)}
                          aria-label={`Select ${starValue} star rating`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`h-5 w-5 transition-colors ${
                              starValue <= rating
                                ? "fill-amber-400 text-amber-400"
                                : "fill-slate-200 text-slate-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      onClick={handleGenerateAiReview}
                      disabled={generating}
                      className="w-full h-10 rounded-xl bg-[#0A2240] hover:bg-[#14345c] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {comment ? (
                        <RefreshCw
                          className={`h-3.5 w-3.5 text-white ${
                            generating ? "animate-spin" : ""
                          }`}
                        />
                      ) : (
                        <PenLine className="h-3.5 w-3.5 text-white" />
                      )}
                      <span>
                        {generating
                          ? "Generating..."
                          : comment
                          ? "Regenerate AI Review"
                          : "Generate AI Review"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Generated / Editable Review Box */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="g-review-text"
                      className="text-xs font-semibold text-[#0f172a]"
                    >
                      4. Generated SEO Review (editable)
                    </label>
                    {comment.trim() && (
                      <button
                        type="button"
                        onClick={handleCopyReview}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-teal)] hover:underline cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3 w-3 text-[#c58800]" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy for Google
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <textarea
                    id="g-review-text"
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Select keywords above and tap 'Generate AI Review', or write your own feedback..."
                    className="rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/60 p-3 text-xs sm:text-sm text-[#0f172a] outline-none focus:border-[#0f172a] resize-none"
                  />

                  {genStatus && (
                    <p className="text-[11px] text-[#5a6270]">{genStatus}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a
                    href={GOOGLE_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#5a6270] hover:text-[#1e40af] inline-flex items-center gap-1"
                  >
                    Paste on Google Maps <ExternalLink className="h-3 w-3" />
                  </a>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--skeleton-accent)] hover:bg-[var(--skeleton-accent-hover)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post Review
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Horizontal Scroll-Snap Google Review Cards OR Real Google Profile Showcase */}
        {displayedReviews.length > 0 ? (
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              ...displayedReviews.map((review) => ({ review, key: review.id })),
              ...cloneTail.map((review) => ({
                review,
                key: `${review.id}-loop-clone`,
              })),
            ].map(({ review, key }) => {
            const initial =
              review.authorName.trim().charAt(0).toUpperCase() || "R";

            return (
              <article
                key={key}
                className="w-[84%] sm:w-[360px] lg:w-[390px] shrink-0 snap-start rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] flex flex-col justify-between gap-3.5"
              >
                <div className="flex flex-col gap-3">
                  {/* Author Header + Google G Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {review.avatarUrl ? (
                        <img
                          src={review.avatarUrl}
                          alt={review.authorName}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          className="h-11 w-11 rounded-full object-cover border border-[#e2e8f0] shrink-0"
                        />
                      ) : (
                        <span className="h-11 w-11 rounded-full bg-[#e2e8f0] text-[#334155] font-display text-sm font-bold flex items-center justify-center shrink-0">
                          {initial}
                        </span>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#1e40af] truncate">
                          {review.authorName}
                        </h3>
                        <p className="text-xs text-[#64748b]">
                          {review.timeAgo}
                        </p>
                      </div>
                    </div>

                    <span className="h-7 w-7 rounded-full border border-[#f1f5f9] bg-white shadow-2xs flex items-center justify-center shrink-0">
                      <GoogleBadgeIcon className="h-4 w-4" />
                    </span>
                  </div>

                  {/* 5 Stars */}
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`h-4 w-4 ${
                          starIdx <= review.rating
                            ? "fill-amber-400 text-amber-400"
                            : "fill-slate-200 text-slate-200"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Review Copy */}
                  <p className="text-xs sm:text-sm leading-relaxed text-[#334155] line-clamp-4">
                    {review.comment}
                  </p>
                </div>

                {/* Card Footer: Verified Yatri + View on Google */}
                <div className="pt-3 border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#f5b700]/60 bg-[#fef7dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#06214c]">
                    <CheckCircle2 className="h-3 w-3 text-[#c58800]" />
                    Verified Yatri
                  </span>

                  <a
                    href={review.profileUrl || googlePlace?.reviewsUri || GOOGLE_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#64748b] hover:text-[#1e40af] transition-colors whitespace-nowrap"
                  >
                    View on Google →
                  </a>
                </div>
              </article>
            );
          })}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl rounded-[22px] border border-[#e2e8f0] bg-white p-6 sm:p-7 shadow-[0_8px_24px_rgba(15,23,42,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="h-7 w-7 rounded-full border border-[#e2e8f0] bg-white flex items-center justify-center shrink-0">
                  <GoogleBadgeIcon className="h-4 w-4" />
                </span>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a]">
                  {googlePlace?.displayName || "Radha Travel"} · Google Maps Verified
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-[#06214c]">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {avgLabel} ({totalReviews.toLocaleString("en-IN")} Reviews)
                </span>
              </div>
              {googlePlace?.generativeSummary && (
                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                  {googlePlace.generativeSummary}
                </p>
              )}
              <p className="text-[11px] sm:text-xs text-[#64748b] leading-relaxed">
                Live rating, total review count, and Gemini review summary are synced directly from Google Maps. Tap below to read all{" "}
                {totalReviews.toLocaleString("en-IN")} customer reviews on Google Maps.
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
              <a
                href={googlePlace?.reviewsUri || GOOGLE_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-full bg-[#06214c] hover:bg-[#041633] px-5 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Read {totalReviews.toLocaleString("en-IN")} Google Reviews</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={googlePlace?.writeAReviewUri || googlePlace?.reviewsUri || GOOGLE_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 rounded-full border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#f1f5f9] px-4 text-xs font-semibold text-[#0f172a] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Write on Google</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        {/* Bottom Attribution Bar */}
        <div className="flex items-center justify-center gap-2 text-xs text-[#64748b]">
          <GoogleBadgeIcon className="h-4 w-4 shrink-0" />
          <span>Powered by Google Reviews.</span>
        </div>
      </div>
    </section>
  );
}
