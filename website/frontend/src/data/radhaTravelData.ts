export interface RateTableRow {
  vehicle: string;
  col1: string;
  col2: string;
  col3: string;
  col4?: string;
}

export interface RateTableTab {
  id: string;
  label: string;
  headers: string[];
  rows: RateTableRow[];
}

export interface OfficialContact {
  id: "office" | "akshay" | "booking";
  label: string;
  display: string;
  raw: string;
  short: string;
}

export const OFFICIAL_CONTACTS: readonly OfficialContact[] = [
  {
    id: "office",
    label: "Office",
    display: "+91 90110 58046",
    raw: "919011058046",
    short: "9011058046",
  },
  {
    id: "akshay",
    label: "Akshay Salunkhe",
    display: "+91 96233 29111",
    raw: "919623329111",
    short: "9623329111",
  },
  {
    id: "booking",
    label: "Booking Desk",
    display: "+91 88064 91111",
    raw: "918806491111",
    short: "8806491111",
  },
] as const;

export const RADHA_BRAND = {
  name: "Radha Travel",
  tagline: "Travel Smart, Rent With Heart",
  subtitle: "Travel With Akshay",
  leader: "Akshay Salunkhe",
  phoneDisplay: "+91 90110 58046",
  phoneRaw: "919011058046",
  contacts: OFFICIAL_CONTACTS,
  email: "info@radhatravel.in",
  website: "https://radha-travel.pages.dev/",
  address: "Radha Travels, Hadapsar, Pune, Maharashtra, India",
  logoUrl: "/images/radha-travel-logo.webp?v=4",
  footerLogoUrl: "/images/radha-travel-logo-footer.webp?v=2",
  whatsappBaseUrl: "https://api.whatsapp.com/send/?phone=919011058046",
  socials: {
    instagram: "https://www.instagram.com/travel_with_akshay_09",
    youtube: "https://youtube.com/@travel_with_akshay_09",
    facebook:
      "https://www.facebook.com/people/Akshay-Salunkhe/61553827328498/?mibextid=wwXIfr&rdid=CUV5fVJDgt9r9Oai&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F18YYTDR3fD%2F%3Fmibextid%3DwwXIfr",
  },
} as const;

export const ABOUT_DATA = {
  eyebrow: "About Radha Travel",
  headlineLine1: "Travel Smart, Rent With Heart",
  headlineLine2: "With Radha Travel",
  paragraphs: [
    "Welcome to Radha Travel, emerging as Pune's premier Bus Rental Service provider in the vibrant Pune region. With our headquarters strategically located in Hadapsar, Pune and operations extending all over Maharashtra, we are committed to redefining the travel experience for our valued customers.",
    "Under the visionary leadership of Akshay Salunkhe, an expert in travel and tourism, our team is dedicated to delivering top-notch travel solutions with transparent pricing, clean vehicles, and customer safety.",
    "Whether it is a local trip, corporate travel, pilgrimage yatra, or outstation group journey, we provide buses and Tempo Travellers up to 49-seater capacity with competitive pricing, on-time service, correct billing, and clear communication.",
  ],
  vision:
    "Our vision is to be the trusted leader in transportation solutions, providing safe, reliable, and comfortable travel experiences.",
  mission:
    "Our mission is to provide personalized, efficient, and cost-effective transportation solutions to our customers, while ensuring safety, comfort, and reliability.",
  stats: [
    { value: "21,000+", label: "Trips Completed" },
    { value: "30+", label: "Vehicles in Fleet" },
    { value: "25+", label: "Cities Covered" },
  ],
  pillars: [
    {
      id: "passionate-service",
      title: "Passionate Service",
      description: "Healthy relationships with our valued customers.",
    },
    {
      id: "clean-vehicles",
      title: "Clean Vehicles",
      description: "Customer health and safety is our top priority.",
    },
    {
      id: "best-rates",
      title: "Best Rates",
      description: "Market-best rates and affordable pricing with transparency.",
    },
    {
      id: "secure-booking",
      title: "Secure Booking",
      description: "Genuine, reliable booking with accurate billing.",
    },
    {
      id: "years-trust",
      title: "15+ Years of Trust",
      description: "Customer safety and hospitality across Maharashtra.",
    },
  ],
} as const;

