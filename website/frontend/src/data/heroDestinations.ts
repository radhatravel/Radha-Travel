export interface HeroDestination {
  id: string;
  name: string;
  region: string;
  tagline: string;
  image: string;
}

export const HERO_DESTINATIONS: HeroDestination[] = [
  {
    id: "ujjain",
    name: "Ujjain",
    region: "Madhya Pradesh",
    tagline: "Mahakaleshwar Jyotirlinga & Shipra Ghat",
    image: "/images/hero/ujjain.webp",
  },
  {
    id: "kedarnath",
    name: "Kedarnath",
    region: "Uttarakhand",
    tagline: "Sacred Himalayan Peaks & Temple Yatra",
    image: "/images/hero/kedarnath.webp",
  },
  {
    id: "girnar",
    name: "Girnar",
    region: "Junagadh, Gujarat",
    tagline: "Mystic Hilltop Temples Above the Clouds",
    image: "/images/hero/girnar.webp",
  },
  {
    id: "kashi",
    name: "Kashi",
    region: "Varanasi, Uttar Pradesh",
    tagline: "Ganga Aarti & Timeless Sacred Ghats",
    image: "/images/hero/kashi.webp",
  },
  {
    id: "gokarna",
    name: "Gokarna",
    region: "Karnataka",
    tagline: "Om Beach Cliffs & Golden Coastal Escapes",
    image: "/images/hero/gokarna.webp",
  },
];
