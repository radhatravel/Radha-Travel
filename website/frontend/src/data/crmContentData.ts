import { CRM_STORE_EVENT } from "./crmStore";

// ============================================================================
// CRM Website Content Types: Blogs, Offers, Vehicles, Gallery
// ============================================================================

export type BlogCategory = "Yatra Guide" | "Fleet Tips" | "Travel News";

export interface CrmBlogPost {
  id: string;
  title: string;
  category: BlogCategory;
  destination: string;
  readTime: string;
  summary: string;
  published: boolean;
  updatedAt: string;
}

export interface CrmOfferItem {
  id: string;
  title: string;
  code: string;
  discountLabel: string;
  applicableTo: string;
  validUntil: string;
  description: string;
  active: boolean;
}

export type FleetCategory =
  | "Urbania"
  | "Sleeper"
  | "Tempo Traveller"
  | "Mono Bus"
  | "Luxury Coach";

export interface CrmVehicleItem {
  id: string;
  name: string;
  category: FleetCategory;
  seats: string;
  rateSummary: string;
  extraKmRate: string;
  driverDa: string;
  image: string;
  available: boolean;
}

export type GalleryCategory =
  | "Pilgrimage"
  | "Coastal & Beach"
  | "Hill & Nature"
  | "Heritage";

export interface CrmGalleryItem {
  id: string;
  publicId?: string;
  title: string;
  category: GalleryCategory;
  location: string;
  image: string;
  featured: boolean;
  storage?: "cloudinary" | "local";
}

export const CRM_BLOGS_KEY = "radha_crm_blogs_v1";
export const CRM_OFFERS_KEY = "radha_crm_offers_v1";
export const CRM_VEHICLES_KEY = "radha_crm_vehicles_v1";
export const CRM_GALLERY_KEY = "radha_crm_gallery_v3";

// ============================================================================
// Seeded Initial Data
// ============================================================================

const INITIAL_BLOGS: CrmBlogPost[] = [
  {
    id: "blog-1",
    title: "Pune to Ujjain & Omkareshwar 5-Day Group Yatra Checklist",
    category: "Yatra Guide",
    destination: "Ujjain & Omkareshwar",
    readTime: "4 min read",
    summary:
      "Darshan timing tips, highway halt stops, and ideal 17 Seater AC Force Urbania packing guide for Pune families.",
    published: true,
    updatedAt: "2026-12-20",
  },
  {
    id: "blog-2",
    title: "13 vs 17 Seater AC Force Urbania: Which Should You Book?",
    category: "Fleet Tips",
    destination: "Maharashtra & Outstation",
    readTime: "3 min read",
    summary:
      "Compare luggage capacity, pushback legroom, and per-km extra rates between 13 and 17-seater Urbania vans.",
    published: true,
    updatedAt: "2026-12-22",
  },
  {
    id: "blog-3",
    title: "Ashtavinayak Darshan Weekend Route from Hadapsar, Pune",
    category: "Travel News",
    destination: "Ashtavinayak Circuit",
    readTime: "5 min read",
    summary:
      "Complete temple sequence, morning departure timings, and AC Mono Bus tariff highlights for group yatras.",
    published: false,
    updatedAt: "2026-12-24",
  },
];

const INITIAL_OFFERS: CrmOfferItem[] = [
  {
    id: "offer-1",
    title: "Early Bird Group Yatra Discount",
    code: "YATRA1000",
    discountLabel: "₹1,000 OFF",
    applicableTo: "Ujjain, Ayodhya & Tirupati Tours",
    validUntil: "2027-02-28",
    description:
      "Flat ₹1,000 discount on advance group bookings of 4+ seats made 15 days prior.",
    active: true,
  },
  {
    id: "offer-2",
    title: "Weekend Mahabaleshwar & Konkan Special",
    code: "URBANIA10",
    discountLabel: "10% OFF",
    applicableTo: "13 & 17 Seater AC Urbania",
    validUntil: "2027-01-31",
    description:
      "10% savings on Fri–Sun outstation rentals departing from Hadapsar, Pune.",
    active: true,
  },
  {
    id: "offer-3",
    title: "Corporate & Wedding Fleet Bulk Tariff",
    code: "RADHAFLEET",
    discountLabel: "Zero Permit Fee",
    applicableTo: "AC Mono Bus & Luxury Coaches",
    validUntil: "2027-03-31",
    description:
      "Special GST-billed multi-bus combo tariff for corporate retreats & weddings.",
    active: false,
  },
];

