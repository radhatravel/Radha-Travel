export type PackageCategory =
  | "Pilgrim"
  | "Konkan"
  | "Leisure"
  | "Monsoon Trip";

export interface PricingTier {
  label: string;
  price: string;
  note?: string;
}

export interface ItineraryDay {
  day: string;
  title: string;
  points: string[];
}

export interface PickupScheduleGroup {
  vehicleLabel: string;
  points: string[];
}

export interface TourPackage {
  id: string;
  slug: string;
  title: string;
  locationName: string;
  slogan: string;
  seoTitle: string;
  seoDescription: string;
  category: PackageCategory;
  fromCity: string;
  toCity: string;
  duration: string;
  vehicle: string;
  priceLabel: string;
  advanceLabel?: string;
  pricingTiers: PricingTier[];
  routeStops: string[];
  pickupPoints?: string[];
  pickupSchedules?: PickupScheduleGroup[];
  image: string;
  benefits: string[];
  exclusions: string[];
  guidelines: string[];
  itinerary: ItineraryDay[];
  contactNumbers: string[];
  publishedOnGrid: boolean;
}

export const PACKAGES_DATA: TourPackage[] = [
  {
    id: "ganpatipule-special-trip",
    slug: "ganpatipule-special-trip",
    title: "Pune to Ganpatipule AC Urbania Weekend Tour",
    locationName: "Ganpatipule",
    slogan: "Sacred Konkan Darshan, Golden Sunsets, and Coastal Serenity in One Weekend.",
    seoTitle: "Pune to Ganpatipule Tour Package | AC Luxury Urbania | Radha Travels",
    seoDescription:
      "Book a 2-Day Pune to Ganpatipule AC Luxury Urbania tour at Rs. 4,111 per person. Includes Ganpatipule Temple, Aare Ware Beach, Thiba Palace, Ratnadurg Fort, stay, and breakfast.",
    category: "Konkan",
    fromCity: "Pune",
    toCity: "Ganpatipule",
    duration: "2 Days | 1 Night",
    vehicle: "AC Luxury Urbania",
    priceLabel: "₹4,111/- per person",
    pricingTiers: [
      { label: "Per Person Package", price: "₹4,111/-", note: "Sharing hotel stay & breakfast included" },
    ],
    routeStops: [
      "Pune",
      "Ganpatipule Temple",
      "Ganpatipule Beach",
      "Aare Ware Beach",
      "Thiba Palace",
      "Ratnadurg Fort",
      "Pune",
    ],
    image: "/images/packages/ganpatipule.webp",
    benefits: [
      "AC Luxury Force Urbania round-trip travel from Pune",
      "Morning breakfast and tea included",
      "Dedicated freshen-up facility and sharing hotel stay",
      "Planned Konkan sightseeing with scenic photo stops",
      "Experienced highway driver and Radha Travels coordination",
    ],
    exclusions: [
      "Lunch, dinner, and personal snacks",
      "Monument entry tickets and local parking fees if applicable",
      "Personal expenses and optional beach activities",
    ],
    guidelines: [
      "Limited seats confirmed on a first-come, first-serve basis.",
      "Hotel accommodation is provided on a neat sharing basis.",
      "Faith, Service, and Safety are Radha Travels' core commitments on every trip.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune to Ganpatipule Coastal Arrival",
        points: [
          "Depart Pune in an AC Luxury Urbania toward the Konkan coast.",
          "Visit Shree Ganpatipule Temple for peaceful coastal darshan.",
          "Enjoy sunset views along Ganpatipule Beach followed by hotel check-in and overnight stay.",
        ],
      },
      {
        day: "Day 2",
        title: "Aare Ware, Ratnagiri Sightseeing and Return",
        points: [
          "Morning breakfast and freshen-up before coastal exploration.",
          "Visit scenic Aare Ware Beach, historic Thiba Palace, and Ratnadurg Fort.",
          "Capture coastal views along the Konkan ridge before beginning the return journey to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "pune-to-goa-special",
    slug: "pune-to-goa-special",
    title: "Pune to Goa AC Urbania Special Tour Package",
    locationName: "Goa",
    slogan: "Sunlit Shores, Portuguese Heritage Forts, and Effortless Weekend Freedom from Pune.",
    seoTitle: "Pune to Goa AC Urbania Tour Package (3D/2N) | Radha Travels",
    seoDescription:
      "Book Pune to Goa 3 Days 2 Nights AC Luxury Urbania tour at Rs. 6,111 per person or private Urbania group hire. Covers Baga, Calangute, Aguada Fort, Miramar, Dona Paula, and Parra Road.",
    category: "Konkan",
    fromCity: "Pune",
    toCity: "Goa",
    duration: "3 Days | 2 Nights",
    vehicle: "AC Luxury Urbania",
    priceLabel: "₹6,111/- per person",
    pricingTiers: [
      { label: "Per Person Group Seat (3D / 2N)", price: "₹6,111/-", note: "2 nights stay + 2 days breakfast" },
      { label: "Full Private Urbania Charter (4D / 3N)", price: "₹52,550/-", note: "Includes toll, permit, tax & 1,200 KM average (office-to-office)" },
    ],
    routeStops: [
      "Pune",
      "Baga Beach",
      "Aguada Fort",
      "Calangute Beach",
      "Dolphin Point",
      "Miramar Beach",
      "Dona Paula View Point",
      "Parra Coconut Tree Road",
      "Pune",
    ],
    pickupPoints: [
      "9:00 PM — Hadapsar Vaibhav Theatre",
      "9:20 PM — Pune RTO",
      "9:45 PM — Katraj Chowk",
    ],
    image: "/images/packages/goa.webp",
    benefits: [
      "Round-trip AC Luxury Urbania travel from Pune pickup points",
      "2 nights hotel stay in Goa",
      "2 days morning breakfast included",
      "North Goa beach and heritage fort sightseeing",
      "Private 4D/3N charter option available with toll, permit, and state tax covered",
    ],
    exclusions: [
      "Lunch and dinner on route and in Goa",
      "Water sports, boat rides, and Dolphin Point boating fees",
      "Cruise Party entry charges (optional extra)",
      "For private charter: parking as per receipt, driver food, extra KM, and extra hours at Rs. 1,500/hr",
    ],
    guidelines: [
      "Hotel check-in around 11:00 AM as per standard schedule.",
      "For private 4D/3N Urbania charter, vehicle must return to Pune office by 12:00 AM with office-to-office KM calculation.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune Departure to North Goa Beaches and Aguada Fort",
        points: [
          "Overnight departure from Hadapsar, Pune RTO, and Katraj Chowk.",
          "Morning arrival at Baga Beach for breakfast and freshen-up, followed by hotel check-in around 11:00 AM.",
          "Afternoon visit to Aguada Fort, sunset time at Calangute Beach, and local Goa market shopping.",
        ],
      },
      {
        day: "Day 2",
        title: "North Goa Churches, Miramar, Dona Paula and Cruise",
        points: [
          "Included morning breakfast at the hotel.",
          "Sightseeing across Dolphin Point, Miramar Beach, heritage church visit, and Dona Paula View Point.",
          "Optional evening Cruise Party followed by overnight hotel stay.",
        ],
      },
      {
        day: "Day 3",
        title: "Parra Coconut Tree Road and Return to Pune",
        points: [
          "Morning breakfast and check-out.",
          "Photo stop at iconic Parra Coconut Tree Road before departing back to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "gokarna-murudeshwar-honnavar",
    slug: "gokarna-murudeshwar-honnavar",
    title: "Murudeshwar, Honnavar & Gokarna Coastal Tour",
    locationName: "Gokarna",
    slogan: "Sacred Shiva Temples, Sharavati Backwaters, and Arabian Sea Sunsets.",
    seoTitle: "Pune to Gokarna, Murudeshwar & Honnavar Tour Package | Radha Travels",
    seoDescription:
      "3-Day AC tour from Pune to Murudeshwar Temple, Honnavar Sharavati backwater boating, and Gokarna Mahabaleshwar Temple at Rs. 8,111 per person.",
    category: "Konkan",
    fromCity: "Pune",
    toCity: "Gokarna",
    duration: "3 Days | 2 Nights",
    vehicle: "AC Luxury Vehicle",
    priceLabel: "₹8,111/- per person",
    advanceLabel: "₹3,000/- Advance",
    pricingTiers: [
      { label: "Per Person Package", price: "₹8,111/-", note: "Rs. 3,000/- advance booking" },
    ],
    routeStops: [
      "Pune",
      "Murudeshwar Temple",
      "Honnavar Sharavati Backwaters",
      "Gokarna Mahabaleshwar Temple",
      "Gokarna Beach",
      "Pune",
    ],
    pickupPoints: [
      "9:30 PM — Magarpatta Main Gate",
      "9:45 PM — Pune RTO",
      "10:00 PM — Katraj Chowk",
    ],
    image: "/images/hero/gokarna.webp",
    benefits: [
      "AC vehicle round-trip travel from Pune",
      "2 nights hotel accommodation included",
      "Morning breakfast included on tour days",
      "Honnavar Sharavati backwater boating included",
      "Murudeshwar Temple entry ticket included",
    ],
    exclusions: [
      "Lunch and dinner",
      "Personal shopping and additional local transport",
    ],
    guidelines: [
      "Overnight departure begins one night prior from Pune pickup points.",
      "Early morning Pune return expected between 4:00 AM and 5:00 AM.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Murudeshwar Temple Darshan and Sunset Beach",
        points: [
          "Morning arrival and freshen-up before visiting Murudeshwar Temple and the grand Shiva statue.",
          "Explore local coastal points and relax by the beach at sunset before overnight stay.",
        ],
      },
      {
        day: "Day 2",
        title: "Honnavar Backwater Boating to Gokarna",
        points: [
          "Depart for Honnavar and enjoy included Sharavati Backwaters boating.",
          "Arrive in Gokarna for evening beach walk, sunset relaxation, and overnight stay.",
        ],
      },
      {
        day: "Day 3",
        title: "Gokarna Mahabaleshwar Darshan and Return to Pune",
        points: [
          "Morning darshan at Shree Mahabaleshwar Temple, Gokarna, followed by coastal leisure time.",
          "Begin return journey to Pune arriving early morning.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "dandeli-gokarna-murudeshwar",
    slug: "dandeli-gokarna-murudeshwar",
    title: "Dandeli Adventure, Gokarna & Murudeshwar Tour",
    locationName: "Dandeli",
    slogan: "Kali River Adventure, Forest Resorts, and Sacred Coastal Shores in One Loop.",
    seoTitle: "Pune & Mumbai to Dandeli, Gokarna & Murudeshwar Tour | Radha Travels",
    seoDescription:
      "3 Days 3 Nights Dandeli, Gokarna, Honnavar & Murudeshwar tour from Pune (Rs. 9,999) and Mumbai (Rs. 11,499) with full AC travel, meals, water sports, and resort stay.",
    category: "Monsoon Trip",
    fromCity: "Pune",
    toCity: "Dandeli",
    duration: "3 Days | 3 Nights",
    vehicle: "Full AC Urbania / Premium Bus",
    priceLabel: "₹9,999/- Pune | ₹11,499/- Mumbai",
    pricingTiers: [
      { label: "Departure from Pune", price: "₹9,999/-", note: "All meals, Dandeli & Murudeshwar stay included" },
      { label: "Departure from Mumbai", price: "₹11,499/-", note: "All meals, Dandeli & Murudeshwar stay included" },
    ],
    routeStops: [
      "Pune / Mumbai",
      "Dandeli Forest & Kali River",
      "Gokarna Mahabaleshwar Temple",
      "Honnavar Mangrove Forest",
      "Murudeshwar",
      "Pune",
    ],
    image: "/images/packages/dandeli.webp",
    benefits: [
      "Full AC Urbania or Premium Bus travel from Pune or Mumbai",
      "Accommodation in both Dandeli and Murudeshwar",
      "All-inclusive meals: breakfast, lunch, and dinner as scheduled",
      "Dandeli adventure: boating, kayaking, zorbing, infinity pool, rain dance, indoor games",
      "Honnavar boating, mangrove forest walk, and entry tickets included",
    ],
    exclusions: [
      "Personal expenses and optional extra water activities outside package",
    ],
    guidelines: [
      "Departs Thursday night for overnight arrival into Dandeli.",
      "Limited seats available per departure batch.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Dandeli Arrival, Water Sports and Resort Activities",
        points: [
          "Arrive in Dandeli, freshen up, and enjoy breakfast.",
          "Experience water sports including boating, kayaking, and zorbing along with infinity pool, rain dance, DJ music, archery, and indoor games.",
          "Lunch, dinner, and overnight stay at Dandeli.",
        ],
      },
      {
        day: "Day 2",
        title: "Gokarna Mahabaleshwar Temple and En-Route Honnavar",
        points: [
          "Travel to Gokarna for darshan at Mahabaleshwar Temple, Gokarna Beach, and Gokarna Bazaar.",
          "Proceed toward Murudeshwar with meals and overnight stay at Murudeshwar.",
        ],
      },
      {
        day: "Day 3",
        title: "Murudeshwar Temple, Honnavar Mangrove Boating and Return",
        points: [
          "Morning visit to Murudeshwar Temple, Honnavar boating, and Mangrove Forest exploration.",
          "Breakfast and lunch included before returning to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "matheran-1-day-trip",
    slug: "matheran-1-day-trip",
    title: "Pune to Matheran One-Day Hilltop Escape",
    locationName: "Matheran",
    slogan: "One Day in the Sahyadri Mist, A Lifetime of Quiet Mountain Memories.",
    seoTitle: "Pune to Matheran 1 Day AC Tour Package (Rs. 1,499) | Radha Travels",
    seoDescription:
      "One-day Pune to Matheran AC tour at Rs. 1,499 per person. Visit Sunset Point, Panorama Point, Echo Point, Louisa Point, and Charlotte Lake with morning tea and relax seats.",
    category: "Monsoon Trip",
    fromCity: "Pune",
    toCity: "Matheran",
    duration: "1 Day (5:30 AM – 8:30 PM)",
    vehicle: "AC Comfortable Travel",
    priceLabel: "₹1,499/- per person",
    pricingTiers: [
      { label: "Per Person 1-Day Trip", price: "₹1,499/-", note: "AC travel, morning tea, water & first-aid" },
    ],
    routeStops: [
      "Pune",
      "Lonavala",
      "Khandala",
      "Khopoli",
      "Neral",
      "Dasturi Naka",
      "Matheran",
      "Pune",
    ],
    image: "/images/packages/matheran.webp",
    benefits: [
      "AC comfortable travel with relaxing pushback seats and music system",
      "Complimentary morning tea and drinking water bottles",
      "Onboard first-aid kit and experienced Sahyadri route driver",
      "Full-day coverage of Sunset, Panorama, Echo, Louisa Points & Charlotte Lake",
    ],
    exclusions: [
      "Matheran entry fee, toy train / horse / hand-rickshaw rides if chosen",
      "Lunch and personal market snacks",
    ],
    guidelines: [
      "Punctual departure from Pune at 5:30 AM sharp.",
      "Expected return arrival in Pune around 8:30 PM.",
    ],
    itinerary: [
      {
        day: "1-Day Schedule",
        title: "Pune to Matheran Viewpoints and Evening Return",
        points: [
          "5:30 AM departure from Pune via Lonavala, Khandala, Khopoli, and Neral to Dasturi Naka.",
          "Explore Sunset Point, Panorama Point, Echo Point, Louisa Point, Charlotte Lake, and Matheran local bazaar.",
          "Depart in the afternoon for a 8:30 PM return arrival in Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "bhandardara-1-day-trip",
    slug: "bhandardara-1-day-trip",
    title: "Pune to Bhandardara Waterfalls & Arthur Lake 1-Day Trip",
    locationName: "Bhandardara",
    slogan: "Safe Travel, Warm Service, and Cascading Sahyadri Waterfalls in a Single Day.",
    seoTitle: "Pune to Bhandardara 1 Day AC Urbania Trip (Rs. 1,711) | Radha Travels",
    seoDescription:
      "Book 1-day Pune to Bhandardara AC Luxury Urbania trip at Rs. 1,711 per person. Covers Arthur Lake, Wilson Dam, Umbrella Falls, Randha Waterfall, and Amruteshwar Temple.",
    category: "Monsoon Trip",
    fromCity: "Pune",
    toCity: "Bhandardara",
    duration: "1 Day (4:00 AM – 9:30 PM)",
    vehicle: "AC Luxury Urbania",
    priceLabel: "₹1,711/- per person",
    advanceLabel: "₹1,000/- Advance",
    pricingTiers: [
      { label: "Per Person 1-Day Trip", price: "₹1,711/-", note: "Rs. 1,000/- advance booking" },
    ],
    routeStops: [
      "Pune",
      "Arthur Lake",
      "Wilson Dam",
      "Umbrella Falls",
      "Randha Waterfall",
      "Amruteshwar Temple",
      "Bhandardara View Point",
      "Pune",
    ],
    pickupPoints: [
      "4:00 AM — Hadapsar",
      "4:20 AM — Swargate",
      "4:40 AM — Pune Station",
      "5:00 AM — Wakdewadi",
      "5:20 AM — Nashik Phata",
      "5:40 AM — Moshi",
    ],
    image: "/images/packages/bhandardara.webp",
    benefits: [
      "AC Luxury Urbania travel with all tolls, parking, and permits included",
      "1 included morning breakfast and drinking water bottle",
      "6 convenient early-morning pickup points across Pune",
      "Covers lakes, dams, monsoon waterfalls, and heritage Amruteshwar Temple",
    ],
    exclusions: [
      "Lunch, evening snacks, and personal expenses",
      "Boating or local entry charges if applicable",
    ],
    guidelines: [
      "Umbrella Falls flow depends on seasonal rainfall conditions.",
      "4:30 PM departure from Bhandardara for 9:00–9:30 PM Pune return.",
    ],
    itinerary: [
      {
        day: "1-Day Schedule",
        title: "Early Morning Pune Pickups, Bhandardara Sightseeing & Return",
        points: [
          "Pickups starting 4:00 AM from Hadapsar through Moshi, with included morning breakfast.",
          "Visit Arthur Lake, Wilson Dam, Umbrella Falls, Randha Waterfall, Amruteshwar Temple, and Bhandardara View Point.",
          "4:30 PM return departure from Bhandardara arriving in Pune by 9:00–9:30 PM.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "hampi-badami-special-trip",
    slug: "hampi-badami-special-trip",
    title: "Pune to Hampi, Badami & Pattadakal Heritage Tour",
    locationName: "Hampi",
    slogan: "Travel Is Never Just a Trip; It Is a Lifelong Memory Carved in Stone.",
    seoTitle: "Pune to Hampi & Badami AC Urbania Tour Package (3D/2N) | Radha Travels",
    seoDescription:
      "3 Days 2 Nights Hampi, Badami, Vijayapura & Pattadakal AC Luxury Urbania tour from Pune starting at Rs. 7,111 per person with pushback seats, hotel stay, and breakfast.",
    category: "Leisure",
    fromCity: "Pune",
    toCity: "Hampi",
    duration: "3 Days | 2 Nights",
    vehicle: "AC Urbania Luxury (Pushback Seats)",
    priceLabel: "₹7,111/- to ₹8,111/-",
    advanceLabel: "₹5,000/- Advance",
    pricingTiers: [
      { label: "Standard Heritage Batch", price: "₹7,111/-", note: "Includes Gol Gumbaz, Hampi, Badami & hidden stops" },
      { label: "Pattadakal Extended Batch", price: "₹8,111/-", note: "Includes Vijayapura, Hampi, Badami & Pattadakal" },
    ],
    routeStops: [
      "Pune",
      "Vijayapura (Gol Gumbaz)",
      "Hampi (Virupaksha & Vittala Temple)",
      "Badami Cave Temples",
      "Pattadakal",
      "Pune",
    ],
    image: "/images/packages/hampi.webp",
    benefits: [
      "AC Urbania Luxury travel with comfortable pushback seats",
      "2 nights hotel stay (1 night Hampi, 1 night Badami) on sharing basis",
      "3 days morning breakfast (Idli/Dosa/Misal + Tea + Water bottle)",
      "Curated heritage trail plus surprise local viewpoints when time permits",
    ],
    exclusions: [
      "Lunch and dinner",
      "Monument entry tickets, temple passes, and coracle boat ride",
      "Guide charges (Rs. 200–250 per person) and local auto fares",
      "Independent double-bed room surcharge: Rs. 1,500/- per room",
    ],
    guidelines: [
      "Rs. 5,000/- per seat advance required; no cancellation refund (seat transfer allowed).",
      "Early departure between 1:00 AM and 3:00 AM from Pune; return around 11:00 PM–12:00 AM.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune to Vijayapura Gol Gumbaz and Hampi Evening",
        points: [
          "Early morning departure from Pune with included South Indian / Maharashtrian breakfast.",
          "Visit Vijayapura Gol Gumbaz before continuing to Hampi.",
          "Explore Virupaksha Temple, Hampi Bazaar, Hemakuta Hill, Ganesha statues, and sunset views. Overnight stay in Hampi.",
        ],
      },
      {
        day: "Day 2",
        title: "Hampi Full Heritage Sightseeing to Badami",
        points: [
          "Included breakfast before covering Vittala Temple, Stone Chariot, Musical Pillars, Lotus Mahal, Elephant Stables, and Royal Enclosure.",
          "Evening drive to Badami for hotel check-in and overnight stay.",
        ],
      },
      {
        day: "Day 3",
        title: "Badami Caves, Pattadakal Temples and Return",
        points: [
          "Early breakfast before visiting Badami Cave Temples, Agastya Lake, Bhootnath & Mallikarjuna Temples, and Pattadakal temple group.",
          "Afternoon departure for Pune arriving late night.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "kerala-rameshwaram-south-tour",
    slug: "kerala-rameshwaram-south-tour",
    title: "Pune to Kerala, Kanyakumari & Rameshwaram Sleeper Tour",
    locationName: "Kerala & Rameshwaram",
    slogan: "Misty Tea Hills, Southern Ocean Horizons, and Sacred Temples in Seven Unforgettable Days.",
    seoTitle: "Pune to Kerala, Munnar, Kanyakumari & Rameshwaram Sleeper Bus | Radha Travels",
    seoDescription:
      "7-Day South India AC Sleeper Bus tour from Pune covering Gokarna, Murudeshwar, Kochi, Munnar, Padmanabhaswamy Temple, Kanyakumari, Rameshwaram, Dhanushkodi, Madurai, and Adiyogi.",
    category: "Leisure",
    fromCity: "Pune",
    toCity: "Kerala",
    duration: "7 Days | 4 Nights Hotel Stay",
    vehicle: "AC Sleeper Bus",
    priceLabel: "₹22,666/- to ₹26,000/-",
    pricingTiers: [
      { label: "Upper Sleeper Berth", price: "₹24,000/-", note: "January special batch option from Rs. 22,666/-" },
      { label: "Lower Sleeper Berth", price: "₹26,000/-", note: "4 nights hotel stay (Munnar, Kanyakumari, Rameshwaram, Madurai)" },
    ],
    routeStops: [
      "Pune",
      "Gokarna",
      "Murudeshwar",
      "Kochi",
      "Munnar",
      "Thiruvananthapuram",
      "Kanyakumari",
      "Rameshwaram",
      "Dhanushkodi",
      "Madurai",
      "Adiyogi Coimbatore",
      "Pune",
    ],
    image: "/images/packages/kerala.webp",
    benefits: [
      "Full AC Sleeper Bus circuit covering coastal Karnataka, Kerala hills, and Tamil Nadu temples",
      "4 nights hotel stay across Munnar, Kanyakumari, Rameshwaram, and Madurai",
      "Dedicated 4-bed sharing arrangement with separate rooms for ladies and gents",
      "Scheduled fresh-up rooms and coordinated temple & sightseeing stops",
    ],
    exclusions: [
      "Local auto and shuttle transport on narrow hill/temple routes",
      "VIP Darshan passes and monument entry tickets",
      "Separate room charge (Rs. 2,000/night) or private fresh-up room (Rs. 1,500/room)",
    ],
    guidelines: [
      "Pack dry snacks and water for narrow forest routes around Munnar.",
      "Includes overnight highway sleeper travel sectors.",
    ],
    itinerary: [
      {
        day: "Day 0 – 1",
        title: "Pune to Gokarna, Murudeshwar and Kochi Overnight",
        points: [
          "Overnight departure from Pune to Gokarna for freshen-up, breakfast, and Mahabaleshwar Temple darshan.",
          "Visit Murudeshwar Temple and grand Shiva statue before overnight drive to Kochi.",
        ],
      },
      {
        day: "Day 2",
        title: "Kochi to Munnar Tea Gardens",
        points: [
          "Drive through scenic mountain valleys to Munnar tea plantations and viewpoints.",
          "First night hotel stay in Munnar.",
        ],
      },
      {
        day: "Day 3",
        title: "Munnar to Thiruvananthapuram and Kanyakumari",
        points: [
          "Darshan at Shree Padmanabhaswamy Temple in Thiruvananthapuram.",
          "Continue to Kanyakumari coastline and overnight stay.",
        ],
      },
      {
        day: "Day 4",
        title: "Kanyakumari Sightseeing to Rameshwaram",
        points: [
          "Visit Vivekananda Rock Memorial and Thiruvalluvar Statue.",
          "Travel to Rameshwaram for Ramanathaswamy Temple darshan and beach visit. Overnight stay.",
        ],
      },
      {
        day: "Day 5",
        title: "Dhanushkodi Arichal Munai to Madurai",
        points: [
          "Morning excursion to Dhanushkodi and Arichal Munai.",
          "Proceed to Madurai for Shree Meenakshi Amman Temple darshan and overnight stay.",
        ],
      },
      {
        day: "Day 6 – 7",
        title: "Adiyogi Coimbatore and Return to Pune",
        points: [
          "Morning visit to Adiyogi Shiva Statue in Coimbatore followed by return journey via Kolhapur to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "ujjain-omkareshwar-yatra",
    slug: "ujjain-omkareshwar-yatra",
    title: "Pune to Ujjain & Omkareshwar Jyotirlinga Yatra",
    locationName: "Ujjain & Omkareshwar",
    slogan: "Sacred Jyotirlinga Blessings Along the Shipra and Narmada with Complete Comfort.",
    seoTitle: "Pune to Ujjain & Omkareshwar Jyotirlinga Yatra (Urbania & Sleeper AC) | Radha Travels",
    seoDescription:
      "Book 3-Day and 4-Day Pune to Ujjain, Omkareshwar, Maheshwar, Indore & Grishneshwar Jyotirlinga Yatra in AC Urbania, Sleeper AC Bus, or Tempo Traveller starting Rs. 3,999.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Ujjain",
    duration: "3 Days / 2 Nights & 4-Day Indore Option",
    vehicle: "AC Urbania / Sleeper AC Bus / Tempo Traveller",
    priceLabel: "₹3,999/- to ₹7,000/-",
    pricingTiers: [
      { label: "3D / 2N Tempo Traveller (Non-AC)", price: "₹3,999/-", note: "4:00 AM Hadapsar | 4:15 AM Pune RTO | 4:30 AM Nashik Phata" },
      { label: "3D / 2N Sleeper AC Bus (Upper / Lower)", price: "₹6,000/- / ₹7,000/-", note: "7:15 PM Hadapsar | 7:30 PM Pune RTO | 7:45 PM Nashik Phata" },
      { label: "3D / 2N AC Luxury Urbania", price: "₹6,111/-", note: "4:00 AM Hadapsar | 4:15 AM Pune RTO | 4:30 AM Nashik Phata" },
      { label: "4D / 3N Indore, Maheshwar & Baglamukhi Urbania", price: "Custom Group Fare", note: "Includes Indore Rajwada, 56 Bhog, Sarafa Bazaar & Baglamukhi" },
    ],
    routeStops: [
      "Pune",
      "Maheshwar Ghat",
      "Omkareshwar & Mamleshwar",
      "Indore (4-Day Option)",
      "Ujjain (Mahakaleshwar & Kalbhairav)",
      "Grishneshwar Jyotirlinga",
      "Pune",
    ],
    pickupPoints: [
      "Hadapsar (4:00 AM Urbania/TT · 3:00 AM Mono · 7:15 PM Sleeper)",
      "Pune RTO (4:15 AM Urbania/TT · 3:30 AM Mono · 7:30 PM Sleeper)",
      "Nashik Phata (4:30 AM Urbania/TT · 3:45 AM Mono · 7:45 PM Sleeper)",
    ],
    pickupSchedules: [
      {
        vehicleLabel: "Urbania 13/17 & Tempo Traveller",
        points: [
          "4:00 AM — Hadapsar",
          "4:15 AM — Pune RTO",
          "4:30 AM — Nashik Phata",
        ],
      },
      {
        vehicleLabel: "Mono Bus",
        points: [
          "3:00 AM — Hadapsar",
          "3:30 AM — Pune RTO",
          "3:45 AM — Nashik Phata",
        ],
      },
      {
        vehicleLabel: "Sleeper Bus",
        points: [
          "7:15 PM — Hadapsar",
          "7:30 PM — Pune RTO",
          "7:45 PM — Nashik Phata",
        ],
      },
    ],
    image: "/images/hero/ujjain.webp",
    benefits: [
      "Choice of AC Luxury Urbania, Sleeper AC Bus, or Tempo Traveller",
      "Covers 3 Jyotirlingas (Omkareshwar, Mahakaleshwar, Grishneshwar) plus Maheshwar & Shipra Aarti",
      "Included morning breakfast and clean AC sharing rooms (separate for ladies and gents)",
      "Vegetarian meals maintained throughout the spiritual circuit",
    ],
    exclusions: [
      "Mahakal VIP Darshan pass (approx. Rs. 250/- optional) and temple autos",
      "Narmada river boating (approx. Rs. 100/-) and afternoon buffet meals (Rs. 250/-)",
      "Private room upgrade: Rs. 1,500/- AC / Rs. 1,200/- Non-AC per night",
    ],
    guidelines: [
      "Mobile phones and bags are not permitted inside temple sanctums.",
      "Children aged 2–3 years qualify for half-ticket without separate seat; full charge applies for dedicated seat.",
      "Reporting time at pickup points is 10–15 minutes prior to departure.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune Departure to Maheshwar Ghat and Omkareshwar",
        points: [
          "Scheduled pickup from Hadapsar, Pune RTO, and Nashik Phata according to your selected bus (Morning for Urbania, Tempo Traveller & Mono Bus; 7:15 PM onwards for Sleeper Bus) with breakfast en route near Sangamner.",
          "Evening darshan at Maheshwar Narmada Ghat and Ahilyabai Holkar Suvarna Palna.",
          "Continue to Omkareshwar for overnight stay.",
        ],
      },
      {
        day: "Day 2",
        title: "Omkareshwar Jyotirlinga to Ujjain Mahakaleshwar",
        points: [
          "Early morning darshan at Omkareshwar Jyotirlinga and Mamleshwar Temple with optional Narmada boating.",
          "Travel to Ujjain (with optional Indore Rajwada and Sarafa Bazaar on the 4-day Urbania itinerary).",
          "Evening darshan at Mahakaleshwar Jyotirlinga, Harsiddhi Mata, Mahakal Lok Corridor, and Shipra Ghat Aarti.",
        ],
      },
      {
        day: "Day 3",
        title: "Kalbhairav, Grishneshwar Jyotirlinga and Pune Return",
        points: [
          "Morning darshan at Shree Kalbhairav Temple followed by breakfast and return highway journey.",
          "Evening darshan at Grishneshwar Jyotirlinga before returning to Pune around midnight.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "kedarnath-badrinath-2-dham",
    slug: "kedarnath-badrinath-2-dham",
    title: "Kedarnath & Badrinath 2 Dham Himalayan Yatra 2026",
    locationName: "Kedarnath & Badrinath",
    slogan: "Answer the Himalayan Call with Organized 2 Dham Travel from Pune.",
    seoTitle: "Pune to Kedarnath & Badrinath 2 Dham Yatra 2026 | Radha Travels",
    seoDescription:
      "Join the 26 May – 4 June 2026 Kedarnath and Badrinath 2 Dham Yatra from Pune at Rs. 21,111 per person (Rs. 7,111 advance). Includes Uttarakhand transport, 6 nights stay, and 6 breakfasts.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Kedarnath",
    duration: "26 May – 4 June 2026 (10 Days)",
    vehicle: "Pune–Haridwar–Pune + Uttarakhand Transport",
    priceLabel: "₹21,111/- per person",
    advanceLabel: "₹7,111/- Advance",
    pricingTiers: [
      { label: "Complete 2 Dham Yatra Package", price: "₹21,111/-", note: "Seat confirmed with Rs. 7,111/- advance" },
    ],
    routeStops: [
      "Pune",
      "Haridwar",
      "Kedarnath Dham",
      "Optional Chandrashila Trek",
      "Badrinath Dham",
      "Mana Village & Bhim Pul",
      "Haridwar",
      "Pune",
    ],
    image: "/images/hero/kedarnath.webp",
    benefits: [
      "Complete Uttarakhand mountain transport included",
      "6 nights accommodation across the Himalayan circuit",
      "6 morning breakfasts included",
      "Toll, parking, and driver allowances fully covered",
      "Visits Mana Village, Bhim Pul, and Saraswati River alongside 2 Dham temples",
    ],
    exclusions: [
      "Pony, doli, and helicopter tickets",
      "Special entry fees and personal expenses",
    ],
    guidelines: [
      "26 May 9:00 AM Pune departure arriving Haridwar 27 May 9:55 PM.",
      "3 June 1:30 PM Haridwar departure returning to Pune on 4 June 6:05 PM.",
    ],
    itinerary: [
      {
        day: "26 – 27 May",
        title: "Pune to Haridwar Arrival",
        points: [
          "Depart Pune at 9:00 AM on 26 May; arrive in Haridwar by 9:55 PM on 27 May.",
        ],
      },
      {
        day: "28 May – 2 June",
        title: "Kedarnath Trek, Optional Chandrashila, Badrinath & Mana",
        points: [
          "Guided Himalayan travel for Kedarnath Temple trek and darshan.",
          "Optional Chandrashila trek for interested travelers.",
          "Proceed to Badrinath Temple darshan and explore Mana Village, Bhim Pul, and Saraswati River.",
        ],
      },
      {
        day: "3 – 4 June",
        title: "Haridwar Departure and Pune Return",
        points: [
          "Depart Haridwar at 1:30 PM on 3 June, arriving back in Pune on 4 June at 6:05 PM.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "girnar-dwarka-somnath-yatra",
    slug: "girnar-dwarka-somnath-yatra",
    title: "Girnar, Dwarka & Somnath Jyotirlinga Spiritual Yatra",
    locationName: "Girnar & Dwarka",
    slogan: "From Dwarkadhish Shores to the Sacred Summits of Mount Girnar.",
    seoTitle: "Pune to Girnar, Dwarka & Somnath Yatra (Urbania & Sleeper Bus) | Radha Travels",
    seoDescription:
      "5 Days 4 Nights Pune to Dwarka, Bet Dwarka, Nageshwar, Somnath, and Mount Girnar yatra in Urbania AC (Rs. 11,111) or Luxury Sleeper Bus with Statue of Unity (Rs. 15,111 / Rs. 16,111).",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Girnar",
    duration: "5 Days | 4 Nights",
    vehicle: "Urbania Premium AC / Sleeper Luxury Bus",
    priceLabel: "₹11,111/- to ₹16,111/-",
    pricingTiers: [
      { label: "Urbania Premium AC (Tarapur Route)", price: "₹11,111/-", note: "4 nights stay (4-bed sharing) + daily breakfast" },
      { label: "Sleeper Bus Upper (+ Statue of Unity)", price: "₹15,111/-", note: "2 nights AC hotel + breakfast" },
      { label: "Sleeper Bus Lower (+ Statue of Unity)", price: "₹16,111/-", note: "2 nights AC hotel + breakfast" },
    ],
    routeStops: [
      "Pune",
      "Tarapur / Statue of Unity",
      "Dwarkadhish & Bet Dwarka",
      "Nageshwar Jyotirlinga",
      "Somnath Jyotirlinga",
      "Mount Girnar",
      "Pune",
    ],
    pickupPoints: [
      "Urbania: 4:00 AM Magarpatta | 4:15 AM Pune RTO | 4:30 AM Nashik Phata",
      "Sleeper Bus: 7:45 PM Hadapsar | 8:15 PM RTO | 8:30 PM Nashik Phata",
    ],
    image: "/images/hero/girnar.webp",
    benefits: [
      "Choice of Urbania Premium AC or Sleeper Luxury Bus",
      "Covers Dwarkadhish, Nageshwar Jyotirlinga, Bet Dwarka, Somnath Jyotirlinga, and Girnar",
      "Morning breakfast, sharing stay, and driver allowance included",
    ],
    exclusions: [
      "Girnar Ropeway charges (Rs. 700–800 per person extra)",
      "Statue of Unity entry tickets and local shuttle transport",
      "Lunch, dinner, and optional private room (Rs. 1,500/night)",
    ],
    guidelines: [
      "Disciplined family group yatra; solo deviations from group schedule are not permitted.",
      "4-bed sharing standard accommodation.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune to Tarapur / Statue of Unity",
        points: [
          "Depart Pune from scheduled pickup points; Sleeper batch visits Statue of Unity en route while Urbania batch halts overnight at Tarapur.",
        ],
      },
      {
        day: "Day 2",
        title: "Dwarkadhish, Nageshwar Jyotirlinga and Bet Dwarka",
        points: [
          "Morning breakfast followed by darshan at Dwarkadhish Temple, Nageshwar Jyotirlinga, and Bet Dwarka.",
          "Overnight stay in Dwarka.",
        ],
      },
      {
        day: "Day 3",
        title: "Dwarka to Somnath Jyotirlinga and Girnar",
        points: [
          "Morning breakfast and drive to Somnath for Jyotirlinga darshan.",
          "Proceed to Girnar foothills for overnight stay.",
        ],
      },
      {
        day: "Day 4 – 5",
        title: "Mount Girnar Shikhar Darshan and Pune Return",
        points: [
          "Visit Ambaji, Gorakhnath, and Dattatreya Shikhar at Mount Girnar (ropeway optional extra).",
          "Return drive toward Pune arriving Day 5 night.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "ayodhya-kashi-prayagraj-yatra",
    slug: "ayodhya-kashi-prayagraj-yatra",
    title: "Pune to Ayodhya, Kashi, Prayagraj & Shegaon Yatra",
    locationName: "Ayodhya & Kashi",
    slogan: "Sacred Sangam Waters, Ram Janmabhoomi, and Kashi Ganga Aarti in Sleeper Comfort.",
    seoTitle: "Pune to Ayodhya, Kashi, Prayagraj & Shegaon AC Sleeper Yatra | Radha Travels",
    seoDescription:
      "5 Days 4 Nights Premium AC Sleeper Bus yatra from Pune to Shegaon, Chitrakoot, Prayagraj Triveni Sangam, Ayodhya Ram Mandir, and Kashi Vishwanath starting Rs. 16,111.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Kashi",
    duration: "5 Days | 4 Nights",
    vehicle: "Premium AC Sleeper Bus",
    priceLabel: "₹16,111/- to ₹17,111/-",
    pricingTiers: [
      { label: "Upper Sleeper Berth", price: "₹16,111/-", note: "Meals, breakfast & 2 nights hotel stay included" },
      { label: "Lower Sleeper Berth", price: "₹17,111/-", note: "Meals, breakfast & 2 nights hotel stay included" },
    ],
    routeStops: [
      "Pune",
      "Shegaon (Gajanan Maharaj)",
      "Chitrakoot Dham",
      "Prayagraj Triveni Sangam",
      "Ayodhya Ram Janmabhoomi",
      "Varanasi (Kashi Vishwanath)",
      "Pune",
    ],
    image: "/images/packages/ayodhya.webp",
    benefits: [
      "Premium AC Sleeper Bus journey from Pune",
      "Morning breakfast and meals included as per itinerary",
      "2 hotel stays (1 night Chitrakoot, 1 night Ayodhya) with separate ladies/gents rooms",
      "Covers 5 major pilgrimage hubs in a single coordinated itinerary",
    ],
    exclusions: [
      "VIP darshan passes and temple entry tickets",
      "Local auto / e-rickshaw transport and boat rides",
      "Private room upgrade charges if requested",
    ],
    guidelines: [
      "4-bed sharing in hotel rooms and 4–5 person sharing in freshen-up rooms.",
    ],
    itinerary: [
      {
        day: "Day 0 – 1",
        title: "Pune to Shegaon Gajanan Maharaj Darshan",
        points: [
          "Night sleeper departure from Pune arriving Shegaon in the morning for Shree Gajanan Maharaj darshan and Mahaprasad before overnight drive to Chitrakoot.",
        ],
      },
      {
        day: "Day 2",
        title: "Chitrakoot Dham Sightseeing",
        points: [
          "Visit Ramghat, Hanuman Dhara, and Chitrakoot Dham temples. Overnight hotel stay in Chitrakoot.",
        ],
      },
      {
        day: "Day 3",
        title: "Prayagraj Triveni Sangam to Ayodhya",
        points: [
          "Holy dip and darshan at Prayagraj Triveni Sangam and Lete Hanuman Temple.",
          "Proceed to Ayodhya for Shree Ram Janmabhoomi Mandir, Saryu Ghat, and overnight stay.",
        ],
      },
      {
        day: "Day 4 – 5",
        title: "Kashi Vishwanath, Ganga Aarti and Return to Pune",
        points: [
          "Travel to Varanasi for Shree Kashi Vishwanath Jyotirlinga darshan, Namo Ghat, and evening Ganga Aarti before overnight return toward Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "khatu-shyam-special-yatra",
    slug: "khatu-shyam-special-yatra",
    title: "Khatu Shyam, Salasar Balaji & Ujjain Special Yatra",
    locationName: "Khatu Shyam & Salasar",
    slogan: "Faith, Devotion, and Disciplined Family Comfort Across Four Sacred States.",
    seoTitle: "Pune to Khatu Shyam, Salasar Balaji, Pushkar & Ujjain Yatra | Radha Travels",
    seoDescription:
      "5-Day Urbania AC Luxury Van pilgrimage from Pune to Ujjain, Baglamukhi, Khatu Shyam, Salasar Balaji, Pushkar, Sanwariya Seth, and Omkareshwar at Rs. 11,111.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Khatu Shyam",
    duration: "5 Days | 4 Nights",
    vehicle: "Urbania AC Luxury Van",
    priceLabel: "₹11,111/- per person",
    pricingTiers: [
      { label: "Per Person Urbania Package", price: "₹11,111/-", note: "4 nights AC stay (4-sharing) + daily breakfast" },
    ],
    routeStops: [
      "Pune",
      "Ujjain Mahakal",
      "Nalkheda Baglamukhi",
      "Khatu Shyam",
      "Salasar Balaji",
      "Pushkar",
      "Sanwariya Seth",
      "Omkareshwar",
      "Pune",
    ],
    image: "/images/packages/khatu-shyam.webp",
    benefits: [
      "Urbania AC Luxury Van travel with disciplined family group coordination",
      "4 nights AC hotel stay (4-sharing) and daily morning breakfast",
      "Covers Mahakaleshwar, Baglamukhi Mata, Khatu Shyam, Salasar Balaji, Pushkar, Sanwariya Seth, and Omkareshwar",
    ],
    exclusions: [
      "VIP darshan passes, temple entry tickets, and local auto fares",
      "Lunch and dinner",
      "Optional private room: Rs. 1,500/- AC or Rs. 1,200/- Non-AC per night",
    ],
    guidelines: [
      "Daily seat rotation applies fairly across all travelers.",
      "Group members are requested to follow strict punctuality and stay with the itinerary.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune to Ujjain Mahakaleshwar & Kalbhairav",
        points: [
          "3:30 AM departure from Pune with breakfast near Sangamner Bypass; evening darshan at Mahakaleshwar and Kalbhairav Temples. Night stay in AC hotel.",
        ],
      },
      {
        day: "Day 2",
        title: "Ujjain to Baglamukhi and Khatu Shyam",
        points: [
          "Morning darshan at Nalkheda Baglamukhi Mata Mandir followed by breakfast and onward drive to Khatu Shyam for night stay.",
        ],
      },
      {
        day: "Day 3",
        title: "Khatu Shyam, Salasar Balaji, Pushkar & Sanwariya Seth",
        points: [
          "Full-day darshan covering Khatu Shyam, Salasar Balaji, Pushkar Brahma Temple, local bazaar, and Sanwariya Seth Mandir. Night stay near Sanwariya Seth.",
        ],
      },
      {
        day: "Day 4 – 5",
        title: "Sanwariya Seth to Omkareshwar and Pune Return",
        points: [
          "Morning darshan at Sanwariya Seth before returning via Omkareshwar toward Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "jagannath-puri-special-yatra",
    slug: "jagannath-puri-special-yatra",
    title: "Pune to Jagannath Puri, Konark & Ramoji Yatra",
    locationName: "Jagannath Puri",
    slogan: "Odisha's Sacred Golden Triangle Paired with Ramoji Film City in Sleeper Luxury.",
    seoTitle: "Pune to Jagannath Puri, Konark & Ramoji 34 Sleeper AC Coach | Radha Travels",
    seoDescription:
      "6 Days 5 Nights Pune to Ramoji Film City, Pithapuram, Jagannath Puri, Konark Sun Temple, and Lingaraj Temple by 34-Sleeper AC Coach starting Rs. 18,111.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Jagannath Puri",
    duration: "6 Days | 5 Nights",
    vehicle: "34 Sleeper AC Coach (CCTV & Bio Toilet)",
    priceLabel: "₹18,111/- to ₹19,511/-",
    pricingTiers: [
      { label: "Upper Sleeper Berth", price: "₹18,111/-", note: "Meals, breakfast & hotel stays included" },
      { label: "Lower Sleeper Berth", price: "₹19,511/-", note: "Meals, breakfast & hotel stays included" },
    ],
    routeStops: [
      "Pune",
      "Ramoji Film City",
      "Pithapuram",
      "Jagannath Puri",
      "Konark Sun Temple",
      "Chandrabhaga Beach",
      "Lingaraj Temple",
      "Pune",
    ],
    image: "/images/packages/jagannath-puri.webp",
    benefits: [
      "34-Sleeper Full AC Coach equipped with CCTV security, Bio Toilet, and Speed Lock safety",
      "Hotel stays, scheduled breakfasts, and meals included",
      "Mahaprasad experience at Puri plus Konark Sun Temple and Ramoji Film City",
    ],
    exclusions: [
      "Entry tickets for attractions, VIP darshan passes, and local autos",
      "Personal expenses",
    ],
    guidelines: [
      "Seats allocated on first-come basis; group coordination maintained throughout.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune to Ramoji Film City",
        points: [
          "Depart Pune with meals en route, explore Ramoji Film City, and overnight stay.",
        ],
      },
      {
        day: "Day 2",
        title: "Ramoji to Pithapuram Darshan",
        points: [
          "Breakfast and drive to Pithapuram for Shree Kukkuteswara Swamy Temple darshan and night stay.",
        ],
      },
      {
        day: "Day 3",
        title: "Pithapuram to Jagannath Puri",
        points: [
          "Arrive in Puri for Shree Jagannath Mandir, Bedi Hanuman Temple, Swargadwar Beach, local shopping, and Mahaprasad.",
        ],
      },
      {
        day: "Day 4 – 6",
        title: "Konark Sun Temple, Chandrabhaga, Lingaraj & Return",
        points: [
          "Visit Konark Sun Temple, Chandrabhaga Beach, Puri Marine Drive, and Lingaraj Temple before comfortable sleeper return to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "tirupati-balaji-7-temples",
    slug: "tirupati-balaji-7-temples",
    title: "Tirupati Balaji 7-Temple Divya Darshan Yatra",
    locationName: "Tirupati Balaji",
    slogan: "Seven Sacred Temples from Tirumala Hills to Kolhapur Mahalaxmi in One Guided Coach.",
    seoTitle: "Pune to Tirupati Balaji & 7 Temples AC Sleeper Yatra | Radha Travels",
    seoDescription:
      "4 Days 5 Nights Pune to Mahanandi, Tirupati Balaji, Padmavati, Kalahasti & Kolhapur Mahalaxmi AC Sleeper Coach tour starting Rs. 15,111 per person.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Tirupati",
    duration: "4 Days | 5 Nights",
    vehicle: "Sleeper AC Coach",
    priceLabel: "₹15,111/- to ₹16,111/-",
    pricingTiers: [
      { label: "Upper Sleeper Berth", price: "₹15,111/-", note: "Meals, tea, breakfast, freshen-up & sharing stay included" },
      { label: "Lower Sleeper Berth", price: "₹16,111/-", note: "Meals, tea, breakfast, freshen-up & sharing stay included" },
    ],
    routeStops: [
      "Pune",
      "Mahanandi Temple",
      "Tirupati Balaji",
      "Padmavati Mata Temple",
      "Shree Kalahasti Temple",
      "Kolhapur Mahalaxmi",
      "Pune",
    ],
    pickupPoints: [
      "7:30 PM — Tour Departure Start",
      "8:30 PM — Hadapsar",
      "8:45 PM — Swargate",
      "Magarpatta Signal",
    ],
    image: "/images/packages/tirupati.webp",
    benefits: [
      "AC Sleeper Coach travel with sharing hotel stay and freshen-up rooms",
      "Morning breakfast, tea, and meals included",
      "Guided SSTT / Regular Line Tirupati Balaji darshan coordination",
      "Return darshan stop at Shree Mahalaxmi Ambabai Temple, Kolhapur",
    ],
    exclusions: [
      "VIP darshan pass charges, temple entry tickets, and local auto fares",
      "Personal expenses",
    ],
    guidelines: [
      "Tirupati darshan follows the 24-hour SSTT / Regular Free Line temple process.",
      "Passengers must report 15 minutes before pickup timing.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "Pune Evening Departure and Mahanandi Darshan",
        points: [
          "Evening pickups from Hadapsar, Swargate, and Magarpatta Signal; visit Mahanandi Temple en route.",
        ],
      },
      {
        day: "Day 2",
        title: "Tirupati Arrival and Darshan Token Process",
        points: [
          "Arrive in Tirupati, complete SSTT / Regular Free Line darshan pass registration, hotel check-in, and overnight rest.",
        ],
      },
      {
        day: "Day 3",
        title: "Tirupati Balaji, Padmavati & Kalahasti Darshan",
        points: [
          "Divine darshan at Shree Tirupati Balaji, Padmavati Mata Temple, and Shree Kalahasti Temple followed by overnight stay.",
        ],
      },
      {
        day: "Day 4",
        title: "Kolhapur Mahalaxmi Darshan and Return to Pune",
        points: [
          "Depart for Kolhapur for Shree Mahalaxmi Ambabai darshan before returning home to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "akkalkot-srisailam-pithapuram",
    slug: "akkalkot-srisailam-pithapuram",
    title: "Akkalkot, Gangapur, Kuravpur, Srisailam & Pithapuram Yatra",
    locationName: "Srisailam & Akkalkot",
    slogan: "Low-Fatigue AC Sleeper Comfort Across Revered Datta Peethas and Mallikarjuna.",
    seoTitle: "Pune to Akkalkot, Kuravpur, Srisailam & Pithapuram Sleeper Bus | Radha Travels",
    seoDescription:
      "5 Days 4 Nights Spiritual Sleeper AC Bus + Bio Toilet yatra from Pune covering Akkalkot, Gangapur, Kuravpur, Srisailam Mallikarjuna, Mahanandi, and Pithapuram.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Srisailam",
    duration: "5 Days | 4 Nights",
    vehicle: "Sleeper AC Bus + Bio Toilet",
    priceLabel: "₹14,999/- to ₹15,999/-",
    pricingTiers: [
      { label: "Upper Sleeper Seat", price: "₹14,999/-", note: "Sleeper AC + Bio Toilet, stay & all meals included" },
      { label: "Lower Sleeper Seat", price: "₹15,999/-", note: "Sleeper AC + Bio Toilet, stay & all meals included" },
    ],
    routeStops: [
      "Pune",
      "Akkalkot",
      "Gangapur",
      "Kuravpur",
      "Srisailam",
      "Mahanandi",
      "Pithapuram",
      "Pune",
    ],
    image: "/images/packages/akkalkot.webp",
    benefits: [
      "Sleeper AC Bus with onboard Bio Toilet for senior-friendly family travel",
      "Breakfast, lunch, dinner, and stay arrangements included",
      "Low-fatigue night-travel routing across Datta and Jyotirlinga shrines",
    ],
    exclusions: [
      "Kuravpur river boat ticket charges",
      "VIP darshan passes and personal expenses",
    ],
    guidelines: [
      "Departs Day 0 evening (7:00–8:00 PM) via Solapur toward Akkalkot.",
    ],
    itinerary: [
      {
        day: "Day 0 – 1",
        title: "Pune to Akkalkot and Gangapur Datta Temple",
        points: [
          "Morning arrival at Akkalkot for Shree Swami Samarth & Vatavriksha darshan, freshen-up, and breakfast.",
          "Afternoon travel to Gangapur Datta Temple for evening darshan and dinner.",
        ],
      },
      {
        day: "Day 2",
        title: "Kuravpur Datta Kshetra by Boat to Srisailam",
        points: [
          "4:30 AM departure to Kuravpur base village for boat crossing and Datta darshan, followed by scenic ghat drive to Srisailam.",
        ],
      },
      {
        day: "Day 3",
        title: "Srisailam Mallikarjuna Jyotirlinga & Mahanandi",
        points: [
          "Morning darshan at Mallikarjuna Jyotirlinga, afternoon visit to Mahanandi Temple, and overnight sleeper drive to Pithapuram.",
        ],
      },
      {
        day: "Day 4 – 5",
        title: "Pithapuram Shripad Shrivallabh and Return to Pune",
        points: [
          "Darshan at Shripad Shrivallabh Mahasansthan (and optional Padagaya Temple) before comfortable overnight return to Pune.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
  {
    id: "ashtavinayak-darshan-yatra",
    slug: "ashtavinayak-darshan-yatra",
    title: "Pune Ashtavinayak Sacred Darshan Yatra",
    locationName: "Ashtavinayak",
    slogan: "Complete the Revered Eight-Ganesha Circuit in Smooth AC Urbania Comfort.",
    seoTitle: "Pune Ashtavinayak Darshan AC Urbania Package (Rs. 3,111) | Radha Travels",
    seoDescription:
      "2-Day Ashtavinayak Darshan Yatra from Pune in an AC Urbania at Rs. 3,111 per person with coordinated temple darshan across Maharashtra.",
    category: "Pilgrim",
    fromCity: "Pune",
    toCity: "Ashtavinayak",
    duration: "2 Days | 1 Night",
    vehicle: "Urbania AC",
    priceLabel: "₹3,111/- per person",
    pricingTiers: [
      { label: "Per Person Package", price: "₹3,111/-", note: "AC Urbania travel & group temple coordination" },
    ],
    routeStops: [
      "Pune",
      "Morgaon",
      "Siddhatek",
      "Pali & Mahad",
      "Theur, Ranjangaon, Ozar & Lenyadri",
      "Pune",
    ],
    image: "/images/packages/ashtavinayak.webp",
    benefits: [
      "AC Force Urbania travel across all eight Ashtavinayak shrines",
      "Experienced driver familiar with Maharashtra temple routes",
      "Dedicated family-friendly coordination from Radha Travels Pune",
    ],
    exclusions: [
      "Personal meals, prasad, and optional special darshan fees",
    ],
    guidelines: [
      "Scheduled monthly weekend batches departing from Pune.",
    ],
    itinerary: [
      {
        day: "Day 1",
        title: "First Circuit of Sacred Ashtavinayak Temples",
        points: [
          "Morning departure from Pune covering major Ashtavinayak shrines with group darshan and overnight halt.",
        ],
      },
      {
        day: "Day 2",
        title: "Remaining Shrines and Pune Return",
        points: [
          "Complete darshan across the remaining Ashtavinayak temples and return smoothly to Pune by evening.",
        ],
      },
    ],
    contactNumbers: ["9011058046", "9623329111", "8806491111"],
    publishedOnGrid: true,
  },
];

function normalizeCity(value: string): string {
  return value.trim().toLowerCase();
}

function cityMatches(a: string, b: string): boolean {
  const na = normalizeCity(a);
  const nb = normalizeCity(b);
  if (!na || !nb) return false;
  return na.includes(nb) || nb.includes(na);
}

export interface DestinationSuggestion {
  city: string;
  matchedPackage: TourPackage;
}

export const PACKAGES_STORAGE_KEY = "radha_crm_packages_v1";
export const PACKAGES_STORE_EVENT = "radha-packages-updated";

export function getManagedPackages(): TourPackage[] {
  try {
    const raw = window.localStorage.getItem(PACKAGES_STORAGE_KEY);
    if (!raw) return PACKAGES_DATA;
    const parsed = JSON.parse(raw) as TourPackage[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : PACKAGES_DATA;
  } catch {
    return PACKAGES_DATA;
  }
}

export function getFromCitySuggestions(query: string): string[] {
  const q = normalizeCity(query);
  const live = getManagedPackages();
  const packageOrigins = Array.from(
    new Set(live.map((pkg) => pkg.fromCity))
  );
  if (!q) return packageOrigins;
  return packageOrigins.filter((city) => normalizeCity(city).includes(q));
}

export function getToCitySuggestions(
  fromCity: string,
  query: string
): DestinationSuggestion[] {
  const q = normalizeCity(query);
  const hasFrom = normalizeCity(fromCity).length > 0;

  const sortedPackages = [...getManagedPackages()].sort((a, b) => {
    const aMatch = hasFrom && cityMatches(a.fromCity, fromCity) ? 1 : 0;
    const bMatch = hasFrom && cityMatches(b.fromCity, fromCity) ? 1 : 0;
    return bMatch - aMatch;
  });

  const seen = new Set<string>();
  const suggestions: DestinationSuggestion[] = [];

  for (const pkg of sortedPackages) {
    const key = normalizeCity(pkg.toCity);
    if (seen.has(key)) continue;
    if (
      !q ||
      key.includes(q) ||
      normalizeCity(pkg.title).includes(q) ||
      normalizeCity(pkg.locationName).includes(q) ||
      normalizeCity(pkg.category).includes(q)
    ) {
      seen.add(key);
      suggestions.push({ city: pkg.toCity, matchedPackage: pkg });
    }
  }

  return suggestions;
}

export function findMatchingPackage(
  fromCity: string,
  toCity: string
): TourPackage | undefined {
  if (!toCity.trim()) return undefined;
  return getManagedPackages().find((pkg) => {
    const toMatch =
      cityMatches(pkg.toCity, toCity) ||
      cityMatches(pkg.locationName, toCity);
    if (!toMatch) return false;
    if (!fromCity.trim()) return true;
    return cityMatches(pkg.fromCity, fromCity);
  });
}

export function getPackagesByCategory(
  category: PackageCategory
): TourPackage[] {
  return getManagedPackages().filter(
    (pkg) => pkg.publishedOnGrid && pkg.category === category
  );
}
