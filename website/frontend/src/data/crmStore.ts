import {
  PACKAGES_DATA,
  type PackageCategory,
  type TourPackage,
} from "./packagesData";

// ============================================================================
// RBAC (Role-Based Access Control) Types & Permission Matrix
// ============================================================================

export type CrmRoleId =
  | "super_admin"
  | "booking_manager"
  | "fleet_coordinator"
  | "review_moderator"
  | "audit_viewer";

export type CrmModule =
  | "overview"
  | "packages"
  | "vehicles"
  | "offers"
  | "blogs"
  | "gallery"
  | "bookings"
  | "customers"
  | "invoices"
  | "whatsapp"
  | "reports"
  | "reviews"
  | "rbac"
  | "audit";

export type CrmAction = "view" | "edit" | "delete" | "manage";

export interface CrmStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  password?: string;
  avatarUrl?: string;
  role: CrmRoleId;
  active: boolean;
  lastActive: string;
  /** Optional per-user permission overrides configured by Super Admin */
  customPermissions?: Partial<Record<CrmModule, CrmAction[]>>;
}

export const ROLE_META: Record<
  CrmRoleId,
  { label: string; description: string; badgeClass: string }
> = {
  super_admin: {
    label: "Super Admin",
    description:
      "Unrestricted access to packages, bookings, customers, reviews, RBAC & audit exports.",
    badgeClass: "bg-[#06214c] text-[#f5b700] border-[#06214c]",
  },
  booking_manager: {
    label: "Booking Manager",
    description:
      "Manages booking pipeline, customer profiles, fare quotes, and views packages.",
    badgeClass: "bg-[#fef7dc] text-[#06214c] border-[#f5b700]/70",
  },
  fleet_coordinator: {
    label: "Fleet Coordinator",
    description:
      "Assigns Urbania/Sleeper coaches, drivers, and pickup checkpoints on active bookings.",
    badgeClass: "bg-[#eef4ff] text-[#06214c] border-[#06214c]/25",
  },
  review_moderator: {
    label: "Review & SEO Lead",
    description:
      "Controls SEO keyword chips, review moderation, Gemini AI settings & package SEO copy.",
    badgeClass: "bg-[#f4eee3] text-[#06214c] border-[#cfc3af]",
  },
  audit_viewer: {
    label: "Audit Viewer",
    description:
      "Strictly read-only access to operational KPIs, records, and audit trails.",
    badgeClass: "bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]",
  },
};

export const PERMISSION_MATRIX: Record<
  CrmRoleId,
  Record<CrmModule, CrmAction[]>
> = {
  super_admin: {
    overview: ["view"],
    packages: ["view", "edit", "delete", "manage"],
    vehicles: ["view", "edit", "delete", "manage"],
    offers: ["view", "edit", "delete", "manage"],
    blogs: ["view", "edit", "delete", "manage"],
    gallery: ["view", "edit", "delete", "manage"],
    bookings: ["view", "edit", "delete", "manage"],
    customers: ["view", "edit", "delete", "manage"],
    invoices: ["view", "edit", "manage"],
    whatsapp: ["view", "edit", "manage"],
    reports: ["view", "manage"],
    reviews: ["view", "edit", "delete", "manage"],
    rbac: ["view", "edit", "delete", "manage"],
    audit: ["view", "manage"],
  },
  booking_manager: {
    overview: ["view"],
    packages: ["view"],
    vehicles: ["view"],
    offers: ["view", "edit"],
    blogs: ["view"],
    gallery: ["view"],
    bookings: ["view", "edit", "manage"],
    customers: ["view", "edit", "manage"],
    invoices: ["view", "edit", "manage"],
    whatsapp: ["view", "edit"],
    reports: ["view", "manage"],
    reviews: ["view"],
    rbac: [],
    audit: [],
  },
  fleet_coordinator: {
    overview: ["view"],
    packages: ["view"],
    vehicles: ["view", "edit", "manage"],
    offers: ["view"],
    blogs: [],
    gallery: ["view", "edit"],
    bookings: ["view", "edit"],
    customers: ["view"],
    invoices: ["view"],
    whatsapp: ["view"],
    reports: ["view"],
    reviews: [],
    rbac: [],
    audit: [],
  },
  review_moderator: {
    overview: ["view"],
    packages: ["view", "edit"],
    vehicles: ["view"],
    offers: ["view", "edit"],
    blogs: ["view", "edit", "delete", "manage"],
    gallery: ["view", "edit", "manage"],
    bookings: [],
    customers: [],
    invoices: [],
    whatsapp: [],
    reports: [],
    reviews: ["view", "edit", "delete", "manage"],
    rbac: [],
    audit: [],
  },
  audit_viewer: {
    overview: ["view"],
    packages: ["view"],
    vehicles: ["view"],
    offers: ["view"],
    blogs: ["view"],
    gallery: ["view"],
    bookings: ["view"],
    customers: ["view"],
    invoices: ["view"],
    whatsapp: ["view"],
    reports: ["view"],
    reviews: ["view"],
    rbac: [],
    audit: [],
  },
};

