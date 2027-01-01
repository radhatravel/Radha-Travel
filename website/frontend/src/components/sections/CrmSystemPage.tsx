import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bus,
  CalendarCheck,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  Images,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  MessageSquareText,
  PhoneCall,
  Receipt,
  Settings,
  ShieldCheck,
  Tag,
  User,
  UserCog,
  Users,
  X,
} from "lucide-react";
import {
  loadCrmBlogs,
  loadCrmGallery,
  loadCrmOffers,
  loadCrmVehicles,
  saveCrmBlogs,
  saveCrmGallery,
  saveCrmOffers,
  saveCrmVehicles,
  type CrmBlogPost,
  type CrmGalleryItem,
  type CrmOfferItem,
  type CrmVehicleItem,
} from "../../data/crmContentData";
import {
  CRM_AUTH_SESSION_KEY,
  CRM_STORE_EVENT,
  ROLE_META,
  appendAuditLog,
  authenticateCrmStaff,
  clearCrmAuthLocalDb,
  hasPermission,
  loadActiveStaffId,
  loadAuditLogs,
  loadCrmAuthLocalDb,
  loadCrmAuthLocalSync,
  loadCrmBookings,
  loadCrmCustomers,
  loadCrmStaff,
  loadManagedPackages,
  resetManagedPackages,
  saveActiveStaffId,
  saveCrmAuthLocalDb,
  saveCrmBookings,
  saveCrmCustomers,
  saveCrmStaff,
  saveManagedPackages,
  type CrmAuditLog,
  type CrmBooking,
  type CrmCustomer,
  type CrmModule,
  type CrmRoleId,
  type CrmStaffMember,
} from "../../data/crmStore";
import {
  fetchCloudGalleryItems,
  mergeGalleryWithCloud,
} from "../../data/mediaApi";
import { usePwaInstall } from "../../data/pwaInstall";
import { PACKAGES_STORE_EVENT, type TourPackage } from "../../data/packagesData";
import { RADHA_BRAND } from "../../data/radhaTravelData";
import {
  REVIEW_STORE_EVENT,
  loadPublicReviews,
  type PublicReview,
} from "../../data/reviewSystemStore";
import { CrmDashboardView } from "../crm/CrmDashboardView";
import { CrmPackagesView } from "../crm/CrmPackagesView";
import { CrmBookingsView } from "../crm/CrmBookingsView";
import { CrmCustomersView } from "../crm/CrmCustomersView";
import { CrmCallsWhatsAppView } from "../crm/CrmCallsWhatsAppView";
import { CrmInvoicesView } from "../crm/CrmInvoicesView";
import {
  CrmBlogsView,
  CrmGalleryView,
  CrmOffersView,
  CrmVehiclesView,
} from "../crm/CrmContentModulesView";
import { CrmAuditView, CrmRbacView } from "../crm/CrmRbacAuditView";
import { CrmReportsView } from "../crm/CrmReportsView";
import { CrmProfileSettingsModal } from "../crm/CrmProfileSettingsModal";
import {
  buildBookingFromTwoStepPayload,
  type TwoStepBookingPayload,
} from "../crm/TwoStepBookingForm";
import { StyledSelect } from "../crm/StyledSelect";
import { AdminReviewPanel } from "./AdminReviewPanel";

interface CrmSystemPageProps {
  onBack: () => void;
  initialTab?: CrmModule;
}

const NAV_SECTIONS: {
  heading: string;
  items: { id: CrmModule; label: string; icon: typeof LayoutDashboard }[];
}[] = [
  {
    heading: "Operations",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "bookings", label: "Booking Tracking", icon: CalendarCheck },
      { id: "customers", label: "Customer", icon: Users },
      { id: "invoices", label: "Invoices / E-Bills", icon: Receipt },
      { id: "whatsapp", label: "Calls & WhatsApp", icon: PhoneCall },
      { id: "reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    heading: "Website Control",
    items: [
      { id: "packages", label: "Tour Packages", icon: MapPin },
      { id: "vehicles", label: "Vehicles", icon: Bus },
      { id: "offers", label: "Offers", icon: Tag },
      { id: "blogs", label: "Blogs", icon: FileText },
      { id: "gallery", label: "Gallery", icon: Images },
      { id: "reviews", label: "Reviews & AI", icon: MessageSquareText },
    ],
  },
  {
    heading: "Governance",
    items: [
      { id: "rbac", label: "Role Access (RBAC)", icon: UserCog },
      { id: "audit", label: "Audit Logs", icon: Activity },
    ],
  },
];

const SHORT_LABELS: Record<CrmModule, string> = {
  overview: "Home",
  bookings: "Bookings",
  customers: "Customers",
  invoices: "Invoices",
  whatsapp: "Calls/WA",
  reports: "Reports",
  packages: "Packages",
  vehicles: "Vehicles",
  offers: "Offers",
  blogs: "Blogs",
  gallery: "Gallery",
  reviews: "Reviews",
  rbac: "Roles",
  audit: "Audit",
};

