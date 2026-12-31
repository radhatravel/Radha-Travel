import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { RADHA_BRAND, buildWhatsAppUrl } from "../../data/radhaTravelData";
import { GOOGLE_PROFILE_URL } from "../../data/reviewSystemStore";
import { SPRING_SETTLE, SPRING_TACTILE } from "../motion/skeletonMotion";

interface ContactPageProps {
  onBack: () => void;
}

/**
 * Dedicated Contact & Booking Enquiry Page (/contact & #contact)
 */
export function ContactPage({ onBack }: ContactPageProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDate, setTravelDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [passengers, setPassengers] = useState("13");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const previousTitle = document.title;
    document.title =
      "Contact Radha Travel Pune | Hadapsar Office, Booking Desk & WhatsApp";

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute("content") ?? "";
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Contact Radha Travel in Hadapsar, Pune for AC Force Urbania, Sleeper Bus & Mono Bus bookings. Call +91 90110 58046, Akshay Salunkhe +91 96233 29111, or +91 88064 91111."
      );
    }

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc) {
        metaDesc.setAttribute("content", previousDesc);
      }
    };
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !phone.trim() || !destination.trim()) return;

    void import("../../data/crmStore").then((m) => {
      const bookings = m.loadCrmBookings();
      const customers = m.loadCrmCustomers();
      const code = `RT-2026-${100 + bookings.length + 1}`;
      const now = new Date().toISOString();

      let customerId = customers.find((c) => c.phone === phone.trim())?.id;
      if (!customerId) {
        customerId = `cust-${Date.now()}`;
        m.saveCrmCustomers([
          {
            id: customerId,
            name: name.trim(),
            phone: phone.trim(),
            email: "—",
            city: "Pune",
            segment: "First-Time",
            notes: message.trim() || "Submitted enquiry via Contact page.",
            createdAt: now,
            lastActivityAt: now,
          },
          ...customers,
        ]);
      }

      m.saveCrmBookings([
        {
          id: `bk-${Date.now()}`,
          bookingCode: code,
          customerId,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          routeLabel: `Pune → ${destination.trim()}`,
          fromCity: "Pune",
          toCity: destination.trim(),
          tripType: "Return",
          journeyDate: travelDate,
          vehicle: "Pending Vehicle Selection",
          passengers: Number(passengers) || 13,
          driverName: "Unassigned",
          pickupPoint: "Hadapsar, Pune",
          totalFare: 0,
          advancePaid: 0,
          status: "Enquiry",
          source: "Website Form",
          notes: message.trim() || "Direct Contact Page enquiry.",
          updatedAt: now,
        },
        ...bookings,
      ]);

      m.appendAuditLog({
        actorName: name.trim(),
        actorRole: "booking_manager",
        module: "bookings",
        action: "CONTACT_PAGE_ENQUIRY",
        target: code,
        details: `Captured Contact Page enquiry from ${name.trim()} (${phone.trim()}) for ${destination.trim()}.`,
      });
    });

    setSubmitted(true);
  };

  const whatsappText = [
    "Hello Radha Travel, I have a travel enquiry:",
    name.trim() ? `Name: ${name.trim()}` : null,
    phone.trim() ? `Phone: ${phone.trim()}` : null,
    destination.trim() ? `Destination / Vehicle: ${destination.trim()}` : null,
    travelDate ? `Travel Date: ${travelDate}` : null,
    passengers ? `Passengers: ${passengers}` : null,
    message.trim() ? `Notes: ${message.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <section
      id="contact"
      aria-label="Contact Radha Travel Pune"
      className="min-h-[calc(100vh-4rem)] w-full pb-12 sm:pb-16 pt-4 sm:pt-8 overflow-x-clip"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6 sm:gap-9">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ x: -3, transition: SPRING_TACTILE }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c7] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#161b22] shadow-2xs cursor-pointer transition-colors hover:border-[var(--skeleton-accent)] hover:text-[var(--skeleton-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </motion.button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06214c] px-3.5 py-1 text-xs font-semibold tracking-wide text-white">
            <MapPin className="h-3.5 w-3.5 text-[#f5b700]" />
            Hadapsar, Pune · Direct Desk
          </span>
        </div>

        {/* Page Editorial Heading */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="border-b border-[#e1d4bc] pb-5 sm:pb-7 flex flex-col gap-2.5"
        >
          <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[var(--skeleton-accent)]">
            24×7 Pune Booking Support
          </span>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#161b22] leading-[1.15]">
            Contact {RADHA_BRAND.leader} &amp; Booking Desk
          </h1>
          <p className="text-xs sm:text-[15px] text-[#5a6270] max-w-2xl leading-relaxed">
            Reach our Hadapsar, Pune office directly by phone, email, or WhatsApp
            for immediate AC Force Urbania, Sleeper Bus, Mono Bus, and customized
            yatra quotes.
          </p>
        </motion.header>

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Column: Callback / Quote Enquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.06 }}
            className="lg:col-span-6 rounded-[22px] border border-[#dfd6c7] bg-white p-5 sm:p-7 shadow-[0_12px_30px_rgba(22,27,34,0.06)] flex flex-col gap-5"
          >
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#06214c]">
                Request Instant Quote or Callback
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5a6270]">
                Share your route and group size—our Pune desk replies promptly
                with transparent pricing.
              </p>
            </div>

            {submitted ? (
              <div className="rounded-2xl border border-[#f5b700]/60 bg-[#fef7dc] p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[#06214c] font-display font-bold text-base">
                  <CheckCircle2 className="h-5 w-5 text-[#16a34a]" />
                  <span>Enquiry Received!</span>
                </div>
                <p className="text-xs sm:text-sm text-[#3a4250] leading-relaxed">
                  Thank you, <strong>{name}</strong>. Your enquiry for{" "}
                  <strong>{destination}</strong> ({travelDate}) has been logged
                  for {RADHA_BRAND.leader} &amp; team. For immediate dispatch,
                  send it on WhatsApp below:
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={buildWhatsAppUrl(whatsappText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Send on WhatsApp Now
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName("");
                      setPhone("");
                      setDestination("");
                      setMessage("");
                    }}
                    className="h-10 px-4 rounded-xl border border-[#dfd6c7] bg-white text-xs font-semibold text-[#06214c] cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                    Full Name *
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rohan Kulkarni"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                    Mobile / WhatsApp Number *
                    <input
                      type="tel"
                      required
                      placeholder="+91 98..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                  Destination or Bus / Urbania Type *
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ujjain Yatra, 17-Seater AC Urbania, Pune-Goa..."
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="h-10.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                    Departure Date
                    <input
                      type="date"
                      value={travelDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setTravelDate(e.target.value)}
                      className="h-10.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                    Group Size (Seats)
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={passengers}
                      onChange={(e) => setPassengers(e.target.value)}
                      className="h-10.5 rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 px-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1 text-xs font-semibold text-[#161b22]">
                  Pickup Point &amp; Trip Notes
                  <textarea
                    rows={3}
                    placeholder="Mention Hadapsar / Swargate / Wakad pickup point or special requirements..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="rounded-xl border border-[#dfd6c7] bg-[#faf7f2]/70 p-3.5 text-sm font-normal text-[#161b22] outline-none focus:border-[#06214c] focus:bg-white"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="h-11 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Send className="h-4 w-4 text-[#f5b700]" />
                    <span>Submit Enquiry</span>
                  </button>

                  <a
                    href={buildWhatsAppUrl(whatsappText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <WhatsAppIcon className="h-4.5 w-4.5" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </form>
            )}

            <div className="pt-2 border-t border-[#efe7da] flex flex-wrap items-center gap-3 text-[11.5px] text-[#5a6270]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#c58800]" />
                Zero Hidden Charges
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#c58800]" />
                Quick Booking Response
              </span>
            </div>
          </motion.div>

          {/* Right Column: Official Numbers & Google Location Map */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.12 }}
            className="lg:col-span-6 flex flex-col gap-4"
          >
            {/* Direct Contact Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RADHA_BRAND.contacts.map((contact) => (
                <a
                  key={contact.id}
                  href={`tel:+${contact.raw}`}
                  className="group rounded-2xl border border-[#dfd6c7] bg-white p-4 shadow-2xs flex items-center gap-3 transition-all hover:border-[#06214c]"
                >
                  <span className="h-10 w-10 rounded-xl bg-[#fef7dc] text-[#c58800] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#06214c] group-hover:text-[#f5b700]">
                    <Phone className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#5a6270]">
                      {contact.label}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-semibold text-[#161b22] truncate">
                      {contact.display}
                    </p>
                  </div>
                </a>
              ))}

              <a
                href={`mailto:${RADHA_BRAND.email}`}
                className="group rounded-2xl border border-[#dfd6c7] bg-white p-4 shadow-2xs flex items-center gap-3 transition-all hover:border-[#06214c]"
              >
                <span className="h-10 w-10 rounded-xl bg-[#fef7dc] text-[#c58800] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#06214c] group-hover:text-[#f5b700]">
                  <Mail className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#5a6270]">
                    Office Email
                  </p>
                  <p className="mt-0.5 font-display text-sm sm:text-base font-semibold text-[#161b22] truncate">
                    {RADHA_BRAND.email}
                  </p>
                </div>
              </a>
            </div>

            {/* Navy Office Address + Interactive Map Card */}
            <div className="rounded-2xl border border-[#183b66] bg-gradient-to-br from-[#06214c] to-[#0f345d] p-4 sm:p-5 text-white flex flex-col gap-3.5 shadow-[0_14px_34px_rgba(6,33,76,0.18)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="h-5 w-5 shrink-0 text-white" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#f5b700]">
                      Office Address
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white leading-snug">
                      {RADHA_BRAND.address}
                    </p>
                  </div>
                </div>

                <a
                  href={GOOGLE_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/12 hover:bg-white/20 px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors"
                >
                  View Map
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#f5b700]" />
                </a>
              </div>

              <div className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-white/15 bg-[#07182e]">
                <iframe
                  title="Radha Travel Hadapsar Pune Location Map"
                  src="https://maps.google.com/maps?q=18.51945,73.9795863&z=16&output=embed"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0"
                  allowFullScreen
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