export const MODULE_AVAILABLE_ACTIONS: Record<CrmModule, CrmAction[]> = {
  overview: ["view"],
  packages: ["view", "edit", "delete", "manage"],
  vehicles: ["view", "edit", "delete", "manage"],
  offers: ["view", "edit", "delete", "manage"],
  blogs: ["view", "edit", "delete", "manage"],
  gallery: ["view", "edit", "delete", "manage"],
  bookings: ["view", "edit", "delete", "manage"],
  customers: ["view", "edit", "delete", "manage"],
  invoices: ["view", "edit", "manage"],
  whatsapp: ["view", "edit", "manage"],
  reports: ["view", "manage"],
  reviews: ["view", "edit", "delete", "manage"],
  rbac: ["view", "edit", "delete", "manage"],
  audit: ["view", "manage"],
};

export const CRM_ROLE_PERMS_KEY = "radha_crm_role_perms_v1";

export type RolePermissionMap = Record<
  CrmRoleId,
  Record<CrmModule, CrmAction[]>
>;

export function loadRolePermissions(): RolePermissionMap {
  try {
    const raw = window.localStorage.getItem(CRM_ROLE_PERMS_KEY);
    if (!raw) return PERMISSION_MATRIX;
    const parsed = JSON.parse(raw) as Partial<RolePermissionMap>;
    const merged = { ...PERMISSION_MATRIX };
    (Object.keys(PERMISSION_MATRIX) as CrmRoleId[]).forEach((r) => {
      if (r === "super_admin") {
        merged[r] = PERMISSION_MATRIX.super_admin;
      } else if (parsed[r]) {
        merged[r] = { ...PERMISSION_MATRIX[r], ...parsed[r] };
      }
    });
    return merged;
  } catch {
    return PERMISSION_MATRIX;
  }
}

export function saveRolePermissions(perms: RolePermissionMap) {
  safeWrite(CRM_ROLE_PERMS_KEY, perms, CRM_STORE_EVENT);
}

export function resetRolePermissions(): RolePermissionMap {
  try {
    window.localStorage.removeItem(CRM_ROLE_PERMS_KEY);
    window.dispatchEvent(new Event(CRM_STORE_EVENT));
  } catch {
    // Ignore storage errors
  }
  return PERMISSION_MATRIX;
}

export function getMemberModuleActions(
  member: Pick<CrmStaffMember, "role" | "customPermissions">,
  module: CrmModule
): CrmAction[] {
  if (member.role === "super_admin") {
    return PERMISSION_MATRIX.super_admin[module] ?? [];
  }
  const roleMatrix = loadRolePermissions();
  const custom = member.customPermissions?.[module];
  if (custom !== undefined) {
    return custom;
  }
  return roleMatrix[member.role]?.[module] ?? [];
}

