import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  FileCheck2,
  LockKeyhole,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

export type LegalPolicySlug =
  | "privacy-policy"
  | "refund-policy"
  | "terms-and-conditions"
  | "data-security-policy";

interface PolicySectionBlock {
  heading: string;
  points: string[];
}

interface PolicyDocument {
  slug: LegalPolicySlug;
  title: string;
  shortLabel: string;
  eyebrow: string;
  effectiveDate: string;
  summary: string;
  icon: typeof ShieldCheck;
  sections: PolicySectionBlock[];
}

const POLICY_DOCS: Record<LegalPolicySlug, PolicyDocument> = {
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    shortLabel: "Privacy Policy",
    eyebrow: "Passenger Data & Privacy",
    effectiveDate: "Last Updated: December 26, 2026",
    summary:
      "Radha Travel (Hadapsar, Pune) respects passenger privacy and collects only essential personal and booking details required to deliver safe, punctual coach rentals and pilgrimage group tours.",
    icon: ShieldCheck,
    sections: [
      {
        heading: "1. Information We Collect",
        points: [
          "Personal Information: Full name, mobile/WhatsApp number, email address, pickup location or residential address, emergency contact number, and government-issued ID details when required by hotel check-in rules or pilgrimage/temple trusts.",
          "Booking Details: Selected tour package or coach class (13/17-Seater AC Force Urbania, AC Sleeper, Mono Bus), travel dates, passenger count, boarding checkpoints (e.g. Hadapsar Gadital, Swargate, Katraj), and special travel notes.",
          "Website Interaction Data: Standard browser preferences stored locally to remember trip search inputs, published tour packages, and customer review submissions.",
        ],
      },
      {
        heading: "2. Payment Information & Gateway Handling",
        points: [
          "Online advance deposits and final payments processed via authorized third-party payment gateways or UPI apps are encrypted directly by those payment providers.",
          "Radha Travel does NOT collect, store, or retain sensitive payment credentials such as credit/debit card numbers, CVV codes, UPI PINs, or net-banking passwords.",
        ],
      },
      {
        heading: "3. How We Use Your Information",
        points: [
          "Processing tour inquiries, confirming bus/Urbania charters, and issuing official GST/non-GST invoices.",
          "Sending boarding reminders, assigned driver/vehicle details, itinerary schedules, and live operational updates over WhatsApp or phone.",
          "Providing customer care, processing eligible cancellations or refunds, and complying with applicable Indian transport and tax regulations.",
        ],
      },
      {
        heading: "4. Information Sharing & Non-Sale Commitment",
        points: [
          "Radha Travel never sells, rents, or trades passenger contact details to external marketing agencies or third-party brokers.",
          "Data is shared strictly on a need-to-know basis with verified fulfillment partners—such as assigned drivers, contracted hotels/dharmashalas, temple/darshan trusts, transport permit authorities, or authorized payment processors.",
        ],
      },
      {
        heading: "5. Data Retention & Your Rights",
        points: [
          "Booking and billing records are retained only as long as necessary to fulfill travel services and comply with statutory GST/accounting requirements.",
          "You may contact our Hadapsar desk anytime to access, correct, update, or request deletion of your personal records where legally permissible.",
        ],
      },
    ],
  },
  "refund-policy": {
    slug: "refund-policy",
    title: "Refund & Cancellation Policy",
    shortLabel: "Refund Policy",
    eyebrow: "Transparent Booking & Cancellations",
    effectiveDate: "Last Updated: December 26, 2026",
    summary:
      "Clear cancellation slabs, advance adjustment options, third-party pass terms, and refund timelines for group yatra packages and private bus rentals departing from Pune.",
    icon: RotateCcw,
    sections: [
      {
        heading: "1. Cancellations by the Passenger",
        points: [
          "All cancellation or rescheduling requests must be submitted directly from the registered phone number via WhatsApp or email to info@radhatravel.in with your booking reference.",
          "Deductions depend on how close to the departure date the cancellation is raised and whether you booked a per-seat group yatra package or a dedicated vehicle charter (Urbania / Sleeper / Mono Bus).",
          "Early cancellations notified well in advance qualify for maximum advance credit toward a future trip or partial refund after deducting administrative processing fees.",
        ],
      },
      {
        heading: "2. Last-Minute Cancellations & No-Show",
        points: [
          "Cancellations made close to departure (when coach allocation, driver duty, and route permits have already been locked) or passenger no-shows at the pickup checkpoint are generally non-refundable.",
          "Seat transfers to an immediate family member or substitute traveler before coach departure may be accommodated without extra penalty upon prior notice to our dispatch desk.",
        ],
      },
      {
        heading: "3. Cancellations or Changes by Radha Travel",
        points: [
          "If Radha Travel must cancel a scheduled group departure due to insufficient minimum group strength, severe weather alerts, highway closures, or unavoidable emergencies, passengers are offered either a full refund of the paid deposit or priority rescheduling to the next departure.",
        ],
      },
      {
        heading: "4. Non-Refundable Third-Party Expenses",
        points: [
          "Actual third-party expenses already remitted prior to cancellation—such as confirmed hotel room blocks, special darshan tickets, state-border permits, or toll passes—are non-refundable and deducted before issuing any balance refund.",
        ],
      },
      {
        heading: "5. Refund Processing Timeline",
        points: [
          "Approved refunds are initiated within 5 to 7 working days via original payment method, UPI transfer, or NEFT/IMPS bank transfer to the booking holder's account.",
        ],
      },
    ],
  },
  "terms-and-conditions": {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    shortLabel: "Terms & Conditions",
    eyebrow: "Service Agreement & Coach Rules",
    effectiveDate: "Last Updated: December 26, 2026",
    summary:
      "General terms governing bus & Force Urbania rentals, pilgrimage group packages, fare inclusions, highway safety conduct, and jurisdiction for bookings with Radha Travel Pune.",
    icon: FileCheck2,
    sections: [
      {
        heading: "1. Booking Confirmation & Billing",
        points: [
          "A vehicle reservation or tour seat booking is treated as confirmed only upon receipt of the agreed advance deposit and written/WhatsApp confirmation from Radha Travel.",
          "Balance fares must be cleared as specified in your booking quote (typically prior to or at coach departure from Pune).",
        ],
      },
      {
        heading: "2. Fares, Extra KM, Toll, State Permits & Driver DA",
        points: [
          "Outstation coach tariffs are governed by the agreed slab (for example, minimum daily/route KM limits such as 300–350 km), plus applicable extra-km charges beyond the slab.",
          "Unless explicitly marked as all-inclusive in a fixed package quote, toll tax, interstate border permits, entry parking charges, and daily Driver Allowance (DA) are payable as per actuals / agreed rate card.",
        ],
      },
      {
        heading: "3. Pickup Timings & Itinerary Discipline",
        points: [
          "Passengers are requested to report at their designated Pune boarding point (Hadapsar Gadital, Swargate, Wakad, or Katraj) at least 15 minutes prior to departure.",
          "For group tours (such as Ujjain, Ayodhya, Ashtavinayak, Girnar, and Tirupati), adhering to scheduled temple darshan and halt timings ensures the entire group completes the itinerary smoothly.",
        ],
      },
      {
        heading: "4. Passenger Conduct & Vehicle Safety",
        points: [
          "Smoking, alcohol consumption, contraband, or hazardous items inside any Radha Travel coach are strictly prohibited.",
          "Passengers are expected to treat co-travelers, drivers, tour managers, and coach interiors with respect. Radha Travel reserves the right to deny boarding or offload unruly passengers without refund in the interest of group safety.",
        ],
      },
      {
        heading: "5. Operational Adjustments & Jurisdiction",
        points: [
          "In case of extreme weather, roadblocks, temple trust schedule revisions, traffic diversions, or mechanical contingencies, Radha Travel reserves the right to modify routes/timings or arrange an alternate comparable coach in the best interest of safety.",
          "All disputes or claims arising out of bookings with Radha Travel are governed by the laws of India and subject to the exclusive jurisdiction of competent courts in Pune, Maharashtra.",
        ],
      },
    ],
  },
  "data-security-policy": {
    slug: "data-security-policy",
    title: "Data Security Policy",
    shortLabel: "Data Security",
    eyebrow: "Technical & Operational Safeguards",
    effectiveDate: "Last Updated: December 26, 2026",
    summary:
      "How Radha Travel protects passenger contact details, trip records, payment privacy, and internal CRM operations through administrative, technical, and access-control measures.",
    icon: LockKeyhole,
    sections: [
      {
        heading: "1. Administrative & Technical Safeguards",
        points: [
          "Radha Travel maintains practical administrative, technical, and operational safeguards to protect booking records and passenger details against unauthorized access, alteration, or accidental loss.",
          "Website traffic runs over HTTPS/TLS encryption, and internal booking operations are segmented through role-based access controls (RBAC) across staff roles.",
        ],
      },
      {
        heading: "2. Strict Zero-Storage Payment Security",
        points: [
          "We never store credit/debit card numbers, expiration dates, CVVs, banking passwords, or UPI PINs on our website or CRM databases.",
          "Only transaction reference IDs and invoice payment statuses (e.g., Advance Paid / Confirmed) are recorded for billing verification and transparent customer receipts.",
        ],
      },
      {
        heading: "3. Need-to-Know Dispatch Access & Audit Trails",
        points: [
          "Assigned drivers and tour coordinators receive only essential operational data (passenger name, contact number, pickup point, and coach assignment) strictly for active journey execution.",
          "Administrative actions within our CRM (booking updates, package fare edits, and staff permission changes) are recorded in timestamped internal audit logs.",
        ],
      },
      {
        heading: "4. Phishing Awareness & Official Channels",
        points: [
          "Radha Travel will NEVER ask for your UPI PIN, ATM PIN, OTP, or banking password over phone, SMS, or WhatsApp.",
          "Verify all official bookings, invoices, and payment instructions exclusively via our verified numbers (+91 90110 58046, +91 96233 29111, +91 88064 91111) or info@radhatravel.in.",
        ],
      },
      {
        heading: "5. Reporting Security Concerns",
        points: [
          "If you suspect unauthorized use of your booking details or receive suspicious payment links claiming to represent Radha Travel, notify us immediately at info@radhatravel.in or call +91 90110 58046.",
        ],
      },
    ],
  },
};