const INITIAL_VEHICLES: CrmVehicleItem[] = [
  {
    id: "veh-1",
    name: "13 Seater AC Urbania",
    category: "Urbania",
    seats: "13 + 1 Driver",
    rateSummary: "From ₹10,500/-",
    extraKmRate: "₹35 / km",
    driverDa: "₹400 / day",
    image: "/images/fleet/urbania-white.webp",
    available: true,
  },
  {
    id: "veh-2",
    name: "17 Seater AC Urbania",
    category: "Urbania",
    seats: "17 + 1 Driver",
    rateSummary: "From ₹10,800/-",
    extraKmRate: "₹36 / km",
    driverDa: "₹400 / day",
    image: "/images/fleet/urbania-grey.webp",
    available: true,
  },
  {
    id: "veh-3",
    name: "AC Sleeper & Luxury Coaches",
    category: "Sleeper",
    seats: "34–49 Seats",
    rateSummary: "Custom Group Rates",
    extraKmRate: "Route Based",
    driverDa: "Included in Quote",
    image: "/images/fleet/radha-sleeper-bus.webp",
    available: true,
  },
  {
    id: "veh-traveller",
    name: "13 & 17 Seater Force Traveller",
    category: "Tempo Traveller",
    seats: "13–17 + 1 Driver",
    rateSummary: "From ₹7,000/-",
    extraKmRate: "₹24–28 / km",
    driverDa: "₹400 / day",
    image: "/images/fleet/force-traveller.webp",
    available: true,
  },
  {
    id: "veh-4",
    name: "AC Mono Bus Coaches",
    category: "Mono Bus",
    seats: "20–32 Seats",
    rateSummary: "From ₹12,500/-",
    extraKmRate: "₹45 / km",
    driverDa: "₹500 / day",
    image: "/images/fleet/mono-bus.webp",
    available: true,
  },
];

const INITIAL_GALLERY: CrmGalleryItem[] = [];

function safeReadList<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteList<T>(key: string, data: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event(CRM_STORE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export const loadCrmBlogs = () => safeReadList(CRM_BLOGS_KEY, INITIAL_BLOGS);
export const saveCrmBlogs = (items: CrmBlogPost[]) =>
  safeWriteList(CRM_BLOGS_KEY, items);

export const loadCrmOffers = () => safeReadList(CRM_OFFERS_KEY, INITIAL_OFFERS);
export const saveCrmOffers = (items: CrmOfferItem[]) =>
  safeWriteList(CRM_OFFERS_KEY, items);

export const loadCrmVehicles = () =>
  safeReadList(CRM_VEHICLES_KEY, INITIAL_VEHICLES);
export const saveCrmVehicles = (items: CrmVehicleItem[]) =>
  safeWriteList(CRM_VEHICLES_KEY, items);

export const loadCrmGallery = (): CrmGalleryItem[] => {
  try {
    const raw = window.localStorage.getItem(CRM_GALLERY_KEY);
    if (!raw) return INITIAL_GALLERY;
    const parsed = JSON.parse(raw) as CrmGalleryItem[];
    return Array.isArray(parsed) ? parsed : INITIAL_GALLERY;
  } catch {
    return INITIAL_GALLERY;
  }
};
export const saveCrmGallery = (items: CrmGalleryItem[]) =>
  safeWriteList(CRM_GALLERY_KEY, items);