export const FEATURED_FLEET = [
  {
    id: "urbania-13",
    name: "13 Seater AC Urbania",
    priceLabel: "From ₹10,600/-",
    image: "/images/fleet/urbania-white.webp",
    specs: ["13 Seats", "Air Conditioned", "Min 300 km/day", "No Pets"],
    summary:
      "Premium Force Urbania luxury van ideal for family yatras, corporate executive travel, and weekend hill-station trips.",
  },
  {
    id: "urbania-17",
    name: "17 Seater AC Urbania",
    priceLabel: "From ₹10,800/-",
    image: "/images/fleet/urbania-grey.webp",
    specs: ["17 Seats", "Air Conditioned", "₹36/km Extra", "Driver DA ₹400"],
    summary:
      "Spacious high-roof Urbania cabin with reclining seats, AC vents, and smooth suspension for highway comfort.",
  },
  {
    id: "sleeper-bus",
    name: "AC Sleeper & Luxury Coaches",
    priceLabel: "Custom Group Rates",
    image: "/images/fleet/radha-sleeper-bus.webp",
    specs: ["AC Sleeper", "Up to 49 Seats", "All-India Permits", "Overnight Comfort"],
    summary:
      "Long-distance AC Sleeper and luxury coaches built for Ujjain, Girnar, Ayodhya, Kerala, and multi-day pilgrimages.",
  },
  {
    id: "force-traveller",
    name: "13 & 17 Seater Force Traveller",
    priceLabel: "From ₹7,000/-",
    image: "/images/fleet/force-traveller.webp",
    specs: ["13 & 17 Seats", "AC & Non-AC", "₹24–28/km Extra", "Family & Corporate"],
    summary:
      "Reliable Force Tempo Traveller fleet ideal for family pilgrimages, Pune local 8Hr/80KM drops, and economical outstation group trips.",
  },
  {
    id: "mono-bus",
    name: "AC Mono Bus Coaches",
    priceLabel: "From ₹12,500/-",
    image: "/images/fleet/mono-bus.webp",
    specs: ["20–32 Seats", "AC Pushback", "Local & Outstation", "Ample Luggage"],
    summary:
      "Modern AC Mono Bus fleet for Pune–Mumbai drops, Ashtavinayak yatras, family functions, and corporate group tours.",
  },
] as const;

