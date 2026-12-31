import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, QrCode, X } from "lucide-react";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";

interface ShareBookingQrModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Generates and exports a shareable /book URL and social-media-ready QR code PNG.
 */
export function ShareBookingQrModal({
  open,
  onClose,
}: ShareBookingQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const bookingUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/book`
      : "https://radhatravel.in/book";

  useEffect(() => {
    if (!open) return;
    let active = true;
    void QRCode.toDataURL(bookingUrl, {
      width: 560,
      margin: 2,
      color: {
        dark: "#06214c",
        light: "#ffffff",
      },
      errorCorrectionLevel: "H",
    }).then((url) => {
      if (active) setQrDataUrl(url);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, bookingUrl, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadSocialQr = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // White rounded creative card background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top Navy header strip
    ctx.fillStyle = "#06214c";
    ctx.fillRect(0, 0, canvas.width, 132);

    ctx.fillStyle = "#f5b700";
    ctx.font = "bold 40px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RADHA TRAVEL", canvas.width / 2, 66);

    ctx.fillStyle = "#ffffff";
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.fillText("Scan to Book Your Yatra or Group Trip", canvas.width / 2, 106);

    const qrImg = new window.Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 100, 170, 560, 560);

      ctx.fillStyle = "#06214c";
      ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
      ctx.fillText("13 & 17 Seater AC Urbania · Sleeper & Mono Bus", canvas.width / 2, 775);

      ctx.fillStyle = "#64748b";
      ctx.font = "500 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(bookingUrl, canvas.width / 2, 818);

      ctx.fillStyle = "#c58800";
      ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
      ctx.fillText("Call / WhatsApp: +91 90110 58046 · Hadapsar, Pune", canvas.width / 2, 860);

      const link = document.createElement("a");
      link.download = "radha-travel-booking-qr.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src = qrDataUrl;
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Book your trip easily with Radha Travel Pune! Fill out our quick booking form here:\n${bookingUrl}`
  )}`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#06214c]/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share Booking Form Link and QR Code"
        className="relative z-10 w-full max-w-sm rounded-[24px] bg-white border border-slate-100 p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#06214c]">
              <QrCode className="h-3 w-3 text-[#c58800]" />
              Social &amp; WhatsApp Booking
            </span>
            <h3 className="mt-1.5 font-display text-lg font-bold text-[#06214c]">
              Booking Form Link &amp; QR
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-[#06214c] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scannable QR Preview Card */}
        <div className="rounded-2xl bg-[#f4f7fb] p-4 flex flex-col items-center gap-2.5">
          {qrDataUrl ? (
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100">
              <img
                src={qrDataUrl}
                alt="QR code for Radha Travel booking form"
                className="h-44 w-44 object-contain"
              />
            </div>
          ) : (
            <div className="h-48 w-48 rounded-2xl bg-white animate-pulse" />
          )}
          <p className="text-[11px] font-semibold text-[#06214c] text-center">
            Scan QR on Instagram, Facebook or posters to open direct booking
          </p>
        </div>

        {/* Direct Form URL + Copy */}
        <div className="rounded-xl bg-[#f4f7fb] border border-slate-200/80 p-2 pl-3 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[#06214c] truncate">
            {bookingUrl}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="h-8 px-3 rounded-lg bg-[#06214c] hover:bg-[#041633] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#f5b700]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadSocialQr}
            className="h-10 rounded-full bg-[#06214c] hover:bg-[#041633] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#f5b700]" />
            Download QR
          </button>
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
            Send Link
          </a>
        </div>

        <a
          href="/book"
          target="_blank"
          rel="noopener noreferrer"
          className="text-center text-xs font-semibold text-[#06214c] hover:underline inline-flex items-center justify-center gap-1"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#c58800]" />
          Preview Public Booking Form
        </a>
      </div>
    </div>
  );
}
