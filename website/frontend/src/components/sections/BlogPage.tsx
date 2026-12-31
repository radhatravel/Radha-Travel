import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  Search,
  Tag,
  X,
} from "lucide-react";
import {
  loadCrmBlogs,
  type BlogCategory,
  type CrmBlogPost,
} from "../../data/crmContentData";
import { CRM_STORE_EVENT } from "../../data/crmStore";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

const BLOG_CATEGORIES: Array<"All" | BlogCategory> = [
  "All",
  "Yatra Guide",
  "Fleet Tips",
  "Travel News",
];

function usePublishedBlogs(): CrmBlogPost[] {
  const [blogs, setBlogs] = useState<CrmBlogPost[]>(() =>
    loadCrmBlogs().filter((b) => b.published)
  );

  useEffect(() => {
    const sync = () => setBlogs(loadCrmBlogs().filter((b) => b.published));
    window.addEventListener(CRM_STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CRM_STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return blogs;
}

interface BlogPageProps {
  onBack: () => void;
}

/**
 * Dedicated Travel Blogs & Yatra Guides Page (/blogs & #blogs)
 * Syncs live with CRM Blogs module (published posts only).
 */
export function BlogPage({ onBack }: BlogPageProps) {
  const blogs = usePublishedBlogs();
  const [activeCategory, setActiveCategory] = useState<"All" | BlogCategory>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPost, setSelectedPost] = useState<CrmBlogPost | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "Travel Blog & Yatra Guides | Radha Travel Pune — Route Tips & Fleet Insights";

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Read Pune yatra checklists, Force Urbania vs Tempo Traveller guides, temple darshan timings, and group travel tips from Radha Travel Pune."
      );
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, []);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((post) => {
      const catOk =
        activeCategory === "All" || post.category === activeCategory;
      const searchOk =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.destination.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [blogs, activeCategory, searchQuery]);

  return (
    <article
      aria-label="Radha Travel Blog and Yatra Guides"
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
            <BookOpen className="h-3.5 w-3.5 text-[#f5b700]" />
            {blogs.length} Published {blogs.length === 1 ? "Guide" : "Guides"}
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
            {RADHA_BRAND.name} · Travel Journal
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#161b22]">
            Yatra Guides, Route Tips &amp; Fleet Insights
          </h1>
          <p className="text-xs sm:text-sm text-[#47505e] max-w-2xl leading-relaxed">
            Practical checklists, temple darshan schedules, and bus or Force
            Urbania planning advice curated by our Pune dispatch team.
          </p>
        </motion.header>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {BLOG_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#06214c] text-white shadow-2xs"
                      : "bg-white border border-[#dfd6c7] text-[#47505e] hover:border-[#06214c]/40 hover:text-[#06214c]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides, destination..."
              className="w-full h-9.5 pl-9 pr-8 rounded-full border border-[#dfd6c7] bg-white text-xs text-[#161b22] placeholder:text-[#8b94a3] focus:outline-none focus:border-[#06214c]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#161b22] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Articles Grid */}
        {filteredBlogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd6c7] bg-white p-10 text-center text-xs sm:text-sm text-[#5a6270]">
            No published travel guides match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredBlogs.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col justify-between rounded-2xl border border-[#dfd6c7]/85 bg-white p-5 sm:p-6 shadow-2xs transition-all hover:border-[#06214c]/40 hover:shadow-[0_14px_30px_rgba(6,33,76,0.08)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#8c5d00]">
                      <Tag className="h-3 w-3" />
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6b7280]">
                      <Clock className="h-3 w-3 text-[#c58800]" />
                      {post.readTime}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold leading-snug text-[#161b22] group-hover:text-[#06214c] transition-colors">
                    {post.title}
                  </h2>

                  <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-[#5a6270]">
                    {post.summary}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#efe7da] flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5 text-[11px] text-[#5a6270]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#161b22]">
                      <MapPin className="h-3 w-3 text-[#c58800]" />
                      {post.destination}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-[#7c8594]">
                      <Calendar className="h-3 w-3" />
                      Updated {post.updatedAt}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#06214c]/8 hover:bg-[#06214c] px-3 py-1.5 text-xs font-semibold text-[#06214c] hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <span>Read</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Article Reader Modal */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          onClick={() => setSelectedPost(null)}
          className="fixed inset-0 z-50 bg-[#061124]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-[#dfd6c7] bg-white p-6 sm:p-8 shadow-2xl relative flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              aria-label="Close article"
              className="absolute top-4 right-4 h-9 w-9 rounded-full border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#161b22] flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pr-10">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/45 px-3 py-0.5 text-[11px] font-semibold text-[#8c5d00]">
                <Tag className="h-3 w-3" />
                {selectedPost.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#5a6270]">
                <Clock className="h-3.5 w-3.5 text-[#c58800]" />
                {selectedPost.readTime}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#5a6270]">
                <Calendar className="h-3.5 w-3.5" />
                {selectedPost.updatedAt}
              </span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#161b22] leading-snug">
              {selectedPost.title}
            </h2>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#06214c]">
              <MapPin className="h-3.5 w-3.5 text-[#c58800]" />
              <span>Route / Focus: {selectedPost.destination}</span>
            </div>

            <div className="rounded-2xl border border-[#efe7da] bg-[#faf7f2] p-4 sm:p-5 text-sm leading-relaxed text-[#2d3643]">
              {selectedPost.summary}
            </div>

            <div className="pt-2 border-t border-[#efe7da] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#5a6270]">
                Planning a family or group trip on this route from Pune?
              </p>
              <a
                href={buildWhatsAppUrl(
                  `Hello Radha Travels, I read your guide "${selectedPost.title}" and would like to enquire for a group booking.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                <span>Enquire on WhatsApp</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
