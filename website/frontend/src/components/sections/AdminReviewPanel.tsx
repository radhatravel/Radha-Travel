import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_ADMIN_CONFIG,
  DEFAULT_KEYWORDS,
  GOOGLE_PROFILE_URL,
  INITIAL_MOCK_REVIEWS,
  createCuratedGoogleReview,
  deleteCuratedGoogleReview,
  disconnectGoogleBusiness,
  fetchCuratedGoogleReviews,
  fetchGooglePlaceReviews,
  generateSeoReview,
  getGoogleBusinessConnectUrl,
  loadAdminConfig,
  loadPublicReviews,
  saveAdminConfig,
  saveFeaturableWidgetConfig,
  savePublicReviews,
  testGeminiApiKey,
  type GooglePlaceSummaryData,
  type GoogleReviewItem,
  type KeywordCategory,
  type PublicReview,
  type ReviewAdminConfig,
  type ReviewTone,
} from "../../data/reviewSystemStore";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";
import { ConfirmDeleteModal } from "../crm/ConfirmDeleteModal";

interface AdminReviewPanelProps {
  onBack: () => void;
  embedded?: boolean;
  onAuditAction?: (action: string, target: string, details: string) => void;
}

const CATEGORY_LABELS: Record<KeywordCategory, string> = {
  trip: "Trip / Route",
  fleet: "Fleet / Bus",
  experience: "Experience / SEO",
};

const ADMIN_PASSCODE = "radha2026";
const ADMIN_AUTH_SESSION_KEY = "radha_admin_unlocked_v1";

/**
 * Admin Review Studio (#admin / /admin)
 * Controls Gemini API key, model/tone, backend endpoint, SEO keyword chips, and review moderation.
 */
