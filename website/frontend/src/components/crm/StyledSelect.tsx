import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface StyledSelectOption {
  value: string;
  label: string;
  dotClass?: string;
}

interface StyledSelectProps {
  value: string;
  options: StyledSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  icon?: ReactNode;
  triggerClassName?: string;
  menuAlign?: "left" | "right";
  menuClassName?: string;
  fullWidth?: boolean;
}

/**
 * Custom rounded floating dropdown replacing raw browser native <select> popups.
 */
export function StyledSelect({
  value,
  options,
  onChange,
  disabled = false,
  ariaLabel,
  icon,
  triggerClassName = "",
  menuAlign = "left",
  menuClassName = "",
  fullWidth = true,
}: StyledSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const currentOption =
    options.find((o) => o.value === value) ?? {
      value,
      label: value,
    };

  return (
    <div
      ref={rootRef}
      className={`relative inline-block ${fullWidth ? "w-full" : "w-auto"}`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`${fullWidth ? "w-full" : "w-auto"} flex items-center justify-between gap-2 text-left transition-all ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        } ${triggerClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          {currentOption.dotClass && (
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${currentOption.dotClass}`}
            />
          )}
          <span className="truncate">{currentOption.label}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full mt-1.5 z-50 min-w-[210px] max-h-60 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_14px_34px_rgba(6,33,76,0.16)] flex flex-col gap-0.5 ${
            menuAlign === "right" ? "right-0" : "left-0"
          } ${menuClassName}`}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full rounded-xl px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#fef7dc] text-[#06214c]"
                    : "text-[#06214c] hover:bg-[#f4f7fb]"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {opt.dotClass && (
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${opt.dotClass}`}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {selected && (
                  <Check className="h-3.5 w-3.5 text-[#c58800] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