const POLICY_TABS: LegalPolicySlug[] = [
  "privacy-policy",
  "refund-policy",
  "terms-and-conditions",
  "data-security-policy",
];

interface LegalPolicyPageProps {
  policySlug: LegalPolicySlug;
  onSelectPolicy: (slug: LegalPolicySlug) => void;
  onBack: () => void;
}

/**
 * Dedicated Legal & Policy Pages (/privacy-policy, /refund-policy, /terms-and-conditions, /data-security-policy)
 */
export function LegalPolicyPage({
  policySlug,
  onSelectPolicy,
  onBack,
}: LegalPolicyPageProps) {
  const doc = POLICY_DOCS[policySlug] ?? POLICY_DOCS["privacy-policy"];
  const Icon = doc.icon;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title = `${doc.title} | ${RADHA_BRAND.name} Pune`;

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute("content", doc.summary);
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, [doc.title, doc.summary]);

  return (
    <article
      aria-label={doc.title}
      className="min-h-[calc(100vh-4rem)] w-full pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-8">
        {/* Top Bar */}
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
            <Icon className="h-3.5 w-3.5 text-[#f5b700]" />
            {doc.effectiveDate}
          </span>
        </div>

        {/* Policy Quick-Switch Tabs */}
        <nav
          aria-label="Legal Policy Documents"
          className="flex flex-wrap items-center gap-2"
        >
          {POLICY_TABS.map((slug) => {
            const tabDoc = POLICY_DOCS[slug];
            const active = slug === doc.slug;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => onSelectPolicy(slug)}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#06214c] text-[#f5b700] border-[#06214c] shadow-xs"
                    : "bg-white text-[#3a4250] border-[#dfd6c7] hover:border-[#06214c] hover:text-[#06214c]"
                }`}
              >
                {tabDoc.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Policy Header */}
        <motion.header
          key={doc.slug}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-[24px] border border-[#dfd6c7] bg-white p-6 sm:p-8 shadow-2xs flex flex-col gap-3"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c58800]">
            {RADHA_BRAND.name} · {doc.eyebrow}
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#06214c]">
            {doc.title}
          </h1>
          <p className="text-xs sm:text-[15px] text-[#47505e] leading-relaxed max-w-3xl">
            {doc.summary}
          </p>
        </motion.header>

        {/* Clause Sections */}
        <div className="flex flex-col gap-4 sm:gap-5">
          {doc.sections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-2.5"
            >
              <h2 className="font-display text-base sm:text-lg font-bold text-[#06214c]">
                {sec.heading}
              </h2>
              <ul className="flex flex-col gap-2 text-xs sm:text-sm text-[#47505e] leading-relaxed">
                {sec.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#f5b700] shrink-0"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Policy Support Desk Card */}
        <section className="rounded-[22px] bg-[#06214c] text-white p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_34px_rgba(6,33,76,0.18)]">
          <div className="flex flex-col gap-1">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f5b700]">
              Policy &amp; Support Desk
            </span>
            <p className="font-display text-base sm:text-lg font-semibold">
              Questions about {doc.title}?
            </p>
            <p className="text-xs text-white/80">
              {RADHA_BRAND.address} · {RADHA_BRAND.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={`mailto:${RADHA_BRAND.email}`}
              className="h-9.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[#f5b700]" />
              <span>Email Desk</span>
            </a>
            <a
              href={`tel:+${RADHA_BRAND.phoneRaw}`}
              className="h-9.5 px-4 rounded-xl bg-[#f5b700] hover:bg-[#e2a900] text-[#06214c] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{RADHA_BRAND.phoneDisplay}</span>
            </a>
            <a
              href={buildWhatsAppUrl(
                `Hello Radha Travel, I have a query regarding your ${doc.title}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </section>
      </div>
    </article>
  );
}