export function AdminReviewPanel({
  onBack,
  embedded = false,
  onAuditAction,
}: AdminReviewPanelProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [config, setConfig] = useState<ReviewAdminConfig>(loadAdminConfig);
  const [reviews, setReviews] = useState<PublicReview[]>(loadPublicReviews);
  const [showKey, setShowKey] = useState(false);
  const [newKeywordLabel, setNewKeywordLabel] = useState("");
  const [newKeywordCategory, setNewKeywordCategory] =
    useState<KeywordCategory>("experience");

  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [saveNotice, setSaveNotice] = useState(false);

  // Live Sandbox Preview state
  const [sandboxKeywords, setSandboxKeywords] = useState<string[]>([
    "Ujjain Trip",
    "Great Experience",
  ]);
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxPreview, setSandboxPreview] = useState("");
  const [sandboxMeta, setSandboxMeta] = useState("");
  const [googlePlace, setGooglePlace] = useState<GooglePlaceSummaryData | null>(
    null
  );
  const [googleSyncing, setGoogleSyncing] = useState(false);
  const [curatedReviews, setCuratedReviews] = useState<GoogleReviewItem[]>([]);
  const [curAuthorName, setCurAuthorName] = useState("");
  const [curRating, setCurRating] = useState(5);
  const [curTimeLabel, setCurTimeLabel] = useState("Recent Google Review");
  const [curMapsUrl, setCurMapsUrl] = useState("");
  const [curComment, setCurComment] = useState("");
  const [curSaving, setCurSaving] = useState(false);
  const [featurableIdInput, setFeaturableIdInput] = useState("");
  const [featurableKeyInput, setFeaturableKeyInput] = useState("");
  const [featurableSaving, setFeaturableSaving] = useState(false);

  // Search & Filters for Keywords and Reviews
  const [kwFilterCat, setKwFilterCat] = useState<"all" | KeywordCategory>("all");
  const [reviewQuery, setReviewQuery] = useState("");
  const [reviewRatingFilter, setReviewRatingFilter] = useState<"all" | "5" | "4" | "low">("all");
  const [pendingAction, setPendingAction] = useState<
    | { type: "keyword"; id: string; label: string }
    | { type: "review"; id: string; authorName: string }
    | { type: "resetKeywords" }
    | { type: "resetReviews" }
    | null
  >(null);

  useEffect(() => {
    let active = true;
    fetchGooglePlaceReviews().then((data) => {
      if (active && data) {
        setGooglePlace(data);
        if (data.featurableWidgetId) {
          setFeaturableIdInput(data.featurableWidgetId);
        }
      }
    });
    fetchCuratedGoogleReviews().then((items) => {
      if (active) setCuratedReviews(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveFeaturable = async (e: FormEvent) => {
    e.preventDefault();
    setFeaturableSaving(true);
    const saved = await saveFeaturableWidgetConfig(
      featurableIdInput.trim(),
      featurableKeyInput.trim() || undefined
    );
    if (saved) {
      onAuditAction?.(
        "FEATURABLE_CONFIG_UPDATED",
        "Google Reviews Temporary Bridge",
        featurableIdInput.trim()
          ? `Connected Featurable Widget ID ${featurableIdInput.trim()} (auto-replaced when GBP approves).`
          : "Cleared Featurable Widget ID."
      );
      const refreshed = await fetchGooglePlaceReviews(true);
      if (refreshed) setGooglePlace(refreshed);
    }
    setFeaturableSaving(false);
  };

  const handleSaveCuratedReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!curAuthorName.trim() || !curComment.trim()) return;
    setCurSaving(true);
    const updated = await createCuratedGoogleReview({
      authorName: curAuthorName.trim(),
      rating: curRating,
      comment: curComment.trim(),
      relativeTime: curTimeLabel.trim() || "Google Review",
      googleMapsUri: curMapsUrl.trim() || undefined,
    });
    if (updated) {
      setCuratedReviews(updated);
      setCurAuthorName("");
      setCurMapsUrl("");
      setCurComment("");
      onAuditAction?.(
        "CURATED_GOOGLE_REVIEW_ADDED",
        curAuthorName.trim(),
        "Added temporary real Google review to MongoDB (auto-replaced when GBP quota approves)."
      );
      const refreshed = await fetchGooglePlaceReviews(true);
      if (refreshed) setGooglePlace(refreshed);
    }
    setCurSaving(false);
  };

  const handleDeleteCuratedReview = async (id: string, name: string) => {
    const updated = await deleteCuratedGoogleReview(id);
    if (updated) {
      setCuratedReviews(updated);
      onAuditAction?.(
        "CURATED_GOOGLE_REVIEW_REMOVED",
        name,
        "Removed temporary Google review from MongoDB."
      );
      const refreshed = await fetchGooglePlaceReviews(true);
      if (refreshed) setGooglePlace(refreshed);
    }
  };

  const handleRefreshGoogleSync = async () => {
    setGoogleSyncing(true);
    const data = await fetchGooglePlaceReviews(true);
    if (data) {
      setGooglePlace(data);
      onAuditAction?.(
        "GOOGLE_REVIEWS_SYNCED",
        "Google Places API",
        data.ok
          ? `Synced ${data.rating}/5 (${data.userRatingCount} reviews, ${data.reviews.length} text items).`
          : `Sync note: ${data.message || data.source}`
      );
    }
    setGoogleSyncing(false);
  };

  const handleDisconnectGbp = async () => {
    setGoogleSyncing(true);
    const disconnected = await disconnectGoogleBusiness();
    if (disconnected) {
      onAuditAction?.(
        "GBP_OAUTH_DISCONNECTED",
        "Google Business Profile",
        "Disconnected Google Business Profile OAuth link."
      );
      const refreshed = await fetchGooglePlaceReviews(true);
      if (refreshed) setGooglePlace(refreshed);
    }
    setGoogleSyncing(false);
  };

  useEffect(() => {
    if (embedded) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title = "Review & Gemini AI Admin Panel | Radha Travels";
    return () => {
      document.title = previousTitle;
    };
  }, [embedded]);

  const persistConfig = (
    next: ReviewAdminConfig,
    auditMeta?: { action: string; target: string; details: string }
  ) => {
    setConfig(next);
    saveAdminConfig(next);
    if (auditMeta) {
      onAuditAction?.(auditMeta.action, auditMeta.target, auditMeta.details);
    }
    setSaveNotice(true);
    window.setTimeout(() => setSaveNotice(false), 2500);
  };

  const handleSaveSettings = (event: FormEvent) => {
    event.preventDefault();
    persistConfig(config, {
      action: "REVIEW_AI_CONFIG_SAVED",
      target: config.geminiModel,
      details: "Saved Gemini AI & SEO prompt settings.",
    });
  };

  const handleTestKey = async () => {
    setTestingKey(true);
    setKeyStatus(null);
    persistConfig(config);
    const result = await testGeminiApiKey(
      config.geminiApiKey,
      config.geminiModel
    );
    setKeyStatus(result);
    setTestingKey(false);
  };

  const handleAddKeyword = (event: FormEvent) => {
    event.preventDefault();
    const label = newKeywordLabel.trim();
    if (!label) return;
    const exists = config.keywords.some(
      (k) => k.label.toLowerCase() === label.toLowerCase()
    );
    if (exists) {
      setNewKeywordLabel("");
      return;
    }

    const next: ReviewAdminConfig = {
      ...config,
      keywords: [
        ...config.keywords,
        {
          id: `kw-${Date.now()}`,
          label,
          category: newKeywordCategory,
          enabled: true,
        },
      ],
    };
    persistConfig(next, {
      action: "REVIEW_KEYWORD_ADDED",
      target: label,
      details: `Added SEO review chip "${label}" (${newKeywordCategory}).`,
    });
    setNewKeywordLabel("");
  };

  const toggleKeyword = (id: string) => {
    persistConfig({
      ...config,
      keywords: config.keywords.map((kw) =>
        kw.id === id ? { ...kw, enabled: !kw.enabled } : kw
      ),
    });
  };

  const deleteKeyword = (id: string, label: string) => {
    setPendingAction({ type: "keyword", id, label });
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    if (pendingAction.type === "keyword") {
      persistConfig({
        ...config,
        keywords: config.keywords.filter((kw) => kw.id !== pendingAction.id),
      });
    } else if (pendingAction.type === "resetKeywords") {
      persistConfig({ ...config, keywords: DEFAULT_KEYWORDS });
    } else if (pendingAction.type === "review") {
      const next = reviews.filter((r) => r.id !== pendingAction.id);
      setReviews(next);
      savePublicReviews(next);
      onAuditAction?.(
        "REVIEW_REMOVED",
        pendingAction.authorName,
        `Removed review from public carousel.`
      );
    } else if (pendingAction.type === "resetReviews") {
      setReviews(INITIAL_MOCK_REVIEWS);
      savePublicReviews(INITIAL_MOCK_REVIEWS);
      onAuditAction?.(
        "REVIEWS_RESET",
        "Public Reviews",
        "Restored sample review feed."
      );
    }
    setPendingAction(null);
  };

  const handleRunSandbox = async () => {
    setSandboxLoading(true);
    const res = await generateSeoReview({
      keywords: sandboxKeywords,
      rating: 5,
      config,
    });
    setSandboxPreview(res.text);
    setSandboxMeta(
      res.warning
        ? res.warning
        : res.source === "gemini"
        ? `Generated live via Gemini (${config.geminiModel})`
        : res.source === "backend"
        ? "Generated via Backend API"
        : "Generated via Offline SEO Composer (add Gemini key above for AI)"
    );
    setSandboxLoading(false);
  };

  const handleDeleteReview = (id: string, authorName: string) => {
    setPendingAction({ type: "review", id, authorName });
  };

  const handleResetReviews = () => {
    setPendingAction({ type: "resetReviews" });
  };

  const toggleSandboxKeyword = (label: string) => {
    setSandboxKeywords((prev) =>
      prev.includes(label) ? prev.filter((k) => k !== label) : [...prev, label]
    );
  };

  const enabledKeywords = config.keywords.filter((k) => k.enabled);
  const filteredKeywords = config.keywords.filter(
    (k) => kwFilterCat === "all" || k.category === kwFilterCat
  );
  const filteredReviews = reviews.filter((item) => {
    if (reviewRatingFilter === "5" && item.rating !== 5) return false;
    if (reviewRatingFilter === "4" && item.rating !== 4) return false;
    if (reviewRatingFilter === "low" && item.rating > 3) return false;
    const q = reviewQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.authorName.toLowerCase().includes(q) ||
      item.routeTaken.toLowerCase().includes(q) ||
      item.comment.toLowerCase().includes(q)
    );
  });

  const handleUnlock = (event: FormEvent) => {
    event.preventDefault();
    if (passcodeInput.trim() === ADMIN_PASSCODE) {
      try {
        window.sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, "1");
      } catch {
        // Ignore session storage errors
      }
      setUnlocked(true);
      setAuthError("");
      setPasscodeInput("");
      return;
    }
    setAuthError("Incorrect admin passcode. Please try again.");
  };

  const handleLock = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_AUTH_SESSION_KEY);
    } catch {
      // Ignore session storage errors
    }
    setUnlocked(false);
  };

  if (!embedded && !unlocked) {
    return (
      <section
        aria-label="Admin Access Verification"
        className="min-h-[calc(100vh-4rem)] w-full pb-14 pt-6 sm:pt-10 flex items-center justify-center px-4"
      >
        <div className="w-full max-w-md rounded-[22px] border border-[#dfd6c7] bg-white p-6 sm:p-8 shadow-sm flex flex-col gap-4">
          <button
            type="button"
            onClick={onBack}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a6270] hover:text-[#06214c] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </button>

          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c58800]">
              Protected Workspace
            </span>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#06214c]">
              Radha Travel Review Admin
            </h1>
            <p className="mt-1 text-xs text-[#5a6270] leading-relaxed">
              Enter your admin passcode to manage SEO keywords, moderation, and
              review generator settings.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="flex flex-col gap-3">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(e.target.value);
                if (authError) setAuthError("");
              }}
              placeholder="Enter admin passcode"
              aria-label="Admin passcode"
              className="h-11 w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3.5 text-sm text-[#161b22] outline-none focus:border-[#06214c]"
            />
            {authError && (
              <p className="text-xs font-medium text-rose-600">{authError}</p>
            )}
            <button
              type="submit"
              className="h-10.5 w-full rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              Unlock Admin Panel
            </button>
          </form>
        </div>
      </section>
    );
  }

  const innerGrid = (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Gemini API Settings + SEO Prompt Config */}
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-5 rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#161b22] flex items-center gap-2">
                <KeyRound className="h-4.5 w-4.5 text-[var(--skeleton-accent)]" />
                Gemini API &amp; Prompt Config
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  config.geminiApiKey.trim() || config.backendGenerateUrl.trim()
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                {config.geminiApiKey.trim() ? "Key Added" : "Offline Composer"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-gemini-key"
                className="text-xs font-semibold text-[#161b22]"
              >
                Gemini API Key
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-gemini-key"
                  type={showKey ? "text" : "password"}
                  value={config.geminiApiKey}
                  onChange={(e) =>
                    setConfig({ ...config, geminiApiKey: e.target.value })
                  }
                  placeholder="AIzaSy..."
                  className="h-10 w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 pl-3 pr-10 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? "Hide API key" : "Show API key"}
                  className="absolute right-2.5 text-[#5a6270] hover:text-[#161b22] cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-gemini-model"
                  className="text-xs font-semibold text-[#161b22]"
                >
                  Gemini Model
                </label>
                <select
                  id="admin-gemini-model"
                  value={config.geminiModel}
                  onChange={(e) =>
                    setConfig({ ...config, geminiModel: e.target.value })
                  }
                  className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.5-flash-lite">
                    gemini-2.5-flash-lite
                  </option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-review-tone"
                  className="text-xs font-semibold text-[#161b22]"
                >
                  SEO Tone
                </label>
                <select
                  id="admin-review-tone"
                  value={config.tone}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      tone: e.target.value as ReviewTone,
                    })
                  }
                  className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
                >
                  <option value="warm">Warm &amp; Natural</option>
                  <option value="pilgrimage">Family Yatra / Darshan</option>
                  <option value="corporate">Corporate &amp; Group</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-business-anchor"
                className="text-xs font-semibold text-[#161b22]"
              >
                SEO Brand &amp; Location Anchor
              </label>
              <input
                id="admin-business-anchor"
                type="text"
                value={config.businessAnchor}
                onChange={(e) =>
                  setConfig({ ...config, businessAnchor: e.target.value })
                }
                placeholder="Radha Travels, Hadapsar, Pune"
                className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-backend-url"
                className="text-xs font-semibold text-[#161b22]"
              >
                Optional Backend Proxy URL (Production)
              </label>
              <input
                id="admin-backend-url"
                type="text"
                value={config.backendGenerateUrl}
                onChange={(e) =>
                  setConfig({ ...config, backendGenerateUrl: e.target.value })
                }
                placeholder="e.g. https://api.radhatravel.in/api/reviews/generate"
                className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
              />
            </div>

            <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 flex items-start gap-2 text-[11px] text-amber-900 leading-snug">
              <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Browser keys are saved locally in this browser for testing. When
                deploying `website/backend`, move the Gemini key server-side and
                set your Backend Proxy URL above.
              </span>
            </div>

            {keyStatus && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  keyStatus.ok
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border border-rose-200 text-rose-700"
                }`}
              >
                {keyStatus.message}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleTestKey}
                disabled={testingKey}
                className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[var(--brand-teal)] text-xs font-semibold text-[#161b22] cursor-pointer disabled:opacity-60"
              >
                {testingKey ? "Testing..." : "Test Gemini Key"}
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[var(--brand-teal)] hover:bg-[var(--brand-teal-hover)] text-xs font-semibold text-white cursor-pointer"
              >
                Save Settings
              </button>
            </div>

            <button
              type="button"
              onClick={() => persistConfig(DEFAULT_ADMIN_CONFIG)}
              className="text-[11px] font-medium text-[#5a6270] hover:text-[#161b22] self-start inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset All Settings
            </button>
          </form>

          {/* Right Column: Keyword Manager + AI Test Sandbox + Moderation */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Keyword Chips Manager */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#161b22] flex items-center gap-2">
                  <Tag className="h-4.5 w-4.5 text-[var(--skeleton-accent)]" />
                  Customer Review Keywords ({enabledKeywords.length} active)
                </h2>
                <button
                  type="button"
                  onClick={() => setPendingAction({ type: "resetKeywords" })}
                  className="text-xs font-semibold text-[#5a6270] hover:text-[var(--skeleton-accent)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Defaults
                </button>
              </div>

              <form
                onSubmit={handleAddKeyword}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
              >
                <input
                  type="text"
                  value={newKeywordLabel}
                  onChange={(e) => setNewKeywordLabel(e.target.value)}
                  placeholder="Add keyword e.g. Kedarnath Yatra, Best Driver..."
                  className="sm:col-span-6 h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
                />
                <select
                  value={newKeywordCategory}
                  onChange={(e) =>
                    setNewKeywordCategory(e.target.value as KeywordCategory)
                  }
                  className="sm:col-span-4 h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3 text-xs sm:text-sm text-[#161b22] outline-none focus:border-[var(--brand-teal)]"
                >
                  <option value="trip">Trip / Route</option>
                  <option value="fleet">Fleet / Bus</option>
                  <option value="experience">Experience / SEO</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 h-10 rounded-xl bg-[var(--skeleton-accent)] hover:bg-[var(--skeleton-accent-hover)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </form>

              {/* Keyword Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${config.keywords.length})` },
                    { id: "trip", label: "Trip" },
                    { id: "fleet", label: "Fleet" },
                    { id: "experience", label: "Experience" },
                  ] as const
                ).map((tab) => {
                  const active = kwFilterCat === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setKwFilterCat(tab.id)}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#06214c] text-white border-[#06214c]"
                          : "bg-[#faf7f2] text-[#3a4250] border-[#dfd6c7] hover:border-[#06214c]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2">
                {filteredKeywords.map((kw) => (
                  <div
                    key={kw.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                      kw.enabled
                        ? "border-[#dfd6c7] bg-[#faf7f2] text-[#161b22]"
                        : "border-dashed border-slate-300 bg-slate-50 text-slate-400"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleKeyword(kw.id)}
                      title="Click to enable/hide on public form"
                      className="font-semibold cursor-pointer"
                    >
                      {kw.label}
                    </button>
                    <span className="text-[10px] opacity-70">
                      · {CATEGORY_LABELS[kw.category].split(" ")[0]}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteKeyword(kw.id, kw.label)}
                      aria-label={`Delete keyword ${kw.label}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer ml-0.5"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Live AI Sandbox Tester */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#161b22] flex items-center gap-2">
                  <PenLine className="h-4.5 w-4.5 text-[var(--brand-teal)]" />
                  Test AI SEO Review Output
                </h2>
                <button
                  type="button"
                  onClick={handleRunSandbox}
                  disabled={sandboxLoading}
                  className="rounded-full bg-[var(--brand-teal)] hover:bg-[var(--brand-teal-hover)] px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <PenLine className="h-3.5 w-3.5 text-white" />
                  {sandboxLoading ? "Generating..." : "Generate Test Review"}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {enabledKeywords.map((kw) => {
                  const selected = sandboxKeywords.includes(kw.label);
                  return (
                    <button
                      key={kw.id}
                      type="button"
                      onClick={() => toggleSandboxKeyword(kw.label)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[var(--brand-teal)] border-[var(--brand-teal)] text-white"
                          : "bg-white border-[#dfd6c7] text-[#3a4250]"
                      }`}
                    >
                      {kw.label}
                    </button>
                  );
                })}
              </div>

              {sandboxPreview && (
                <div className="rounded-xl bg-[#faf7f2] border border-[#e6dccb] p-3.5 flex flex-col gap-1.5">
                  <p className="text-xs sm:text-sm text-[#161b22] leading-relaxed">
                    {sandboxPreview}
                  </p>
                  <p className="text-[11px] font-medium text-[#5a6270]">
                    {sandboxMeta}
                  </p>
                </div>
              )}
            </div>

            {/* Google Places API (New) Live Profile Sync */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
                    Google Business Profile · Live Sync
                  </span>
                  <h2 className="font-display text-lg font-semibold text-[#161b22]">
                    {googlePlace?.displayName || "Radha Travel"}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {googlePlace?.gbpOauthConfigured && !googlePlace.gbpConnected && (
                    <a
                      href={getGoogleBusinessConnectUrl()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      <span>Connect Google Business</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {googlePlace?.gbpConnected && (
                    <button
                      type="button"
                      onClick={handleDisconnectGbp}
                      disabled={googleSyncing}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-60"
                    >
                      Disconnect GBP
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRefreshGoogleSync}
                    disabled={googleSyncing}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] px-3 py-1.5 text-xs font-semibold text-[#06214c] cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${googleSyncing ? "animate-spin" : ""}`}
                    />
                    {googleSyncing ? "Syncing..." : "Refresh Google Sync"}
                  </button>
                  <a
                    href={googlePlace?.reviewsUri || GOOGLE_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#06214c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#041633]"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {googlePlace?.ok ? (
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 font-bold text-[#06214c]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {googlePlace.rating.toFixed(1)} / 5
                    </span>
                    <span className="rounded-full bg-[#faf7f2] border border-[#dfd6c7] px-3 py-1 font-semibold text-[#161b22]">
                      {googlePlace.userRatingCount.toLocaleString("en-IN")} Google Reviews
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-700">
                      {googlePlace.reviews.length > 0
                        ? `Latest ${googlePlace.reviews.length} reviews (${
                            googlePlace.source === "google_gbp_oauth"
                              ? "Live GBP OAuth"
                              : googlePlace.source === "featurable_temp"
                                ? "Featurable Temp Sync"
                                : googlePlace.source === "google_curated_temp"
                                  ? "Temp Real Google Links"
                                  : "Places API"
                          })`
                        : "Live Rating & Summary Active"}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 font-semibold ${
                        googlePlace.gbpConnected
                          ? "bg-blue-50 border-blue-200 text-blue-700"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      {googlePlace.gbpConnected
                        ? "GBP OAuth Connected"
                        : googlePlace.gbpOauthConfigured
                          ? "GBP OAuth Ready (Click Connect)"
                          : "GBP OAuth Env Not Set"}
                    </span>
                  </div>
                  {googlePlace.gbpStatusMessage && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 leading-relaxed">
                      <strong>GBP Sync Status:</strong> {googlePlace.gbpStatusMessage}
                    </div>
                  )}
                  {googlePlace.featurableStatusMessage && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 leading-relaxed">
                      <strong>Featurable Sync:</strong> {googlePlace.featurableStatusMessage}
                    </div>
                  )}

                  {/* Temporary Featurable Free Bridge */}
                  <form
                    onSubmit={handleSaveFeaturable}
                    autoComplete="off"
                    className="rounded-xl border border-[#dfd6c7] bg-[#faf7f2] p-3 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#06214c]">
                        Temporary Free Bridge · Featurable Widget ID
                      </span>
                      <a
                        href="https://featurable.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-[#1a73e8] hover:underline inline-flex items-center gap-1"
                      >
                        Get Free Widget ID <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        name="featurable_widget_uuid"
                        autoComplete="off"
                        value={featurableIdInput}
                        onChange={(e) => setFeaturableIdInput(e.target.value)}
                        placeholder="Paste Featurable Widget UUID (e.g. 9f1c...)..."
                        className="sm:col-span-5 h-9 rounded-lg border border-[#dfd6c7] bg-white px-2.5 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                      />
                      <input
                        type="text"
                        name="featurable_api_key"
                        autoComplete="off"
                        value={featurableKeyInput}
                        onChange={(e) => setFeaturableKeyInput(e.target.value)}
                        placeholder="Optional Featurable v2 API Key"
                        className="sm:col-span-4 h-9 rounded-lg border border-[#dfd6c7] bg-white px-2.5 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                      />
                      <button
                        type="submit"
                        disabled={featurableSaving}
                        className="sm:col-span-3 h-9 rounded-lg bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {featurableSaving ? "Saving..." : "Save & Sync"}
                      </button>
                    </div>
                  </form>
                  {googlePlace.reviewSummary && (
                    <div className="rounded-xl border border-[#e6dccb] bg-[#faf7f2] p-3 text-xs text-[#3a4250] leading-relaxed">
                      <p>{googlePlace.reviewSummary}</p>
                      {googlePlace.reviewSummaryDisclosure && (
                        <p className="mt-1 text-[10px] font-semibold text-[#6b7280]">
                          {googlePlace.reviewSummaryDisclosure}
                        </p>
                      )}
                    </div>
                  )}
                  {googlePlace.reviews.length === 0 && (
                    <p className="text-[11px] text-[#5a6270] leading-relaxed">
                      Google Places API (New) is returning live rating ({googlePlace.rating}/5), total count ({googlePlace.userRatingCount}), and Gemini summary cleanly. Individual review cards will auto-merge when Google Cloud UGC review text access is enabled for your API key; local verified yatri cards below are displayed alongside live Google stats.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#5a6270]">
                  {googlePlace?.message ||
                    "Connect GOOGLE_PLACES_API_KEY in backend environment to stream live Google rating, review count, and summary."}
                </p>
              )}
            </div>

            {/* Temporary Real Google Reviews (7 Slots — Auto-Replaced When GBP API Approves) */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
                    Temporary Patch ({curatedReviews.length}/7 Active)
                  </span>
                  <h2 className="font-display text-lg font-semibold text-[#161b22]">
                    Real Google Reviews &amp; Maps Links
                  </h2>
                </div>
                <span className="rounded-full bg-[#faf7f2] border border-[#dfd6c7] px-3 py-1 text-[11px] font-semibold text-[#06214c]">
                  Auto-replaced when Google GBP quota goes live
                </span>
              </div>

              <form onSubmit={handleSaveCuratedReview} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={curAuthorName}
                  onChange={(e) => setCurAuthorName(e.target.value)}
                  placeholder="Reviewer Name *"
                  className="sm:col-span-5 h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                />
                <select
                  value={curRating}
                  onChange={(e) => setCurRating(Number(e.target.value))}
                  aria-label="Review star rating"
                  className="sm:col-span-3 h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs font-semibold text-[#06214c] outline-none"
                >
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                </select>
                <input
                  type="text"
                  value={curTimeLabel}
                  onChange={(e) => setCurTimeLabel(e.target.value)}
                  placeholder="When (e.g. 2 days ago)"
                  className="sm:col-span-4 h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                />
                <input
                  type="url"
                  value={curMapsUrl}
                  onChange={(e) => setCurMapsUrl(e.target.value)}
                  placeholder="Google Maps Review Share Link (https://maps.app.goo.gl/...)"
                  className="sm:col-span-12 h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                />
                <textarea
                  rows={2}
                  required
                  value={curComment}
                  onChange={(e) => setCurComment(e.target.value)}
                  placeholder="Paste the exact review text from Google Maps *"
                  className="sm:col-span-12 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] p-3 text-xs text-[#161b22] outline-none focus:border-[#06214c] resize-none"
                />
                <div className="sm:col-span-12 flex justify-end">
                  <button
                    type="submit"
                    disabled={curSaving}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] hover:bg-[#041633] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {curSaving ? "Saving..." : "Add Real Review"}
                  </button>
                </div>
              </form>

              {curatedReviews.length > 0 && (
                <div className="divide-y divide-[#efe7d8]">
                  {curatedReviews.map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#161b22]">
                          {item.authorName}{" "}
                          <span className="font-medium text-[#5a6270]">
                            · {item.rating}/5 · {item.relativeTime || "Google"}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-[#47505e] line-clamp-2">
                          {item.comment}
                        </p>
                        {item.googleMapsUri && (
                          <a
                            href={item.googleMapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-[#1e40af] hover:underline"
                          >
                            Open Google Review Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteCuratedReview(item.id, item.authorName)
                        }
                        aria-label={`Remove ${item.authorName}`}
                        className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Public Reviews Moderation */}
            <div className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#161b22]">
                  Live Review Feed ({filteredReviews.length}/{reviews.length})
                </h2>
                <button
                  type="button"
                  onClick={handleResetReviews}
                  className="text-xs font-semibold text-[#5a6270] hover:text-[var(--skeleton-accent)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restore Sample Feed
                </button>
              </div>

              {/* Search & Rating Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5a6270]" />
                  <input
                    type="text"
                    value={reviewQuery}
                    onChange={(e) => setReviewQuery(e.target.value)}
                    placeholder="Search reviewer, route, or comment..."
                    className="h-9.5 w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2] pl-9 pr-8 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
                  />
                  {reviewQuery && (
                    <button
                      type="button"
                      onClick={() => setReviewQuery("")}
                      aria-label="Clear review search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5a6270] hover:text-[#06214c] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={reviewRatingFilter}
                  onChange={(e) =>
                    setReviewRatingFilter(
                      e.target.value as "all" | "5" | "4" | "low"
                    )
                  }
                  aria-label="Filter reviews by rating"
                  className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs font-semibold text-[#06214c] outline-none"
                >
                  <option value="all">All Ratings</option>
                  <option value="5">5 / 5 Rating</option>
                  <option value="4">4 / 5 Rating</option>
                  <option value="low">3 / 5 or Lower</option>
                </select>
              </div>

              <div className="divide-y divide-[#efe7d8]">
                {filteredReviews.length === 0 && (
                  <p className="py-5 text-center text-xs text-[#5a6270]">
                    No reviews match your search or rating filter.
                  </p>
                )}
                {filteredReviews.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#161b22]">
                        {item.authorName}{" "}
                        <span className="font-medium text-[#5a6270]">
                          · {item.routeTaken} · {item.rating}/5
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#47505e] line-clamp-2">
                        {item.comment}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteReview(item.id, item.authorName)
                      }
                      aria-label={`Remove review by ${item.authorName}`}
                      className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      <ConfirmDeleteModal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === "keyword"
            ? `Delete Keyword "${pendingAction.label}"?`
            : pendingAction?.type === "review"
              ? `Delete Review by ${pendingAction.authorName}?`
              : pendingAction?.type === "resetKeywords"
                ? "Reset Default Keywords?"
                : "Restore Sample Review Feed?"
        }
        description={
          pendingAction?.type === "keyword"
            ? "Are you sure you want to remove this customer review keyword?"
            : pendingAction?.type === "review"
              ? "Are you sure you want to permanently remove this review from the public carousel?"
              : "This will replace your current items with the default presets."
        }
        confirmLabel={
          pendingAction?.type === "resetKeywords" ||
          pendingAction?.type === "resetReviews"
            ? "Yes, Restore Defaults"
            : "Yes, Delete"
        }
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmPendingAction}
      />
    </>
  );

  if (embedded) {
    return innerGrid;
  }

  return (
    <section
      aria-label="Admin Review & Gemini AI Controls"
      className="min-h-[calc(100vh-4rem)] w-full pb-14 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </motion.button>

          <div className="flex items-center gap-2">
            {saveNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
            <button
              type="button"
              onClick={handleLock}
              className="rounded-full border border-[#dfd6c7] bg-white hover:border-[#06214c] px-3 py-1 text-xs font-semibold text-[#06214c] cursor-pointer transition-colors"
            >
              Lock Admin
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A2240] px-3.5 py-1 text-xs font-semibold text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-white" />
              Review AI Admin
            </span>
          </div>
        </div>

        {/* Intro Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex flex-col gap-2 border-b border-[#e1d4bc] pb-5"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
            Radha Travels · Admin Panel
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#161b22]">
            SEO Review Keywords &amp; Gemini AI Control Center
          </h1>
          <p className="text-xs sm:text-sm text-[#5a6270] max-w-3xl">
            Manage the clickable keyword chips shown to passengers in the public
            review box, configure your Gemini API key &amp; prompt tone, and
            test fresh SEO review generation in real time.
          </p>
        </motion.header>

        {innerGrid}
      </div>
    </section>
  );
}