export const RATE_TABS: RateTableTab[] = [
  {
    id: "ac-outstation",
    label: "AC Outstation",
    headers: [
      "Bus / Coach",
      "Mumbai (Up to 350 KM)",
      "Mahabaleshwar (Up to 300 KM)",
      "Extra KM",
      "Special Permit",
    ],
    rows: [
      { vehicle: "13 Seater", col1: "₹10,500/-", col2: "₹10,500/-", col3: "₹24", col4: "₹500" },
      { vehicle: "13 Seater Urbania", col1: "₹15,000/-", col2: "₹10,800/-", col3: "₹35", col4: "₹500" },
      { vehicle: "17 Seater", col1: "₹11,500/-", col2: "₹11,500/-", col3: "₹28", col4: "₹500" },
      { vehicle: "17 Seater Urbania", col1: "₹15,000/-", col2: "₹10,800/-", col3: "₹36", col4: "₹500" },
      { vehicle: "20 Seater", col1: "₹12,500/-", col2: "₹12,500/-", col3: "₹30", col4: "₹700" },
      { vehicle: "27 Seater", col1: "₹17,000/-", col2: "₹16,000/-", col3: "₹45", col4: "₹700" },
      { vehicle: "35 Seater", col1: "₹21,500/-", col2: "₹19,500/-", col3: "₹55", col4: "₹700" },
      { vehicle: "41 Seater", col1: "₹24,000/-", col2: "₹22,000/-", col3: "₹60", col4: "₹800" },
      { vehicle: "45 Seater", col1: "₹26,000/-", col2: "₹24,000/-", col3: "₹65", col4: "₹800" },
    ],
  },
  {
    id: "non-ac-outstation",
    label: "Non-AC Outstation",
    headers: [
      "Bus / Coach",
      "Mumbai (Up to 350 KM)",
      "Mahabaleshwar (Up to 300 KM)",
      "Extra KM",
      "Special Permit",
    ],
    rows: [
      { vehicle: "17 Seater", col1: "₹9,000/-", col2: "₹8,500/-", col3: "₹22", col4: "₹500" },
      { vehicle: "20 Seater", col1: "₹10,500/-", col2: "₹9,500/-", col3: "₹25", col4: "₹500" },
      { vehicle: "32 Seater", col1: "₹13,500/-", col2: "₹12,500/-", col3: "₹33", col4: "₹700" },
      { vehicle: "35 Seater", col1: "₹14,500/-", col2: "₹13,500/-", col3: "₹36", col4: "₹700" },
      { vehicle: "40 Seater", col1: "₹15,500/-", col2: "₹14,500/-", col3: "₹41", col4: "₹700" },
      { vehicle: "45 Seater (2×2)", col1: "₹19,000/-", col2: "₹18,000/-", col3: "₹50", col4: "₹800" },
      { vehicle: "49 Seater (3×2)", col1: "₹20,000/-", col2: "₹17,000/-", col3: "₹49", col4: "₹800" },
    ],
  },
  {
    id: "local-ac",
    label: "Local 8Hr / 80KM (AC)",
    headers: ["Bus / Coach", "Base Rate", "Extra KM", "Extra Hour"],
    rows: [
      { vehicle: "13 Seater", col1: "₹6,000/-", col2: "₹24", col3: "₹300" },
      { vehicle: "13 Seater Urbania", col1: "₹8,000/-", col2: "₹37", col3: "₹500" },
      { vehicle: "17 Seater", col1: "₹7,000/-", col2: "₹28", col3: "₹300" },
      { vehicle: "17 Seater Urbania", col1: "₹8,500/-", col2: "₹37", col3: "₹500" },
      { vehicle: "20 Seater", col1: "₹7,500/-", col2: "₹30", col3: "₹300" },
      { vehicle: "27 Seater", col1: "₹9,500/-", col2: "₹45", col3: "₹500" },
      { vehicle: "35 Seater", col1: "₹12,000/-", col2: "₹55", col3: "₹700" },
      { vehicle: "41 Seater", col1: "₹14,000/-", col2: "₹60", col3: "₹700" },
      { vehicle: "45 Seater", col1: "₹15,000/-", col2: "₹65", col3: "₹800" },
    ],
  },
  {
    id: "local-non-ac",
    label: "Local 8Hr / 80KM (Non-AC)",
    headers: ["Bus / Coach", "Base Rate", "Extra KM", "Extra Hour"],
    rows: [
      { vehicle: "17 Seater", col1: "₹5,500/-", col2: "₹22", col3: "₹300" },
      { vehicle: "20 Seater", col1: "₹6,000/-", col2: "₹25", col3: "₹300" },
      { vehicle: "32 Seater", col1: "₹7,500/-", col2: "₹33", col3: "₹500" },
      { vehicle: "35 Seater", col1: "₹8,000/-", col2: "₹36", col3: "₹500" },
      { vehicle: "40 Seater", col1: "₹8,500/-", col2: "₹41", col3: "₹500" },
      { vehicle: "45 Seater (2×2)", col1: "₹10,000/-", col2: "₹50", col3: "₹800" },
      { vehicle: "49 Seater (3×2)", col1: "₹10,000/-", col2: "₹49", col3: "₹800" },
    ],
  },
];

export const FAQS = [
  {
    question: "What's included in a bus rental?",
    answer:
      "Every rental includes an experienced driver for safe and reliable travel, amenities (such as air conditioning, reclining seats, and power outlets depending on vehicle class), and basic travel essentials like a first aid kit, tissue paper, and mineral water.",
  },
  {
    question: "Can I see the bus before my trip?",
    answer:
      "Yes, you can inspect the bus before your trip so you have complete clarity on the vehicle condition and seating layout.",
  },
  {
    question: "Can I bring additional luggage?",
    answer:
      "Yes, additional luggage is welcome—simply inform us while booking so we can recommend and arrange the right vehicle capacity for your group.",
  },
] as const;

export function buildWhatsAppUrl(message: string): string {
  return `${RADHA_BRAND.whatsappBaseUrl}&text=${encodeURIComponent(message)}`;
}