export function hasPermission(
  role: CrmRoleId,
  module: CrmModule,
  action: CrmAction = "view"
): boolean {
  if (role === "super_admin") {
    return PERMISSION_MATRIX.super_admin[module]?.includes(action) ?? false;
  }
  try {
    const activeId = window.localStorage.getItem(CRM_ACTIVE_USER_KEY);
    const rawStaff = window.localStorage.getItem(CRM_STAFF_KEY);
    if (activeId && rawStaff) {
      const staffList = JSON.parse(rawStaff) as CrmStaffMember[];
      const activeMember = staffList.find((s) => s.id === activeId);
      if (
        activeMember &&
        activeMember.role === role &&
        activeMember.customPermissions &&
        activeMember.customPermissions[module] !== undefined
      ) {
        return activeMember.customPermissions[module]!.includes(action);
      }
    }
  } catch {
    // Fall back to role matrix below
  }
  const roleMatrix = loadRolePermissions();
  return roleMatrix[role]?.[module]?.includes(action) ?? false;
}

// ============================================================================
// Booking, Customer & Audit Types
// ============================================================================

export type BookingStatus = "Enquiry" | "Confirmed" | "Cancelled";

export const BOOKING_STATUSES: BookingStatus[] = [
  "Enquiry",
  "Confirmed",
  "Cancelled",
];

export const CRM_VEHICLE_OPTIONS = [
  "13 Seater AC Urbania",
  "17 Seater AC Urbania",
  "AC Sleeper Bus (34 Berth)",
  "AC Mono Bus (27 Seater)",
  "45/49 Seater Luxury Coach",
  "Pending Vehicle Selection",
] as const;

export interface CrmBooking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  routeLabel: string;
  fromCity: string;
  toCity: string;
  tripType: "Oneway" | "Return" | "Package";
  journeyDate: string;
  returnDate?: string;
  vehicle: string;
  passengers: number;
  driverName: string;
  pickupPoint: string;
  totalFare: number;
  advancePaid: number;
  status: BookingStatus;
  source:
    | "Website Form"
    | "WhatsApp"
    | "Phone Desk"
    | "CRM Manual"
    | "Direct Invoice";
  notes: string;
  updatedAt: string;
}

export type CustomerSegment =
  | "VIP Family"
  | "Corporate"
  | "Pilgrim Group"
  | "First-Time";

export interface CrmCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  segment: CustomerSegment;
  notes: string;
  createdAt: string;
  lastActivityAt: string;
}

export interface CrmAuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: CrmRoleId;
  module: CrmModule;
  action: string;
  target: string;
  details: string;
}

// ============================================================================
// Storage Keys & Events
// ============================================================================

export const PACKAGES_STORAGE_KEY = "radha_crm_packages_v1";
export const PACKAGES_STORE_EVENT = "radha-packages-updated";

export const CRM_BOOKINGS_KEY = "radha_crm_bookings_v1";
export const CRM_CUSTOMERS_KEY = "radha_crm_customers_v1";
export const CRM_STAFF_KEY = "radha_crm_staff_v1";
export const CRM_ACTIVE_USER_KEY = "radha_crm_active_user_v1";
export const CRM_AUDIT_KEY = "radha_crm_audit_v1";
export const CRM_STORE_EVENT = "radha-crm-updated";

export const CRM_PASSCODE = "radha2026";
export const CRM_AUTH_SESSION_KEY = "radha_admin_unlocked_v1";
export const CRM_AUTH_LOCAL_KEY = "radha_admin_local_session_v1";

const CRM_LOCAL_DB_NAME = "radha_travel_crm_db";
const CRM_LOCAL_DB_STORE = "auth_session";
const CRM_LOCAL_DB_RECORD_KEY = "active_admin_session";

export interface PersistedCrmSession {
  staffId: string;
  email: string;
  role: CrmRoleId;
  signedInAt: string;
}

function openCrmLocalDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(CRM_LOCAL_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CRM_LOCAL_DB_STORE)) {
          db.createObjectStore(CRM_LOCAL_DB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadCrmAuthLocalSync(): PersistedCrmSession | null {
  try {
    const raw = window.localStorage.getItem(CRM_AUTH_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedCrmSession>;
    if (!parsed.staffId || !parsed.email) return null;
    return parsed as PersistedCrmSession;
  } catch {
    return null;
  }
}

export async function loadCrmAuthLocalDb(): Promise<PersistedCrmSession | null> {
  const db = await openCrmLocalDb();
  if (db) {
    const fromIdb = await new Promise<PersistedCrmSession | null>((resolve) => {
      try {
        const tx = db.transaction(CRM_LOCAL_DB_STORE, "readonly");
        const store = tx.objectStore(CRM_LOCAL_DB_STORE);
        const req = store.get(CRM_LOCAL_DB_RECORD_KEY);
        req.onsuccess = () => {
          const val = req.result as Partial<PersistedCrmSession> | undefined;
          txCloseSafe(db);
          resolve(val?.staffId && val?.email ? (val as PersistedCrmSession) : null);
        };
        req.onerror = () => {
          txCloseSafe(db);
          resolve(null);
        };
      } catch {
        txCloseSafe(db);
        resolve(null);
      }
    });
    if (fromIdb) return fromIdb;
  }
  return loadCrmAuthLocalSync();
}

function txCloseSafe(db: IDBDatabase) {
  try {
    db.close();
  } catch {
    // Ignore close errors
  }
}

export async function saveCrmAuthLocalDb(
  session: PersistedCrmSession
): Promise<void> {
  try {
    window.localStorage.setItem(CRM_AUTH_LOCAL_KEY, JSON.stringify(session));
  } catch {
    // Ignore localStorage quota errors
  }
  const db = await openCrmLocalDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CRM_LOCAL_DB_STORE, "readwrite");
      tx.objectStore(CRM_LOCAL_DB_STORE).put(session, CRM_LOCAL_DB_RECORD_KEY);
      tx.oncomplete = () => {
        txCloseSafe(db);
        resolve();
      };
      tx.onerror = () => {
        txCloseSafe(db);
        resolve();
      };
    } catch {
      txCloseSafe(db);
      resolve();
    }
  });
}

export async function clearCrmAuthLocalDb(): Promise<void> {
  try {
    window.localStorage.removeItem(CRM_AUTH_LOCAL_KEY);
    window.sessionStorage.removeItem(CRM_AUTH_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  const db = await openCrmLocalDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CRM_LOCAL_DB_STORE, "readwrite");
      tx.objectStore(CRM_LOCAL_DB_STORE).delete(CRM_LOCAL_DB_RECORD_KEY);
      tx.oncomplete = () => {
        txCloseSafe(db);
        resolve();
      };
      tx.onerror = () => {
        txCloseSafe(db);
        resolve();
      };
    } catch {
      txCloseSafe(db);
      resolve();
    }
  });
}

// ============================================================================
// Initial Seed Records
// ============================================================================

const INITIAL_STAFF: CrmStaffMember[] = [
  {
    id: "staff-akshay",
    name: "Akshay Salunkhe",
    email: "akshay@radhatravel.in",
    phone: "+91 96233 29111",
    password: "radha2026",
    role: "super_admin",
    active: true,
    lastActive: "Online now",
  },
  {
    id: "staff-snehal",
    name: "Snehal Pawar",
    email: "desk@radhatravel.in",
    phone: "+91 88064 91111",
    password: "desk2026",
    role: "booking_manager",
    active: true,
    lastActive: "12 mins ago",
  },
  {
    id: "staff-vikram",
    name: "Vikram Shinde",
    email: "fleet@radhatravel.in",
    phone: "+91 90110 58046",
    password: "fleet2026",
    role: "fleet_coordinator",
    active: true,
    lastActive: "45 mins ago",
  },
  {
    id: "staff-priya",
    name: "Priya Kulkarni",
    email: "seo@radhatravel.in",
    phone: "+91 90110 58046",
    password: "seo2026",
    role: "review_moderator",
    active: true,
    lastActive: "2 hrs ago",
  },
  {
    id: "staff-audit",
    name: "Compliance Viewer",
    email: "audit@radhatravel.in",
    phone: "+91 90110 58046",
    password: "audit2026",
    role: "audit_viewer",
    active: true,
    lastActive: "Yesterday",
  },
];

