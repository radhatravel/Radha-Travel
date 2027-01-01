import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  type BlogCategory,
  type CrmBlogPost,
  type CrmGalleryItem,
  type CrmOfferItem,
  type CrmVehicleItem,
  type FleetCategory,
} from "../../data/crmContentData";
import {
  deleteGalleryPhotoFromCloudinary,
  fetchCloudGalleryItems,
  fetchCloudinaryStatus,
  mergeGalleryWithCloud,
  uploadGalleryPhotoToCloudinary,
  type CloudinaryStatus,
} from "../../data/mediaApi";
import { type CrmRoleId, hasPermission } from "../../data/crmStore";
import { AutoFitGalleryImage } from "../sections/GalleryPage";
import { ConfirmDeleteModal } from "./ConfirmDeleteModal";

const PRESET_IMAGES = [
  { label: "Ujjain", url: "/images/hero/ujjain.webp" },
  { label: "Kedarnath", url: "/images/hero/kedarnath.webp" },
  { label: "Ayodhya", url: "/images/packages/ayodhya.webp" },
  { label: "Kashi", url: "/images/hero/kashi.webp" },
  { label: "Goa", url: "/images/packages/goa.webp" },
  { label: "Kerala", url: "/images/packages/kerala.webp" },
  { label: "Hampi", url: "/images/packages/hampi.webp" },
  { label: "13S Urbania", url: "/images/fleet/urbania-white.webp" },
  { label: "17S Urbania", url: "/images/fleet/urbania-grey.webp" },
  { label: "Sleeper Bus", url: "/images/fleet/radha-sleeper-bus.webp" },
  { label: "Force Traveller", url: "/images/fleet/force-traveller.webp" },
  { label: "Mono Bus", url: "/images/fleet/mono-bus.webp" },
] as const;

function readFileAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => resolve(String(reader.result || ""));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function ImagePickerField({
  value,
  onChange,
  label = "Image (Upload, Preset, or URL)",
}: {
  value: string;
  onChange: (nextUrl: string) => void;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file);
      if (dataUrl) onChange(dataUrl);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 p-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[#161b22]">{label}</span>
        <label className="inline-flex items-center gap-1 rounded-lg bg-[#06214c] hover:bg-[#041633] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer transition-colors">
          <Upload className="h-3 w-3 text-[#f5b700]" />
          <span>{uploading ? "Processing..." : "Upload File"}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="h-14 w-20 rounded-lg overflow-hidden border border-[#dfd6c7] bg-[#06214c] shrink-0">
          {value ? (
            <img
              src={value}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-white/40">
              <ImageIcon className="h-4 w-4" />
            </div>
          )}
        </div>
        <input
          type="text"
          value={value.startsWith("data:") ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            value.startsWith("data:")
              ? "Uploaded custom image ready (paste URL to replace)"
              : "Paste image URL or upload..."
          }
          className="h-9 flex-1 min-w-0 rounded-lg border border-[#dfd6c7] bg-white px-2.5 text-[11px] outline-none focus:border-[#06214c]"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {PRESET_IMAGES.map((preset) => {
          const active = value === preset.url;
          return (
            <button
              key={preset.url}
              type="button"
              onClick={() => onChange(preset.url)}
              className={`shrink-0 flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                active
                  ? "border-[#06214c] bg-[#fef7dc] text-[#06214c]"
                  : "border-[#dfd6c7] bg-white text-[#5a6270] hover:border-[#06214c]"
              }`}
            >
              <img
                src={preset.url}
                alt={preset.label}
                className="h-4 w-6 rounded object-cover"
              />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  canAdd?: boolean;
  addLabel?: string;
  onAdd?: () => void;
}

function CrmFilterHeader({
  value,
  onChange,
  placeholder,
  canAdd,
  addLabel,
  onAdd,
  chips,
}: SearchBarProps & {
  chips: { id: string; label: string; active: boolean; onClick: () => void }[];
}) {
  return (
    <div className="rounded-2xl border border-[#dfd6c7] bg-white p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5a6270]" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="h-9.5 w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2] pl-9 pr-8 text-xs text-[#161b22] outline-none focus:border-[#06214c]"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5a6270] hover:text-[#06214c] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {canAdd && onAdd && addLabel && (
          <button
            type="button"
            onClick={onAdd}
            className="h-9.5 px-4 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 text-[#f5b700]" />
            {addLabel}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={c.onClick}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
              c.active
                ? "bg-[#06214c] text-white border-[#06214c]"
                : "bg-[#faf7f2] text-[#3a4250] border-[#dfd6c7] hover:border-[#06214c]"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 1. Blogs Manager
// ============================================================================

const BLOG_CATEGORIES: BlogCategory[] = [
  "Yatra Guide",
  "Fleet Tips",
  "Travel News",
];

interface CrmBlogsViewProps {
  blogs: CrmBlogPost[];
  role: CrmRoleId;
  onUpdateBlogs: (
    next: CrmBlogPost[],
    action: string,
    target: string,
    details: string
  ) => void;
}

export function CrmBlogsView({
  blogs,
  role,
  onUpdateBlogs,
}: CrmBlogsViewProps) {
  const canEdit = hasPermission(role, "blogs", "edit");
  const canDelete = hasPermission(role, "blogs", "delete");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"All" | BlogCategory>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [pendingDeleteBlog, setPendingDeleteBlog] = useState<CrmBlogPost | null>(null);
  const [form, setForm] = useState({
    title: "",
    category: "Yatra Guide" as BlogCategory,
    destination: "",
    readTime: "4 min read",
    summary: "",
  });

  const filtered = blogs.filter((b) => {
    if (catFilter !== "All" && b.category !== catFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.destination.toLowerCase().includes(q) ||
      b.summary.toLowerCase().includes(q)
    );
  });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !form.title.trim()) return;
    const created: CrmBlogPost = {
      id: `blog-${Date.now()}`,
      title: form.title.trim(),
      category: form.category,
      destination: form.destination.trim() || "Maharashtra",
      readTime: form.readTime.trim() || "4 min read",
      summary:
        form.summary.trim() || "Travel planning tips and route guide from Pune.",
      published: true,
      updatedAt: new Date().toISOString().split("T")[0],
    };
    onUpdateBlogs(
      [created, ...blogs],
      "BLOG_CREATED",
      created.title,
      `Published travel blog "${created.title}".`
    );
    setShowAdd(false);
    setForm({
      title: "",
      category: "Yatra Guide",
      destination: "",
      readTime: "4 min read",
      summary: "",
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <CrmFilterHeader
        value={query}
        onChange={setQuery}
        placeholder="Search blog title, destination, or summary..."
        canAdd={canEdit}
        addLabel="New Blog Post"
        onAdd={() => setShowAdd(true)}
        chips={[
          {
            id: "All",
            label: `All (${blogs.length})`,
            active: catFilter === "All",
            onClick: () => setCatFilter("All"),
          },
          ...BLOG_CATEGORIES.map((c) => ({
            id: c,
            label: `${c} (${blogs.filter((b) => b.category === c).length})`,
            active: catFilter === c,
            onClick: () => setCatFilter(c),
          })),
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((post) => (
          <div
            key={post.id}
            className="rounded-2xl border border-[#dfd6c7] bg-white p-4 shadow-2xs flex flex-col justify-between gap-3 text-xs"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/60 px-2.5 py-0.5 text-[10.5px] font-bold text-[#06214c]">
                  <FileText className="h-3 w-3 text-[#c58800]" />
                  {post.category}
                </span>
                <span className="text-[10.5px] text-[#5a6270]">
                  {post.readTime} · {post.updatedAt}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-[#06214c] leading-snug">
                {post.title}
              </h3>
              <p className="text-[11px] font-semibold text-[#c58800]">
                Route: {post.destination}
              </p>
              <p className="text-xs text-[#47505e] leading-relaxed line-clamp-2">
                {post.summary}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[#f3ede2] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onUpdateBlogs(
                    blogs.map((b) =>
                      b.id === post.id ? { ...b, published: !b.published } : b
                    ),
                    "BLOG_STATUS_TOGGLED",
                    post.title,
                    `Set "${post.title}" to ${!post.published ? "Published" : "Draft"}.`
                  )
                }
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                  post.published
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                {post.published ? (
                  <>
                    <Eye className="h-3 w-3" /> Published
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3 w-3" /> Draft
                  </>
                )}
              </button>

              {canDelete && (
                <button
                  type="button"
                  onClick={() => setPendingDeleteBlog(post)}
                  aria-label={`Delete ${post.title}`}
                  className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl bg-white border border-[#dfd6c7] p-5 shadow-xl flex flex-col gap-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#06214c]">
                Add Travel Blog Post
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              placeholder="Blog Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none focus:border-[#06214c]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as BlogCategory })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-2.5 outline-none"
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                placeholder="Destination / Route"
                value={form.destination}
                onChange={(e) =>
                  setForm({ ...form, destination: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <textarea
              rows={3}
              placeholder="SEO Summary..."
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="rounded-xl border border-[#dfd6c7] bg-[#faf7f2] p-3 outline-none focus:border-[#06214c]"
            />
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white font-semibold cursor-pointer"
            >
              Publish Blog
            </button>
          </form>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteBlog)}
        title="Delete Blog Post?"
        description={
          pendingDeleteBlog
            ? `Are you sure you want to delete "${pendingDeleteBlog.title}"?`
            : ""
        }
        confirmLabel="Yes, Delete Blog"
        onCancel={() => setPendingDeleteBlog(null)}
        onConfirm={() => {
          if (!pendingDeleteBlog) return;
          onUpdateBlogs(
            blogs.filter((b) => b.id !== pendingDeleteBlog.id),
            "BLOG_DELETED",
            pendingDeleteBlog.title,
            `Removed blog post "${pendingDeleteBlog.title}".`
          );
          setPendingDeleteBlog(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// 2. Offers & Promo Codes Manager
// ============================================================================

interface CrmOffersViewProps {
  offers: CrmOfferItem[];
  role: CrmRoleId;
  onUpdateOffers: (
    next: CrmOfferItem[],
    action: string,
    target: string,
    details: string
  ) => void;
}

export function CrmOffersView({
  offers,
  role,
  onUpdateOffers,
}: CrmOffersViewProps) {
  const canEdit = hasPermission(role, "offers", "edit");
  const canDelete = hasPermission(role, "offers", "delete");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">(
    "all"
  );
  const [showAdd, setShowAdd] = useState(false);
  const [pendingDeleteOffer, setPendingDeleteOffer] =
    useState<CrmOfferItem | null>(null);
  const [form, setForm] = useState({
    title: "",
    code: "",
    discountLabel: "",
    applicableTo: "All Coaches & Yatras",
    validUntil: "2027-03-31",
    description: "",
  });

  const filtered = offers.filter((o) => {
    if (statusFilter === "active" && !o.active) return false;
    if (statusFilter === "paused" && o.active) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      o.title.toLowerCase().includes(q) ||
      o.code.toLowerCase().includes(q) ||
      o.applicableTo.toLowerCase().includes(q)
    );
  });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !form.title.trim() || !form.code.trim()) return;
    const created: CrmOfferItem = {
      id: `offer-${Date.now()}`,
      title: form.title.trim(),
      code: form.code.trim().toUpperCase(),
      discountLabel: form.discountLabel.trim() || "Special Offer",
      applicableTo: form.applicableTo.trim(),
      validUntil: form.validUntil,
      description: form.description.trim() || "Valid on advance booking.",
      active: true,
    };
    onUpdateOffers(
      [created, ...offers],
      "OFFER_CREATED",
      created.code,
      `Created offer ${created.code} (${created.discountLabel}).`
    );
    setShowAdd(false);
    setForm({
      title: "",
      code: "",
      discountLabel: "",
      applicableTo: "All Coaches & Yatras",
      validUntil: "2027-03-31",
      description: "",
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <CrmFilterHeader
        value={query}
        onChange={setQuery}
        placeholder="Search promo code, offer title, or coach..."
        canAdd={canEdit}
        addLabel="New Offer"
        onAdd={() => setShowAdd(true)}
        chips={[
          {
            id: "all",
            label: `All (${offers.length})`,
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
          },
          {
            id: "active",
            label: `Active (${offers.filter((o) => o.active).length})`,
            active: statusFilter === "active",
            onClick: () => setStatusFilter("active"),
          },
          {
            id: "paused",
            label: `Paused (${offers.filter((o) => !o.active).length})`,
            active: statusFilter === "paused",
            onClick: () => setStatusFilter("paused"),
          },
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((offer) => (
          <div
            key={offer.id}
            className="rounded-2xl border border-[#dfd6c7] bg-white p-4 shadow-2xs flex flex-col justify-between gap-3 text-xs"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#e8f0fc] border border-[#c8dbf7] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#1f4987]">
                  <Tag className="h-3 w-3" />
                  {offer.code}
                </span>
                <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2.5 py-0.5 text-[11px] font-bold text-[#06214c]">
                  {offer.discountLabel}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-[#06214c]">
                {offer.title}
              </h3>
              <p className="text-[11px] font-semibold text-[#5a6270]">
                {offer.applicableTo} · Valid till {offer.validUntil}
              </p>
              <p className="text-xs text-[#47505e] leading-relaxed">
                {offer.description}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[#f3ede2] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onUpdateOffers(
                    offers.map((o) =>
                      o.id === offer.id ? { ...o, active: !o.active } : o
                    ),
                    "OFFER_TOGGLED",
                    offer.code,
                    `Toggled offer ${offer.code} to ${!offer.active ? "Active" : "Paused"}.`
                  )
                }
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                  offer.active
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                {offer.active ? "Active" : "Paused"}
              </button>

              {canDelete && (
                <button
                  type="button"
                  onClick={() => setPendingDeleteOffer(offer)}
                  aria-label={`Delete offer ${offer.code}`}
                  className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl bg-white border border-[#dfd6c7] p-5 shadow-xl flex flex-col gap-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#06214c]">
                Create Promotional Offer
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              placeholder="Offer Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none focus:border-[#06214c]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Promo Code (e.g. RADHA10) *"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 uppercase outline-none"
              />
              <input
                placeholder="Badge (e.g. ₹1,000 OFF)"
                value={form.discountLabel}
                onChange={(e) =>
                  setForm({ ...form, discountLabel: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Applicable Vehicles / Routes"
                value={form.applicableTo}
                onChange={(e) =>
                  setForm({ ...form, applicableTo: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) =>
                  setForm({ ...form, validUntil: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white font-semibold cursor-pointer"
            >
              Save Offer
            </button>
          </form>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteOffer)}
        title={`Delete Offer ${pendingDeleteOffer?.code ?? ""}?`}
        description={
          pendingDeleteOffer
            ? `Are you sure you want to delete promo offer "${pendingDeleteOffer.title}"?`
            : ""
        }
        confirmLabel="Yes, Delete Offer"
        onCancel={() => setPendingDeleteOffer(null)}
        onConfirm={() => {
          if (!pendingDeleteOffer) return;
          onUpdateOffers(
            offers.filter((o) => o.id !== pendingDeleteOffer.id),
            "OFFER_DELETED",
            pendingDeleteOffer.code,
            `Deleted promo offer ${pendingDeleteOffer.code}.`
          );
          setPendingDeleteOffer(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// 3. Vehicles / Fleet Manager
// ============================================================================

const FLEET_CATEGORIES: FleetCategory[] = [
  "Urbania",
  "Sleeper",
  "Tempo Traveller",
  "Mono Bus",
  "Luxury Coach",
];

interface CrmVehiclesViewProps {
  vehicles: CrmVehicleItem[];
  role: CrmRoleId;
  onUpdateVehicles: (
    next: CrmVehicleItem[],
    action: string,
    target: string,
    details: string
  ) => void;
}

export function CrmVehiclesView({
  vehicles,
  role,
  onUpdateVehicles,
}: CrmVehiclesViewProps) {
  const canEdit = hasPermission(role, "vehicles", "edit");
  const canDelete = hasPermission(role, "vehicles", "delete");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"All" | FleetCategory>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editingVeh, setEditingVeh] = useState<CrmVehicleItem | null>(null);
  const [pendingDeleteVeh, setPendingDeleteVeh] =
    useState<CrmVehicleItem | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "Urbania" as FleetCategory,
    seats: "17 + 1 Driver",
    rateSummary: "From ₹11,500/-",
    extraKmRate: "₹35 / km",
    driverDa: "₹400 / day",
    image: "/images/fleet/urbania-white.webp",
  });

  const filtered = vehicles.filter((v) => {
    if (catFilter !== "All" && v.category !== catFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      v.name.toLowerCase().includes(q) ||
      v.seats.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q)
    );
  });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !form.name.trim()) return;
    const created: CrmVehicleItem = {
      id: `veh-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      seats: form.seats.trim(),
      rateSummary: form.rateSummary.trim(),
      extraKmRate: form.extraKmRate.trim(),
      driverDa: form.driverDa.trim(),
      image: form.image,
      available: true,
    };
    onUpdateVehicles(
      [created, ...vehicles],
      "VEHICLE_ADDED",
      created.name,
      `Added fleet coach "${created.name}" (${created.seats}).`
    );
    setShowAdd(false);
    setForm({
      name: "",
      category: "Urbania",
      seats: "17 + 1 Driver",
      rateSummary: "From ₹11,500/-",
      extraKmRate: "₹35 / km",
      driverDa: "₹400 / day",
      image: "/images/fleet/urbania-white.webp",
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <CrmFilterHeader
        value={query}
        onChange={setQuery}
        placeholder="Search vehicle name, seat count, or class..."
        canAdd={canEdit}
        addLabel="Add Vehicle"
        onAdd={() => setShowAdd(true)}
        chips={[
          {
            id: "All",
            label: `All (${vehicles.length})`,
            active: catFilter === "All",
            onClick: () => setCatFilter("All"),
          },
          ...FLEET_CATEGORIES.map((c) => ({
            id: c,
            label: `${c} (${vehicles.filter((v) => v.category === c).length})`,
            active: catFilter === c,
            onClick: () => setCatFilter(c),
          })),
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {filtered.map((veh) => (
          <div
            key={veh.id}
            className="rounded-2xl border border-[#dfd6c7] bg-white overflow-hidden shadow-2xs flex flex-col justify-between text-xs"
          >
            <div>
              <div className="relative aspect-[16/10] bg-[#06214c] overflow-hidden">
                <img
                  src={veh.image}
                  alt={veh.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 backdrop-blur-xs border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-[#1f4987] shadow-2xs">
                  {veh.category}
                </span>
              </div>
              <div className="p-3.5 flex flex-col gap-1.5">
                <h3 className="font-display text-sm font-bold text-[#06214c] flex items-center gap-1.5">
                  <Bus className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
                  <span className="truncate">{veh.name}</span>
                </h3>
                <p className="text-[11px] text-[#5a6270]">
                  {veh.seats} · Extra {veh.extraKmRate}
                </p>
                <p className="font-bold text-sm text-[#06214c]">
                  {veh.rateSummary}{" "}
                  <span className="text-[10.5px] font-normal text-[#5a6270]">
                    (DA {veh.driverDa})
                  </span>
                </p>
              </div>
            </div>

            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#f3ede2] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onUpdateVehicles(
                    vehicles.map((v) =>
                      v.id === veh.id ? { ...v, available: !v.available } : v
                    ),
                    "VEHICLE_STATUS_CHANGED",
                    veh.name,
                    `Marked ${veh.name} as ${!veh.available ? "Available" : "On Trip"}.`
                  )
                }
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                  veh.available
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                {veh.available ? "Available" : "On Trip"}
              </button>

              <div className="inline-flex items-center gap-1.5">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setEditingVeh({ ...veh })}
                    aria-label={`Edit ${veh.name}`}
                    className="h-8 px-2.5 rounded-lg border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#06214c] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteVeh(veh)}
                    aria-label={`Remove ${veh.name}`}
                    className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {editingVeh && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!canEdit) return;
              onUpdateVehicles(
                vehicles.map((v) => (v.id === editingVeh.id ? editingVeh : v)),
                "VEHICLE_UPDATED",
                editingVeh.name,
                `Updated fleet coach "${editingVeh.name}" details & image.`
              );
              setEditingVeh(null);
            }}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#dfd6c7] p-5 shadow-xl flex flex-col gap-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#06214c]">
                Edit Vehicle — {editingVeh.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingVeh(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ImagePickerField
              value={editingVeh.image}
              onChange={(img) => setEditingVeh({ ...editingVeh, image: img })}
              label="Vehicle Photo"
            />
            <input
              required
              placeholder="Vehicle Name *"
              value={editingVeh.name}
              onChange={(e) =>
                setEditingVeh({ ...editingVeh, name: e.target.value })
              }
              className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={editingVeh.category}
                onChange={(e) =>
                  setEditingVeh({
                    ...editingVeh,
                    category: e.target.value as FleetCategory,
                  })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-2.5 outline-none"
              >
                {FLEET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                placeholder="Seats"
                value={editingVeh.seats}
                onChange={(e) =>
                  setEditingVeh({ ...editingVeh, seats: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Base Rate"
                value={editingVeh.rateSummary}
                onChange={(e) =>
                  setEditingVeh({ ...editingVeh, rateSummary: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
              <input
                placeholder="Extra KM"
                value={editingVeh.extraKmRate}
                onChange={(e) =>
                  setEditingVeh({ ...editingVeh, extraKmRate: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingVeh(null)}
                className="h-9.5 px-4 rounded-xl border border-[#dfd6c7] font-semibold text-[#161b22] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9.5 px-5 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white font-semibold cursor-pointer"
              >
                Save Vehicle
              </button>
            </div>
          </form>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#dfd6c7] p-5 shadow-xl flex flex-col gap-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#06214c]">
                Add Fleet Vehicle
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ImagePickerField
              value={form.image}
              onChange={(img) => setForm({ ...form, image: img })}
              label="Vehicle Photo"
            />
            <input
              required
              placeholder="Vehicle Name (e.g. 20 Seater AC Pushback) *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as FleetCategory })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-2.5 outline-none"
              >
                {FLEET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                placeholder="Seats (e.g. 20 + 1 Driver)"
                value={form.seats}
                onChange={(e) => setForm({ ...form, seats: e.target.value })}
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Base Rate (e.g. From ₹12,500/-)"
                value={form.rateSummary}
                onChange={(e) =>
                  setForm({ ...form, rateSummary: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
              <input
                placeholder="Extra KM (e.g. ₹35 / km)"
                value={form.extraKmRate}
                onChange={(e) =>
                  setForm({ ...form, extraKmRate: e.target.value })
                }
                className="h-9.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white font-semibold cursor-pointer"
            >
              Add to Fleet
            </button>
          </form>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteVeh)}
        title={`Remove Vehicle "${pendingDeleteVeh?.name ?? ""}"?`}
        description={
          pendingDeleteVeh
            ? `Are you sure you want to remove ${pendingDeleteVeh.name} (${pendingDeleteVeh.seats}) from your fleet?`
            : ""
        }
        confirmLabel="Yes, Remove Vehicle"
        onCancel={() => setPendingDeleteVeh(null)}
        onConfirm={() => {
          if (!pendingDeleteVeh) return;
          onUpdateVehicles(
            vehicles.filter((v) => v.id !== pendingDeleteVeh.id),
            "VEHICLE_REMOVED",
            pendingDeleteVeh.name,
            `Removed vehicle "${pendingDeleteVeh.name}" from fleet.`
          );
          setPendingDeleteVeh(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// 4. Gallery Manager (Pure Photos Only: Upload Image + Delete Image)
// ============================================================================

interface CrmGalleryViewProps {
  gallery: CrmGalleryItem[];
  role: CrmRoleId;
  onUpdateGallery: (
    next: CrmGalleryItem[],
    action: string,
    target: string,
    details: string
  ) => void;
}

export function CrmGalleryView({
  gallery,
  role,
  onUpdateGallery,
}: CrmGalleryViewProps) {
  const canEdit = hasPermission(role, "gallery", "edit");
  const canDelete = hasPermission(role, "gallery", "delete");
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudinaryStatus | null>(null);
  const [cloudItems, setCloudItems] = useState<CrmGalleryItem[]>([]);
  const [pendingDeletePhoto, setPendingDeletePhoto] =
    useState<CrmGalleryItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [status, remoteItems] = await Promise.all([
        fetchCloudinaryStatus(),
        fetchCloudGalleryItems(),
      ]);
      if (cancelled) return;
      setCloudStatus(status);
      if (remoteItems) {
        setCloudItems(remoteItems);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const displayedGallery = mergeGalleryWithCloud(gallery, cloudItems);

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!canEdit || !files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      const uploadedItems: CrmGalleryItem[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const item = await uploadGalleryPhotoToCloudinary(files[i]);
        uploadedItems.push(item);
      }
      if (uploadedItems.length > 0) {
        const nextCloud = [...uploadedItems, ...cloudItems];
        setCloudItems(nextCloud);
        onUpdateGallery(
          mergeGalleryWithCloud(gallery, nextCloud),
          "GALLERY_PHOTO_ADDED",
          `${uploadedItems.length} photo(s)`,
          `Uploaded ${uploadedItems.length} photo(s) to Cloudinary gallery.`
        );
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Failed to upload photo to Cloudinary."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-[#dfd6c7] bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#06214c]">
          <ImageIcon className="h-4 w-4 text-[#c58800]" />
          <span>{displayedGallery.length} Photos</span>
          {cloudStatus && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                cloudStatus.configured
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              {cloudStatus.configured ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <Cloud className="h-3 w-3" />
              )}
              <span>
                {cloudStatus.configured
                  ? "Cloudinary CDN Active"
                  : `Cloudinary missing: ${cloudStatus.missing.join(", ")}`}
              </span>
            </span>
          )}
        </div>

        {canEdit && (
          <label className="h-9.5 px-4 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="h-3.5 w-3.5 text-[#f5b700]" />
            <span>{uploading ? "Uploading to Cloudinary..." : "Upload Image"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handleUploadFiles}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {uploadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-600 hover:text-rose-800 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {displayedGallery.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dfd6c7] bg-white p-10 text-center text-xs text-[#5a6270]">
          No gallery photos yet. Use <strong>Upload Image</strong> above to upload real trip photos.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {displayedGallery.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-[4/3] rounded-2xl border border-[#dfd6c7] bg-white overflow-hidden shadow-2xs"
            >
              <AutoFitGalleryImage src={item.image} alt={item.title} />

              {canDelete && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPendingDeletePhoto(item)}
                  aria-label="Delete image"
                  title="Delete Image"
                  className="absolute top-2 right-2 z-20 h-8 w-8 rounded-full bg-white/95 hover:bg-rose-600 border border-rose-200 text-rose-600 hover:text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(pendingDeletePhoto)}
        title="Delete Gallery Photo?"
        description="Are you sure you want to permanently delete this photo from your gallery?"
        confirmLabel={deleting ? "Deleting..." : "Yes, Delete Photo"}
        onCancel={() => {
          if (!deleting) setPendingDeletePhoto(null);
        }}
        onConfirm={async () => {
          if (!pendingDeletePhoto || deleting) return;
          setDeleting(true);
          setUploadError(null);
          try {
            const target = pendingDeletePhoto;
            const isCloudItem =
              target.storage === "cloudinary" ||
              Boolean(target.publicId) ||
              /res\.cloudinary\.com/i.test(target.image || "");

            if (isCloudItem) {
              const res = await deleteGalleryPhotoFromCloudinary(
                target.id || target.publicId || "",
                target.publicId
              );
              if (!res.ok) {
                setUploadError(
                  res.error || "Could not delete photo from server."
                );
                setPendingDeletePhoto(null);
                return;
              }
            }

            const matchesTarget = (entry: CrmGalleryItem) =>
              entry.id === target.id ||
              (Boolean(target.publicId) &&
                entry.publicId === target.publicId) ||
              (Boolean(target.image) && entry.image === target.image);

            const nextCloud = cloudItems.filter((c) => !matchesTarget(c));
            setCloudItems(nextCloud);
            onUpdateGallery(
              displayedGallery.filter((g) => !matchesTarget(g)),
              "GALLERY_PHOTO_REMOVED",
              target.title,
              `Deleted photo "${target.title}" from gallery.`
            );
            setPendingDeletePhoto(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
