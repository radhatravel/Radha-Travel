import patternUrl from "../assets/pattern.png";
import type { EBillBrandConfig } from "../types";

export const DEFAULT_BRAND_CONFIG: EBillBrandConfig = {
  companyName: "Radha Travels",
  tagline: "Travel Smart, Rent With Heart",
  phone: "+91 90110 58046",
  email: "info@radhatravel.in",
  address: "Hadapsar, Pune, Maharashtra, India",
  website: "https://radhatravel.in",
  authorizedSignatoryLabel: "Authorized Signatory",
  footerNote:
    "This is a computer-generated e-bill / booking receipt issued upon confirmation by Radha Travels.",
  termsAndConditions: [
    "All bookings are subject to seat availability and confirmed advance payment.",
    "Please carry a valid government photo ID during travel.",
    "Balance amount, if any, must be settled prior to departure.",
    "Cancellation and rescheduling follow Radha Travels' standard booking policy.",
  ],
  colors: {
    primary: "#3E5B7A",
    dark: "#263B52",
    border: "#CBD5E1",
    accentGreen: "#16A34A",
  },
  assets: {
    logoUrl: "/images/radha-travel-logo.webp",
    headerLogoUrl: "/images/radha-travel-logo.webp",
    stampUrl: "/images/radha-bill-stamp.svg",
    patternUrl,
    skylineUrl: "/images/temple-skyline.webp",
  },
};

/**
 * Merges partial brand overrides cleanly onto the default brand configuration.
 */
export function mergeBrandConfig(
  overrides?: Partial<EBillBrandConfig>
): EBillBrandConfig {
  if (!overrides) {
    return DEFAULT_BRAND_CONFIG;
  }

  return {
    ...DEFAULT_BRAND_CONFIG,
    ...overrides,
    termsAndConditions:
      overrides.termsAndConditions ?? DEFAULT_BRAND_CONFIG.termsAndConditions,
    colors: {
      ...DEFAULT_BRAND_CONFIG.colors,
      ...overrides.colors,
    },
    assets: {
      ...DEFAULT_BRAND_CONFIG.assets,
      ...overrides.assets,
    },
  };
}