const INITIAL_CUSTOMERS: CrmCustomer[] = [];

const INITIAL_BOOKINGS: CrmBooking[] = [];

const INITIAL_AUDIT_LOGS: CrmAuditLog[] = [];

// ============================================================================
// Safe Storage Helpers
// ============================================================================

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown, eventName = CRM_STORE_EVENT) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(eventName));
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Packages Live Website Control Store
// ============================================================================

export function loadManagedPackages(): TourPackage[] {
  const stored = safeRead<TourPackage[] | null>(PACKAGES_STORAGE_KEY, null);
  if (!Array.isArray(stored) || stored.length === 0) {
    return PACKAGES_DATA;
  }
  return stored;
}

export function saveManagedPackages(
  packages: TourPackage[],
  actor?: { name: string; role: CrmRoleId },
  auditSummary?: string
) {
  safeWrite(PACKAGES_STORAGE_KEY, packages, PACKAGES_STORE_EVENT);
  if (actor) {
    appendAuditLog({
      actorName: actor.name,
      actorRole: actor.role,
      module: "packages",
      action: "PACKAGES_UPDATED",
      target: `${packages.length} packages`,
      details: auditSummary || "Updated website package catalog from CRM.",
    });
  }
}

export function resetManagedPackages(actor?: {
  name: string;
  role: CrmRoleId;
}) {
  try {
    window.localStorage.removeItem(PACKAGES_STORAGE_KEY);
    window.dispatchEvent(new Event(PACKAGES_STORE_EVENT));
  } catch {
    // Ignore storage errors
  }
  if (actor) {
    appendAuditLog({
      actorName: actor.name,
      actorRole: actor.role,
      module: "packages",
      action: "PACKAGES_RESET",
      target: "Catalog Default",
      details: "Restored default 17 website tour packages.",
    });
  }
}

export function createQuickPackage(input: {
  locationName: string;
  title: string;
  category: PackageCategory;
  fromCity: string;
  toCity: string;
  duration: string;
  vehicle: string;
  priceLabel: string;
  advanceLabel: string;
  slogan: string;
}): TourPackage {
  const slug =
    input.locationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Date.now().toString().slice(-4);

  return {
    id: slug,
    slug,
    title: input.title,
    locationName: input.locationName,
    slogan: input.slogan || `${input.fromCity} to ${input.toCity} Tour`,
    seoTitle: `${input.title} | Radha Travel Pune`,
    seoDescription: `Book ${input.title} (${input.duration}) from ${input.fromCity} with ${input.vehicle}. Call Radha Travel Pune +91 90110 58046.`,
    category: input.category,
    fromCity: input.fromCity || "Pune",
    toCity: input.toCity || input.locationName,
    duration: input.duration || "2 Days / 1 Night",
    vehicle: input.vehicle || "17 Seater AC Urbania",
    priceLabel: input.priceLabel || "Custom Fare",
    advanceLabel: input.advanceLabel || "₹2,000 Seat Booking",
    pricingTiers: [
      { label: input.vehicle || "AC Urbania / Coach", price: input.priceLabel || "Custom Fare" },
    ],
    routeStops: [input.fromCity || "Pune", input.toCity || input.locationName],
    pickupPoints: ["Hadapsar", "Swargate", "Wakad"],
    image: "/images/hero/ujjain.webp",
    benefits: [
      "AC transport from Pune with verified highway driver",
      "Transparent toll, parking & billing summary",
    ],
    exclusions: ["Personal expenses & monument entry tickets"],
    guidelines: ["Carry valid government photo ID during the trip"],
    itinerary: [
      {
        day: "Day 1",
        title: `${input.fromCity || "Pune"} to ${input.toCity || input.locationName}`,
        points: [
          "Scheduled Pune departure and comfortable highway travel.",
          "Sightseeing, darshan, and guided return.",
        ],
      },
    ],
    contactNumbers: ["+91 90110 58046", "+91 96233 29111"],
    publishedOnGrid: true,
  };
}