const TAB_TITLES: Record<CrmModule, { title: string; subtitle: string }> = {
  overview: {
    title: "Operations Overview",
    subtitle: "Live snapshot of packages, bookings, customers & system audit events.",
  },
  packages: {
    title: "Tour Packages Manager",
    subtitle: "Edit fares, visibility, durations & publish tours live on the website.",
  },
  vehicles: {
    title: "Fleet & Vehicles Manager",
    subtitle: "Manage AC Urbania vans, Sleeper coaches, Mono buses, seats & extra KM rates.",
  },
  offers: {
    title: "Promo Offers Manager",
    subtitle: "Create seasonal discount codes, flat yatra offers & toggle active deals.",
  },
  blogs: {
    title: "Travel Blogs & Guides",
    subtitle: "Write & publish yatra checklists, fleet comparisons & Pune route stories.",
  },
  gallery: {
    title: "Fleet & Yatra Gallery",
    subtitle: "Curate bus, pilgrimage & heritage photos featured across the website.",
  },
  bookings: {
    title: "Booking Tracking Pipeline",
    subtitle: "Track enquiries, assign Urbania/Sleeper vehicles, drivers & advances.",
  },
  customers: {
    title: "Customer",
    subtitle: "View passenger profiles, trip timelines, segments & follow-up notes.",
  },
  invoices: {
    title: "Invoices & E-Bills",
    subtitle: "Create, edit, lock, print A4, download PDF & share E-Bills via WhatsApp.",
  },
  whatsapp: {
    title: "Calls & WhatsApp Agent",
    subtitle: "Monitor MacroDroid missed/answered call alerts, QR pairing & anti-ban queue.",
  },
  reports: {
    title: "Reports & Analytics",
    subtitle: "Trip-wise, date-wise, bus-wise, customer & payment summary reports with CSV export.",
  },
  reviews: {
    title: "Reviews & Gemini AI Studio",
    subtitle: "Moderate passenger reviews, SEO keyword chips & AI generation settings.",
  },
  rbac: {
    title: "Role-Based Access Control",
    subtitle: "Manage team accounts, test role views & inspect module permissions.",
  },
  audit: {
    title: "System Audit Ledger",
    subtitle: "Immutable trail of every operational & website change with CSV export.",
  },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Full-Screen Traditional Enterprise CRM Dashboard (#admin / /admin & #crm / /crm)
 */
export function CrmSystemPage({
  onBack,
  initialTab = "overview",
}: CrmSystemPageProps) {
  const [staff, setStaff] = useState<CrmStaffMember[]>(loadCrmStaff);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    const localSession = loadCrmAuthLocalSync();
    if (!localSession) return false;
    const currentStaff = loadCrmStaff();
    return currentStaff.some(
      (s) => s.id === localSession.staffId && s.active
    );
  });
  const [loginIdInput, setLoginIdInput] = useState("");
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [authError, setAuthError] = useState("");
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileSettingsOpen, setProfileSettingsOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const { isInstalled, isIos, promptInstall } = usePwaInstall();

  const handleInstallClick = async () => {
    setProfileMenuOpen(false);
    if (window.location.pathname.replace(/\/+$/, "") !== "/admin") {
      window.location.assign("/admin");
      return;
    }
    const outcome = await promptInstall();
    if (outcome === "manual") {
      setInstallGuideOpen(true);
    }
  };
  const mobileProfileMenuRef = useRef<HTMLDivElement>(null);
  const desktopProfileMenuRef = useRef<HTMLDivElement>(null);

  const [activeStaffId, setActiveStaffId] = useState<string>(() => {
    const localSession = loadCrmAuthLocalSync();
    if (localSession?.staffId) return localSession.staffId;
    return loadActiveStaffId();
  });
  const [permVersion, setPermVersion] = useState(0);
  const [packages, setPackages] = useState<TourPackage[]>(loadManagedPackages);
  const [bookings, setBookings] = useState<CrmBooking[]>(loadCrmBookings);
  const [customers, setCustomers] = useState<CrmCustomer[]>(loadCrmCustomers);
  const [blogs, setBlogs] = useState<CrmBlogPost[]>(loadCrmBlogs);
  const [offers, setOffers] = useState<CrmOfferItem[]>(loadCrmOffers);
  const [vehicles, setVehicles] = useState<CrmVehicleItem[]>(loadCrmVehicles);
  const [gallery, setGallery] = useState<CrmGalleryItem[]>(loadCrmGallery);
  const [cloudGallery, setCloudGallery] = useState<CrmGalleryItem[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>(loadPublicReviews);
  const [auditLogs, setAuditLogs] = useState<CrmAuditLog[]>(loadAuditLogs);

  const syncedGallery = useMemo(
    () => mergeGalleryWithCloud(gallery, cloudGallery),
    [gallery, cloudGallery]
  );

  const activeUser = staff.find((s) => s.id === activeStaffId) ?? staff[0];
  const isSuperAdmin = activeUser.role === "super_admin";
  const visibleTabs = useMemo(
    () => {
      void permVersion;
      return NAV_SECTIONS.flatMap((s) => s.items).filter((tab) =>
        hasPermission(activeUser.role, tab.id, "view")
      );
    },
    [activeUser, permVersion]
  );

  const [activeTab, setActiveTab] = useState<CrmModule>(() =>
    hasPermission(activeUser.role, initialTab, "view")
      ? initialTab
      : "overview"
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title = "Admin Dashboard | Radha Travel CRM";

    const robotsMeta = document.createElement("meta");
    robotsMeta.name = "robots";
    robotsMeta.content = "noindex, nofollow";
    document.head.appendChild(robotsMeta);

    const syncCloudGallery = () => {
      void fetchCloudGalleryItems().then((remote) => {
        if (remote) setCloudGallery(remote);
      });
    };

    const syncCrm = () => {
      setBookings(loadCrmBookings());
      setCustomers(loadCrmCustomers());
      setBlogs(loadCrmBlogs());
      setOffers(loadCrmOffers());
      setVehicles(loadCrmVehicles());
      setGallery(loadCrmGallery());
      setStaff(loadCrmStaff());
      setActiveStaffId(loadActiveStaffId());
      setAuditLogs(loadAuditLogs());
      setPermVersion((v) => v + 1);
      syncCloudGallery();
    };
    const syncPkgs = () => setPackages(loadManagedPackages());
    const syncReviews = () => setReviews(loadPublicReviews());

    syncCloudGallery();
    window.addEventListener(CRM_STORE_EVENT, syncCrm);
    window.addEventListener(PACKAGES_STORE_EVENT, syncPkgs);
    window.addEventListener(REVIEW_STORE_EVENT, syncReviews);
    window.addEventListener("storage", syncCrm);

    return () => {
      document.title = previousTitle;
      robotsMeta.remove();
      window.removeEventListener(CRM_STORE_EVENT, syncCrm);
      window.removeEventListener(PACKAGES_STORE_EVENT, syncPkgs);
      window.removeEventListener(REVIEW_STORE_EVENT, syncReviews);
      window.removeEventListener("storage", syncCrm);
    };
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inMobile =
        mobileProfileMenuRef.current?.contains(target) ?? false;
      const inDesktop =
        desktopProfileMenuRef.current?.contains(target) ?? false;
      if (!inMobile && !inDesktop) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    let active = true;
    void loadCrmAuthLocalDb().then((session) => {
      if (!active || !session) return;
      const currentStaff = loadCrmStaff();
      const matched = currentStaff.find(
        (s) => s.id === session.staffId && s.active
      );
      if (matched) {
        saveActiveStaffId(matched.id);
        setActiveStaffId(matched.id);
        setUnlocked(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasPermission(activeUser.role, activeTab, "view")) {
      setActiveTab(visibleTabs[0]?.id ?? "overview");
    }
  }, [activeUser.role, activeTab, visibleTabs]);

  const trimmedEmail = loginIdInput.trim();
  const trimmedPassword = passcodeInput.trim();
  const emailValid = EMAIL_REGEX.test(trimmedEmail);
  const passwordValid = trimmedPassword.length >= 4;
  const emailValidationError =
    emailTouched && trimmedEmail.length > 0 && !emailValid
      ? "Enter a valid email address"
      : emailTouched && trimmedEmail.length === 0
        ? "Staff Login ID / Email is required"
        : "";
  const passwordValidationError =
    passwordTouched && trimmedPassword.length > 0 && !passwordValid
      ? "Password must be at least 4 characters"
      : passwordTouched && trimmedPassword.length === 0
        ? "Password is required"
        : "";
  const isLoginFormValid = emailValid && passwordValid;

  const handleUnlock = (event: FormEvent) => {
    event.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (!isLoginFormValid) return;

    const auth = authenticateCrmStaff(loginIdInput, passcodeInput);
    if (auth.ok) {
      saveActiveStaffId(auth.member.id);
      setActiveStaffId(auth.member.id);
      try {
        window.sessionStorage.setItem(CRM_AUTH_SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      void saveCrmAuthLocalDb({
        staffId: auth.member.id,
        email: auth.member.email,
        role: auth.member.role,
        signedInAt: new Date().toISOString(),
      });
      setUnlocked(true);
      setAuthError("");
      setLoginIdInput("");
      setPasscodeInput("");
      setEmailTouched(false);
      setPasswordTouched(false);
      setAuditLogs(
        appendAuditLog({
          actorName: auth.member.name,
          actorRole: auth.member.role,
          module: "overview",
          action: "CRM_LOGIN",
          target: "Admin Dashboard",
          details: `${auth.member.name} (${auth.member.email}) signed in to the CRM Dashboard.`,
        })
      );
      return;
    }
    setAuthError(auth.error);
  };

  const handleLock = () => {
    setProfileMenuOpen(false);
    setAuditLogs(
      appendAuditLog({
        actorName: activeUser.name,
        actorRole: activeUser.role,
        module: "overview",
        action: "CRM_LOGOUT",
        target: "Admin Dashboard",
        details: `${activeUser.name} logged out of the CRM Dashboard.`,
      })
    );
    void clearCrmAuthLocalDb();
    setEmailTouched(false);
    setPasswordTouched(false);
    setAuthError("");
    setUnlocked(false);
  };

  const handleSwitchStaff = (member: CrmStaffMember) => {
    if (activeUser.role !== "super_admin") return;
    setActiveStaffId(member.id);
    saveActiveStaffId(member.id);
    setAuditLogs(
      appendAuditLog({
        actorName: member.name,
        actorRole: member.role,
        module: "rbac",
        action: "ROLE_SWITCHED",
        target: ROLE_META[member.role].label,
        details: `Switched active dashboard role to ${member.name} (${ROLE_META[member.role].label}).`,
      })
    );
  };

  const handleSaveProfileSettings = (payload: {
    targetStaffId: string;
    name: string;
    avatarUrl?: string;
    role: CrmRoleId;
    newPassword?: string;
  }) => {
    const existingTarget = staff.find((s) => s.id === payload.targetStaffId);
    if (!existingTarget) return;

    const effectiveRole =
      activeUser.role === "super_admin" ? payload.role : existingTarget.role;

    const nextStaff = staff.map((member) =>
      member.id !== payload.targetStaffId
        ? member
        : {
            ...member,
            name: payload.name,
            avatarUrl: payload.avatarUrl,
            role: effectiveRole,
            password: payload.newPassword ?? member.password,
          }
    );

    setStaff(nextStaff);
    saveCrmStaff(nextStaff);

    if (payload.targetStaffId === activeUser.id) {
      void saveCrmAuthLocalDb({
        staffId: existingTarget.id,
        email: existingTarget.email,
        role: effectiveRole,
        signedInAt: new Date().toISOString(),
      });
    }

    const updatedFields: string[] = [];
    if (payload.name !== existingTarget.name) updatedFields.push("name");
    if (payload.avatarUrl !== existingTarget.avatarUrl) updatedFields.push("photo");
    if (effectiveRole !== existingTarget.role) {
      updatedFields.push(`role -> ${ROLE_META[effectiveRole].label}`);
    }
    if (payload.newPassword) updatedFields.push("password");

    setAuditLogs(
      appendAuditLog({
        actorName: activeUser.name,
        actorRole: activeUser.role,
        module: "rbac",
        action: "PROFILE_SETTINGS_UPDATED",
        target: payload.name,
        details: `Updated ${payload.name}'s profile (${
          updatedFields.length > 0 ? updatedFields.join(", ") : "saved"
        }).`,
      })
    );
  };

  const ensureCustomerForBooking = (
    name: string,
    phone: string,
    city: string
  ): string => {
    const existing = customers.find(
      (c) =>
        (phone && phone !== "Pending" && c.phone === phone) ||
        c.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) return existing.id;

    const now = new Date().toISOString();
    const created: CrmCustomer = {
      id: `cust-${Date.now()}`,
      name,
      phone,
      email: "—",
      city: city || "Pune",
      segment: "First-Time",
      notes: "Created automatically from CRM booking.",
      createdAt: now,
      lastActivityAt: now,
    };
    const nextCustomers = [created, ...customers];
    setCustomers(nextCustomers);
    saveCrmCustomers(nextCustomers);
    return created.id;
  };

  const getBadgeCount = (id: CrmModule): number | null => {
    if (id === "packages") return packages.filter((p) => p.publishedOnGrid).length;
    if (id === "vehicles") return vehicles.length;
    if (id === "offers") return offers.filter((o) => o.active).length;
    if (id === "blogs") return blogs.filter((b) => b.published).length;
    if (id === "gallery") return syncedGallery.length;
    if (id === "bookings") return bookings.filter((b) => b.status === "Enquiry").length;
    if (id === "customers") return customers.length;
    if (id === "reviews") return reviews.length;
    if (id === "audit") return auditLogs.length;
    return null;
  };

  const installGuideModal = installGuideOpen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Install Radha Travel Admin App"
      onClick={() => setInstallGuideOpen(false)}
      className="fixed inset-0 z-50 bg-[#06214c]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl flex flex-col gap-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-[#06214c] text-[#f5b700] flex items-center justify-center shrink-0">
              <Download className="h-4 w-4" />
            </span>
            <h3 className="font-display text-sm font-bold text-[#06214c]">
              Install Admin App
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setInstallGuideOpen(false)}
            aria-label="Close install instructions"
            className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {isIos
            ? "On iPhone / iPad Safari: ensure the address bar shows /admin, tap the Share button, then choose “Add to Home Screen” for Radha Admin."
            : "Install Radha Admin as its own standalone app that opens directly to /admin:"}
        </p>

        {!isIos && (
          <ul className="space-y-1.5 rounded-xl bg-[#f4f7fb] border border-slate-200/80 p-3 text-xs text-slate-700">
            <li>
              <strong>Android Chrome:</strong> Open <strong>/admin</strong>, tap menu (<strong>⋮</strong>) →{" "}
              <strong>Install app</strong> or <strong>Add to Home screen</strong>.
            </li>
            <li>
              <strong>Desktop Chrome / Edge:</strong> Click the install icon in the right side of the address bar on <strong>/admin</strong>.
            </li>
          </ul>
        )}

        <button
          type="button"
          onClick={() => setInstallGuideOpen(false)}
          className="h-9.5 w-full rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  // Full-Screen Traditional Admin Login Screen
  if (!unlocked) {
    return (
      <div className="min-h-screen w-full bg-[#f4f6fa] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xl flex flex-col gap-5">
          <div className="flex flex-col items-center text-center gap-2 border-b border-slate-100 pb-4">
            <img
              src={RADHA_BRAND.logoUrl}
              alt={RADHA_BRAND.name}
              className="h-12 w-auto object-contain"
            />
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#06214c]">
              <Lock className="h-3 w-3 text-[#c58800]" />
              Admin &amp; CRM Sign In
            </span>
            <p className="text-xs text-slate-500">
              Sign in with your assigned Staff Email &amp; Password. First login
              is saved securely in your local browser DB.
            </p>
          </div>

          <form onSubmit={handleUnlock} noValidate className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Staff Login ID / Email
              <input
                type="email"
                required
                value={loginIdInput}
                onBlur={() => setEmailTouched(true)}
                onChange={(e) => {
                  setLoginIdInput(e.target.value);
                  if (authError) setAuthError("");
                }}
                placeholder="Enter your staff email"
                autoFocus
                className={`h-11 w-full rounded-xl border bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:bg-white ${
                  emailValidationError
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-300 focus:border-[#06214c]"
                }`}
              />
              {emailValidationError && (
                <span className="text-[11px] font-medium text-rose-600">
                  {emailValidationError}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Password
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={4}
                  value={passcodeInput}
                  onBlur={() => setPasswordTouched(true)}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError("");
                  }}
                  placeholder="Enter staff password"
                  className={`h-11 w-full rounded-xl border bg-slate-50 pl-3.5 pr-10 text-sm text-slate-900 outline-none focus:bg-white ${
                    passwordValidationError
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-slate-300 focus:border-[#06214c]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordValidationError && (
                <span className="text-[11px] font-medium text-rose-600">
                  {passwordValidationError}
                </span>
              )}
            </label>

            {authError && (
              <p className="text-xs font-medium text-rose-600">{authError}</p>
            )}

            <button
              type="submit"
              disabled={!isLoginFormValid}
              className="h-11 w-full rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#06214c]"
            >
              Sign In to Dashboard
            </button>
          </form>

          <div className="flex flex-col items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#06214c]/20 bg-[#f4f7fb] hover:bg-[#e8eff9] px-4 py-1.5 text-xs font-semibold text-[#06214c] cursor-pointer transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-[#c58800]" />
                <span>Install Admin App</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBack}
              className="self-center inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#06214c] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Public Website
            </button>
          </div>
        </div>
        {installGuideModal}
      </div>
    );
  }

  const currentMeta = TAB_TITLES[activeTab] ?? TAB_TITLES.overview;
  const activeRoleMeta = ROLE_META[activeUser.role] ?? ROLE_META.audit_viewer;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 text-slate-800">
      {/* Sidebar Brand Header */}
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 bg-[#fdfaf3]">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={RADHA_BRAND.logoUrl}
            alt={RADHA_BRAND.name}
            className="h-9 w-auto object-contain shrink-0"
          />
          <span className="rounded bg-[#f5b700] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#06214c]">
            CRM
          </span>
        </div>
      </div>

      {/* Grouped Vertical Navigation */}
      <nav
        aria-label="CRM Sidebar Navigation"
        className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5"
      >
        {NAV_SECTIONS.map((group) => {
          const allowedItems = group.items.filter((item) =>
            hasPermission(activeUser.role, item.id, "view")
          );
          if (allowedItems.length === 0) return null;

          return (
            <div key={group.heading} className="flex flex-col gap-1">
              <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {group.heading}
              </p>
              {allowedItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const count = getBadgeCount(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                    }}
                    className={`w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? "bg-[#fef7dc] border border-[#f5b700]/75 text-[#06214c] shadow-2xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#06214c]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#c58800]" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold font-mono ${
                          active
                            ? "bg-[#f5b700]/25 text-[#06214c]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Active Staff Card */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70 flex flex-col gap-2 shrink-0">
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <p className="text-xs font-bold text-[#06214c] truncate">
            {activeUser.name}
          </p>
          <p className="text-[10.5px] font-semibold text-[#c58800]">
            {activeRoleMeta.label}
          </p>
        </div>
      </div>
    </div>
  );

  const centerBottomTab =
    visibleTabs.find((t) => t.id === "overview") ?? visibleTabs[0];
  const sideBottomTabs = visibleTabs.filter(
    (t) => t.id !== centerBottomTab?.id
  );
  const leftBottomTabs = sideBottomTabs.slice(0, 2);
  const rightBottomTab = sideBottomTabs[2];
  const secondaryBottomTabs = sideBottomTabs.slice(3);
  const isSecondaryActive = secondaryBottomTabs.some(
    (tab) => tab.id === activeTab
  );

  const activeStaffOptions = staff
    .filter((s) => s.active)
    .map((s) => ({
      value: s.id,
      label: `${s.name} (${ROLE_META[s.role].label})`,
    }));

  const profileDropdownMenu = profileMenuOpen && (
    <div
      role="menu"
      aria-label="Admin profile options"
      className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50"
    >
      <div className="px-4 py-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          {activeUser.avatarUrl ? (
            <img
              src={activeUser.avatarUrl}
              alt={activeUser.name}
              className="h-10 w-10 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <span className="h-10 w-10 rounded-xl bg-[#fef7dc] border border-[#f5b700]/70 text-[#06214c] font-display text-xs font-bold flex items-center justify-center shrink-0">
              {activeUser.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#06214c] truncate">
              {activeUser.name}
            </p>
            <p className="font-mono text-[11px] text-slate-500 truncate">
              {activeUser.email}
            </p>
          </div>
        </div>
        <span className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-[#06214c]">
          {activeRoleMeta.label}
        </span>
      </div>

      {/* Mobile Staff Role Switcher — Strictly Super Admin Only */}
      {isSuperAdmin && (
        <div className="sm:hidden px-4 py-2.5 border-b border-slate-100">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Switch Staff Role
          </label>
          <StyledSelect
            value={activeUser.id}
            onChange={(val) => {
              const found = staff.find((s) => s.id === val);
              if (found) handleSwitchStaff(found);
              setProfileMenuOpen(false);
            }}
            ariaLabel="Switch staff role"
            fullWidth
            options={activeStaffOptions}
            triggerClassName="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-[#06214c]"
          />
        </div>
      )}

      <div className="px-1.5 pt-1.5 flex flex-col gap-0.5">
        {!isInstalled && (
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleInstallClick()}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#06214c] hover:bg-[#f4f7fb] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
            <span>Install App</span>
          </button>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setProfileMenuOpen(false);
            setProfileSettingsOpen(true);
          }}
          className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#06214c] hover:bg-[#f4f7fb] inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Settings className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
          <span>Profile Settings</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={handleLock}
          className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#f4f7fb] flex text-slate-900">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 w-full flex flex-col min-h-screen">
        {/* Sticky App Top Header */}
        <header className="sticky top-0 z-30 w-full bg-transparent lg:bg-white/95 lg:backdrop-blur-md lg:border-b lg:border-slate-100">
          {/* Mobile & Tablet Stepped Floating Pill Navbar */}
          <div className="lg:hidden w-full px-2.5 pt-2 pb-1.5">
            <div className="relative flex items-end drop-shadow-[0_10px_24px_rgba(6,33,76,0.14)]">
              {/* Raised Left Logo Shoulder */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("overview");
                  setProfileMenuOpen(false);
                }}
                aria-label="Go to CRM Dashboard"
                className="h-14 bg-white rounded-l-[22px] pl-3 pr-1.5 flex items-center shrink-0 cursor-pointer"
              >
                <img
                  src={RADHA_BRAND.logoUrl}
                  alt={RADHA_BRAND.name}
                  className="h-10.5 w-auto object-contain object-left shrink-0"
                />
              </button>

              {/* Smooth S-Curve Step Connector */}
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
              <div className="flex-1 h-11 bg-white rounded-r-[22px] pr-2 pl-0.5 flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1 pr-1">
                  <h1 className="font-display text-xs sm:text-sm font-bold text-[#06214c] truncate leading-tight">
                    {currentMeta.title}
                  </h1>
                  <p className="text-[10px] font-medium text-slate-400 truncate leading-tight">
                    {activeRoleMeta.label}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isInstalled && (
                    <button
                      type="button"
                      onClick={() => void handleInstallClick()}
                      aria-label="Install Admin App"
                      title="Install Admin App"
                      className="h-8 px-2.5 rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                    >
                      <Download className="h-3 w-3 text-[#f5b700] shrink-0" />
                      <span>Install</span>
                    </button>
                  )}

                  <div className="relative" ref={mobileProfileMenuRef}>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((prev) => !prev)}
                      aria-label="Open profile menu"
                      title={activeUser.name}
                      aria-expanded={profileMenuOpen}
                      aria-haspopup="menu"
                      className="h-8.5 w-8.5 rounded-full border border-slate-200/90 bg-[#eef3fb] hover:border-[#06214c] text-[#06214c] inline-flex items-center justify-center cursor-pointer transition-colors overflow-hidden"
                    >
                      {activeUser.avatarUrl ? (
                        <img
                          src={activeUser.avatarUrl}
                          alt={activeUser.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </button>
                    {profileDropdownMenu}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Top Header (lg+) */}
          <div className="hidden lg:flex h-16 px-8 items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <span>Admin</span>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-[#06214c]">
                  {currentMeta.title}
                </span>
              </div>
              <h1 className="font-display text-base font-bold text-[#06214c] truncate leading-tight">
                {currentMeta.title}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="h-9.5 px-3.5 rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                >
                  <Download className="h-3.5 w-3.5 text-[#f5b700] shrink-0" />
                  <span>Install App</span>
                </button>
              )}

              {/* Active Staff / Role Switcher — Strictly Super Admin Only */}
              {isSuperAdmin ? (
                <div className="w-60">
                  <StyledSelect
                    value={activeUser.id}
                    onChange={(val) => {
                      const found = staff.find((s) => s.id === val);
                      if (found) handleSwitchStaff(found);
                    }}
                    ariaLabel="Active Staff Role"
                    fullWidth
                    icon={<ShieldCheck className="h-3.5 w-3.5 text-[#c58800]" />}
                    options={activeStaffOptions}
                    menuAlign="right"
                    triggerClassName="h-9.5 w-full rounded-full border border-slate-200/90 bg-slate-50 px-3 text-xs font-semibold text-[#06214c]"
                  />
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#06214c]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#c58800]" />
                  {activeUser.name} ({activeRoleMeta.label})
                </span>
              )}

              {/* Profile Icon Dropdown with Staff Info, Settings & Log Out */}
              <div className="relative" ref={desktopProfileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-label="Open profile menu"
                  title={activeUser.name}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="h-9.5 w-9.5 rounded-full border border-slate-200/80 bg-[#eef3fb] hover:border-[#06214c] text-[#06214c] inline-flex items-center justify-center cursor-pointer transition-colors shadow-2xs overflow-hidden"
                >
                  {activeUser.avatarUrl ? (
                    <img
                      src={activeUser.avatarUrl}
                      alt={activeUser.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-4.5 w-4.5" />
                  )}
                </button>
                {profileDropdownMenu}
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Canvas (padded at bottom on mobile for floating app dock) */}
        <div className="flex-1 min-w-0 p-3.5 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-8 max-w-[1440px] w-full mx-auto flex flex-col gap-4">
          <p className="hidden sm:block text-xs text-slate-400 -mt-1">
            {currentMeta.subtitle}
          </p>

          {activeTab === "overview" && (
            <CrmDashboardView
              role={activeUser.role}
              packages={packages}
              bookings={bookings}
              customers={customers}
              reviews={reviews}
              auditLogs={auditLogs}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "packages" && (
            <CrmPackagesView
              packages={packages}
              role={activeUser.role}
              onSavePackages={(next, summary) => {
                setPackages(next);
                saveManagedPackages(
                  next,
                  { name: activeUser.name, role: activeUser.role },
                  summary
                );
                setAuditLogs(loadAuditLogs());
              }}
              onResetPackages={() => {
                resetManagedPackages({
                  name: activeUser.name,
                  role: activeUser.role,
                });
                setPackages(loadManagedPackages());
                setAuditLogs(loadAuditLogs());
              }}
            />
          )}

          {activeTab === "bookings" && (
            <CrmBookingsView
              bookings={bookings}
              customers={customers}
              role={activeUser.role}
              onEnsureCustomer={ensureCustomerForBooking}
              onUpdateBookings={(next, action, target, details) => {
                setBookings(next);
                saveCrmBookings(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "bookings",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "customers" && (
            <CrmCustomersView
              customers={customers}
              bookings={bookings}
              role={activeUser.role}
              onUpdateCustomers={(next, action, target, details) => {
                setCustomers(next);
                saveCrmCustomers(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "customers",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "vehicles" && (
            <CrmVehiclesView
              vehicles={vehicles}
              role={activeUser.role}
              onUpdateVehicles={(next, action, target, details) => {
                setVehicles(next);
                saveCrmVehicles(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "vehicles",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "offers" && (
            <CrmOffersView
              offers={offers}
              role={activeUser.role}
              onUpdateOffers={(next, action, target, details) => {
                setOffers(next);
                saveCrmOffers(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "offers",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "blogs" && (
            <CrmBlogsView
              blogs={blogs}
              role={activeUser.role}
              onUpdateBlogs={(next, action, target, details) => {
                setBlogs(next);
                saveCrmBlogs(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "blogs",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "gallery" && (
            <CrmGalleryView
              gallery={gallery}
              role={activeUser.role}
              onUpdateGallery={(next, action, target, details) => {
                setGallery(next);
                setCloudGallery(next.filter((g) => g.storage === "cloudinary"));
                saveCrmGallery(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "gallery",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "reviews" && (
            <AdminReviewPanel
              embedded
              onBack={onBack}
              onAuditAction={(action, target, details) => {
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "reviews",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "rbac" && (
            <CrmRbacView
              staff={staff}
              activeStaffId={activeUser.id}
              onSwitchStaff={handleSwitchStaff}
              onSaveStaff={(next, action, target, details) => {
                setStaff(next);
                saveCrmStaff(next);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "rbac",
                    action,
                    target,
                    details,
                  })
                );
              }}
              onAuditOnly={(action, target, details) => {
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "rbac",
                    action,
                    target,
                    details,
                  })
                );
              }}
            />
          )}

          {activeTab === "invoices" && (
            <CrmInvoicesView
              bookings={bookings}
              onCreateDirectBooking={(payload: TwoStepBookingPayload) => {
                const custId = ensureCustomerForBooking(
                  payload.customerName,
                  payload.customerPhone || "Pending",
                  payload.fromCity
                );
                const created = buildBookingFromTwoStepPayload(payload, {
                  customerId: custId,
                  existingCount: bookings.length,
                  source: "Direct Invoice",
                  status: "Confirmed",
                });
                const nextBookings = [created, ...bookings];
                setBookings(nextBookings);
                saveCrmBookings(nextBookings);
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "invoices",
                    action: "DIRECT_INVOICE_CREATED",
                    target: created.bookingCode,
                    details: `Created Direct Invoice & synced Booking ${created.bookingCode} for ${created.customerName} (${created.routeLabel}).`,
                  })
                );
                return created;
              }}
              onAudit={(action, target, details) =>
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "invoices",
                    action,
                    target,
                    details,
                  })
                )
              }
            />
          )}

          {activeTab === "whatsapp" && <CrmCallsWhatsAppView />}

          {activeTab === "reports" && (
            <CrmReportsView
              bookings={bookings}
              customers={customers}
              packages={packages}
              role={activeUser.role}
              onAuditExport={(reportTitle, rowCount) => {
                setAuditLogs(
                  appendAuditLog({
                    actorName: activeUser.name,
                    actorRole: activeUser.role,
                    module: "reports",
                    action: "REPORT_EXPORTED",
                    target: reportTitle,
                    details: `Exported ${reportTitle} (${rowCount} rows) as CSV.`,
                  })
                );
              }}
            />
          )}

          {activeTab === "audit" && (
            <CrmAuditView auditLogs={auditLogs} role={activeUser.role} />
          )}
        </div>
      </div>

      {/* Mobile App Bottom Sheet for Extra Controls & Website Switch */}
      {moreSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            onClick={() => setMoreSheetOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-label="More Admin Controls"
            className="relative z-10 max-h-[78vh] overflow-y-auto rounded-t-[24px] bg-white border-t border-slate-200 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-[0_-14px_40px_rgba(6,33,76,0.16)] flex flex-col gap-3.5"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#c58800]">
                  Admin App Controls
                </p>
                <p className="font-display text-sm font-bold text-[#06214c]">
                  Website, Governance &amp; Tools
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                aria-label="Close controls sheet"
                className="h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {secondaryBottomTabs.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {secondaryBottomTabs.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const count = getBadgeCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMoreSheetOpen(false);
                      }}
                      className={`rounded-2xl border p-3.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#fef7dc] border-[#f5b700] text-[#06214c]"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#06214c]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-[#fef7dc] border border-[#f5b700]/70 text-[#06214c]"
                              : "bg-white border border-slate-200 text-[#06214c]"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-bold truncate">
                          {item.label}
                        </span>
                      </span>
                      {count !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold font-mono shrink-0 ${
                            active
                              ? "bg-[#f5b700]/25 text-[#06214c]"
                              : "bg-[#eef3fb] text-[#06214c] border border-slate-200/70"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Sculpted-Notch App Bottom Navigation Dock */}
      <nav
        aria-label="Admin App Bottom Navigation"
        className="lg:hidden fixed bottom-3 inset-x-3 z-40 pointer-events-none flex justify-center pb-[env(safe-area-inset-bottom)]"
      >
        <div className="pointer-events-auto relative w-full max-w-[420px] h-16 flex items-stretch drop-shadow-[0_10px_24px_rgba(6,33,76,0.14)]">
          {/* Left Pill Wing */}
          <div className="flex-1 h-full bg-white rounded-l-[30px] pl-2 flex items-center justify-around">
            {leftBottomTabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMoreSheetOpen(false);
                  }}
                  aria-label={item.label}
                  title={SHORT_LABELS[item.id]}
                  aria-current={active ? "page" : undefined}
                  className="relative h-12 w-12 flex flex-col items-center justify-center cursor-pointer transition-colors"
                >
                  <Icon
                    className={`h-5 w-5 transition-colors ${
                      active
                        ? "text-[#06214c]"
                        : "text-slate-400 hover:text-[#06214c]"
                    }`}
                  />
                  <span
                    className={`mt-1 h-1.5 w-1.5 rounded-full transition-all ${
                      active ? "bg-[#06214c] scale-100" : "scale-0 bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Center Sculpted Notch + Floating Circle Hub */}
          <div className="relative w-[96px] h-full shrink-0">
            <svg
              viewBox="0 0 96 64"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="h-full w-full block"
            >
              <path
                d="M 0,0 C 18,0 22,34 48,34 C 74,34 78,0 96,0 L 96,64 L 0,64 Z"
                fill="#ffffff"
              />
            </svg>

            {centerBottomTab && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(centerBottomTab.id);
                    setMoreSheetOpen(false);
                  }}
                  aria-label={centerBottomTab.label}
                  title={SHORT_LABELS[centerBottomTab.id]}
                  aria-current={
                    activeTab === centerBottomTab.id ? "page" : undefined
                  }
                  className={`absolute left-1/2 -top-5 -translate-x-1/2 h-13.5 w-13.5 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                    activeTab === centerBottomTab.id
                      ? "bg-[#234d8c] text-[#f5b700] shadow-[0_8px_20px_rgba(35,77,140,0.3)]"
                      : "bg-[#234d8c] text-white shadow-[0_8px_18px_rgba(35,77,140,0.22)] hover:text-[#f5b700]"
                  }`}
                >
                  <centerBottomTab.icon className="h-6 w-6" />
                </button>

                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full transition-all ${
                    activeTab === centerBottomTab.id
                      ? "bg-[#06214c] scale-100"
                      : "scale-0 bg-transparent"
                  }`}
                />
              </>
            )}
          </div>

          {/* Right Pill Wing */}
          <div className="flex-1 h-full bg-white rounded-r-[30px] pr-2 flex items-center justify-around">
            {rightBottomTab && (
              <button
                key={rightBottomTab.id}
                type="button"
                onClick={() => {
                  setActiveTab(rightBottomTab.id);
                  setMoreSheetOpen(false);
                }}
                aria-label={rightBottomTab.label}
                title={SHORT_LABELS[rightBottomTab.id]}
                aria-current={activeTab === rightBottomTab.id ? "page" : undefined}
                className="relative h-12 w-12 flex flex-col items-center justify-center cursor-pointer transition-colors"
              >
                <rightBottomTab.icon
                  className={`h-5 w-5 transition-colors ${
                    activeTab === rightBottomTab.id
                      ? "text-[#06214c]"
                      : "text-slate-400 hover:text-[#06214c]"
                  }`}
                />
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full transition-all ${
                    activeTab === rightBottomTab.id
                      ? "bg-[#06214c] scale-100"
                      : "scale-0 bg-transparent"
                  }`}
                />
              </button>
            )}

            {secondaryBottomTabs.length > 0 && (
              <button
                type="button"
                onClick={() => setMoreSheetOpen((prev) => !prev)}
                aria-label="More Admin Controls"
                title="More Controls"
                aria-expanded={moreSheetOpen}
                className="relative h-12 w-12 flex flex-col items-center justify-center cursor-pointer transition-colors"
              >
                <LayoutGrid
                  className={`h-5 w-5 transition-colors ${
                    moreSheetOpen || isSecondaryActive
                      ? "text-[#06214c]"
                      : "text-slate-400 hover:text-[#06214c]"
                  }`}
                />
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full transition-all ${
                    moreSheetOpen || isSecondaryActive
                      ? "bg-[#06214c] scale-100"
                      : "scale-0 bg-transparent"
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      </nav>

      <CrmProfileSettingsModal
        open={profileSettingsOpen}
        activeUser={activeUser}
        staff={staff}
        onClose={() => setProfileSettingsOpen(false)}
        onSaveProfile={handleSaveProfileSettings}
      />

      {installGuideModal}
    </div>
  );
}
