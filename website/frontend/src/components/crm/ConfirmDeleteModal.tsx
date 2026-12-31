import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Reusable re-confirmation dialog shown before destructive delete or reset actions in CRM.
 */
export function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = "Yes, Delete",
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        onClick={onCancel}
        className="fixed inset-0 bg-[#06214c]/45 backdrop-blur-[2px]"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-desc"
        className="relative z-10 w-full max-w-sm rounded-2xl border border-[#dfd6c7] bg-white p-5 shadow-2xl flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="h-10 w-10 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="confirm-delete-title"
                className="font-display text-base font-bold text-[#06214c]"
              >
                {title}
              </h3>
              <p
                id="confirm-delete-desc"
                className="mt-1 text-xs text-[#5a6270] leading-relaxed"
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel deletion"
            className="h-7 w-7 rounded-full hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#efe7da]">
          <button
            type="button"
            onClick={onCancel}
            className="h-9.5 px-4 rounded-xl border border-[#dfd6c7] bg-white hover:border-[#06214c] text-xs font-semibold text-[#06214c] cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-2xs"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