// ============================================================================
// Bookings, Customers, Staff & Audit Operations
// ============================================================================

function normalizeBookingStatus(raw: string): BookingStatus {
  if (raw === "Confirmed" || raw === "Advance Paid" || raw === "Completed") {
    return "Confirmed";
  }
  if (raw === "Cancelled") return "Cancelled";
  return "Enquiry";
}

export function loadCrmBookings(): CrmBooking[] {
  const data = safeRead<CrmBooking[]>(CRM_BOOKINGS_KEY, INITIAL_BOOKINGS);
  const list = Array.isArray(data) && data.length > 0 ? data : INITIAL_BOOKINGS;
  return list.map((bk) => ({
    ...bk,
    status: normalizeBookingStatus(bk.status),
  }));
}

export function saveCrmBookings(bookings: CrmBooking[]) {
  safeWrite(CRM_BOOKINGS_KEY, bookings, CRM_STORE_EVENT);
}

export function loadCrmCustomers(): CrmCustomer[] {
  const data = safeRead<CrmCustomer[]>(CRM_CUSTOMERS_KEY, INITIAL_CUSTOMERS);
  return Array.isArray(data) && data.length > 0 ? data : INITIAL_CUSTOMERS;
}

export function saveCrmCustomers(customers: CrmCustomer[]) {
  safeWrite(CRM_CUSTOMERS_KEY, customers, CRM_STORE_EVENT);
}

export function loadCrmStaff(): CrmStaffMember[] {
  const data = safeRead<CrmStaffMember[]>(CRM_STAFF_KEY, INITIAL_STAFF);
  const list = Array.isArray(data) && data.length > 0 ? data : INITIAL_STAFF;
  return list.map((member) => {
    if (member.password) return member;
    const seed = INITIAL_STAFF.find((s) => s.id === member.id);
    return { ...member, password: seed?.password ?? CRM_PASSCODE };
  });
}

export function authenticateCrmStaff(
  loginId: string,
  password: string
): { ok: true; member: CrmStaffMember } | { ok: false; error: string } {
  const staff = loadCrmStaff();
  const cleanId = loginId.trim().toLowerCase();
  const cleanPw = password.trim();

  if (!cleanId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
    return {
      ok: false,
      error: "Please enter a valid Staff Login ID / Email.",
    };
  }

  if (!cleanPw || cleanPw.length < 4) {
    return {
      ok: false,
      error: "Password must be at least 4 characters.",
    };
  }

  const matched = staff.find(
    (s) => s.email.trim().toLowerCase() === cleanId
  );
  if (!matched) {
    return {
      ok: false,
      error: "No staff account found for that Login ID / Email.",
    };
  }
  if (!matched.active) {
    return {
      ok: false,
      error: "This staff account is suspended. Contact Super Admin.",
    };
  }
  if ((matched.password || CRM_PASSCODE) !== cleanPw) {
    return { ok: false, error: "Incorrect password for this staff account." };
  }
  return { ok: true, member: matched };
}

export function saveCrmStaff(staff: CrmStaffMember[]) {
  safeWrite(CRM_STAFF_KEY, staff, CRM_STORE_EVENT);
}

export function loadActiveStaffId(): string {
  try {
    return window.localStorage.getItem(CRM_ACTIVE_USER_KEY) || INITIAL_STAFF[0].id;
  } catch {
    return INITIAL_STAFF[0].id;
  }
}

export function saveActiveStaffId(id: string) {
  try {
    window.localStorage.setItem(CRM_ACTIVE_USER_KEY, id);
    window.dispatchEvent(new Event(CRM_STORE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function loadAuditLogs(): CrmAuditLog[] {
  const data = safeRead<CrmAuditLog[]>(CRM_AUDIT_KEY, INITIAL_AUDIT_LOGS);
  return Array.isArray(data) && data.length > 0 ? data : INITIAL_AUDIT_LOGS;
}

export function appendAuditLog(
  entry: Omit<CrmAuditLog, "id" | "timestamp">
): CrmAuditLog[] {
  const current = loadAuditLogs();
  const next: CrmAuditLog[] = [
    {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    },
    ...current,
  ].slice(0, 250);
  safeWrite(CRM_AUDIT_KEY, next, CRM_STORE_EVENT);
  return next;
}

function parseFirstInrAmount(text?: string): number {
  if (!text) return 0;
  const match =
    text.match(/(?:₹|Rs\.?\s*)([\d,]{3,7})/i) ??
    text.match(/([\d,]{3,7})\/-/);
  if (!match) return 0;
  const num = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(num) && num >= 500 ? num : 0;
}

export function estimatePackagePerPersonFare(
  pkg: Pick<TourPackage, "priceLabel" | "pricingTiers" | "vehicle">,
  selectedVehicle?: string
): number {
  const tiers = pkg.pricingTiers ?? [];
  const vehLower = (selectedVehicle || "").toLowerCase();

  if (vehLower && !vehLower.includes("pending") && tiers.length > 0) {
    const keywords = ["urbania", "sleeper", "mono", "tempo", "coach"];
    const matchedKeyword = keywords.find((kw) => vehLower.includes(kw));
    if (matchedKeyword) {
      const matchedTier = tiers.find((t) =>
        t.label.toLowerCase().includes(matchedKeyword)
      );
      const tierAmt = parseFirstInrAmount(matchedTier?.price);
      if (tierAmt > 0) return tierAmt;
    }
  }

  for (const tier of tiers) {
    const amt = parseFirstInrAmount(tier.price);
    if (amt > 0) return amt;
  }
  return parseFirstInrAmount(pkg.priceLabel);
}

/**
 * Captures direct public booking form enquiries into the CRM
 * Bookings, Customers & Audit pipeline without disrupting visitor flow.
 */
export function captureWebsiteEnquiry(input: {
  fromCity: string;
  toCity?: string;
  tripType: "oneway" | "return";
  journeyDate?: string;
  returnDate?: string;
  matchedTitle?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  vehicle?: string;
  passengers?: number;
  pickupPoint?: string;
  familyMembers?: string[];
  totalFare?: number;
  notes?: string;
}): string {
  const bookings = loadCrmBookings();
  const customers = loadCrmCustomers();
  const nextNumber = 100 + bookings.length + 1;
  const bookingCode = `RT-2026-${nextNumber}`;
  const nowIso = new Date().toISOString();

  const cleanFrom = input.fromCity.trim() || "Pune";
  const cleanTo = input.toCity?.trim() || "";
  const cleanName = input.customerName?.trim() || "Website Visitor Enquiry";
  const cleanPhone = input.customerPhone?.trim() || "Pending WhatsApp / Call";
  const cleanEmail = input.customerEmail?.trim() || "";
  const cleanVehicle = input.vehicle?.trim() || "Pending Vehicle Selection";
  const cleanPassengers =
    input.passengers && input.passengers > 0 ? input.passengers : 1;
  const cleanPickup = input.pickupPoint?.trim() || cleanFrom;
  const cleanJourneyDate = input.journeyDate?.trim() || "Flexible";
  const cleanReturnDate = input.returnDate?.trim() || undefined;
  const cleanFamily = (input.familyMembers ?? [])
    .map((m) => m.trim())
    .filter(Boolean);

  const noteParts: string[] = [];
  if (cleanFamily.length > 0) {
    noteParts.push(`Group/Family Members: ${cleanFamily.join(", ")}`);
  }
  if (input.notes?.trim()) {
    noteParts.push(input.notes.trim());
  }

  let customerId = "cust-web-guest";
  if (input.customerPhone?.trim() || input.customerName?.trim()) {
    const existingCustomer = customers.find(
      (c) =>
        (input.customerPhone?.trim() &&
          c.phone.replace(/\s+/g, "") ===
            cleanPhone.replace(/\s+/g, "")) ||
        (cleanEmail &&
          c.email.toLowerCase() === cleanEmail.toLowerCase())
    );
    if (existingCustomer) {
      customerId = existingCustomer.id;
      const updatedCustomers = customers.map((c) =>
        c.id === existingCustomer.id
          ? {
              ...c,
              name: cleanName || c.name,
              email: cleanEmail || c.email,
              notes:
                cleanFamily.length > 0
                  ? `${c.notes ? `${c.notes} | ` : ""}Family/Group: ${cleanFamily.join(", ")}`
                  : c.notes,
              lastActivityAt: nowIso,
            }
          : c
      );
      saveCrmCustomers(updatedCustomers);
    } else {
      customerId = `cust-${Date.now()}`;
      const newCustomer: CrmCustomer = {
        id: customerId,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail || "—",
        city: cleanFrom,
        segment: cleanFamily.length > 0 || cleanPassengers >= 6 ? "VIP Family" : "First-Time",
        notes:
          noteParts.length > 0
            ? noteParts.join(" · ")
            : `Direct booking (${bookingCode}).`,
        createdAt: nowIso,
        lastActivityAt: nowIso,
      };
      saveCrmCustomers([newCustomer, ...customers]);
    }
  }

  const routeLabel =
    input.matchedTitle ||
    (cleanTo ? `${cleanFrom} → ${cleanTo}` : `${cleanFrom} · Custom Trip`);

  let resolvedTotalFare = Math.max(0, Number(input.totalFare) || 0);
  if (resolvedTotalFare === 0 && input.matchedTitle) {
    const matchedPkg = loadManagedPackages().find(
      (p) => p.title.toLowerCase() === input.matchedTitle!.toLowerCase()
    );
    if (matchedPkg) {
      const perPerson = estimatePackagePerPersonFare(matchedPkg, cleanVehicle);
      if (perPerson > 0) resolvedTotalFare = perPerson * cleanPassengers;
    }
  }

  const newBooking: CrmBooking = {
    id: `bk-${Date.now()}`,
    bookingCode,
    customerId,
    customerName: cleanName,
    customerPhone: cleanPhone,
    customerEmail: cleanEmail || undefined,
    routeLabel,
    fromCity: cleanFrom,
    toCity: cleanTo || "Custom Destination",
    tripType: input.matchedTitle
      ? "Package"
      : cleanReturnDate || input.tripType === "return"
        ? "Return"
        : "Oneway",
    journeyDate: cleanJourneyDate,
    returnDate: cleanReturnDate,
    vehicle: cleanVehicle,
    passengers: cleanPassengers,
    driverName: "Unassigned",
    pickupPoint: cleanPickup,
    totalFare: resolvedTotalFare,
    advancePaid: 0,
    status: "Enquiry",
    source: "Website Form",
    notes:
      noteParts.length > 0
        ? noteParts.join(" · ")
        : "Direct website booking form.",
    updatedAt: nowIso,
  };

  saveCrmBookings([newBooking, ...bookings]);
  appendAuditLog({
    actorName: cleanName,
    actorRole: "booking_manager",
    module: "bookings",
    action: "DIRECT_BOOKING_CREATED",
    target: bookingCode,
    details: `Direct booking from ${cleanName} (${cleanPhone}): ${routeLabel} (${cleanJourneyDate}) · ${cleanPassengers} pax · ${cleanVehicle}.`,
  });
  return bookingCode;
}
