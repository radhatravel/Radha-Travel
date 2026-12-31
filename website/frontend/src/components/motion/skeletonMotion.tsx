import { AnimatePresence, motion } from "framer-motion";

/**
 * Shared critically-damped and tactile spring presets.
 */
export const SPRING_SETTLE = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.6,
};

export const SPRING_TACTILE = {
  type: "spring" as const,
  bounce: 0.18,
  duration: 0.36,
};

interface SlotLabelBadgeProps {
  visible: boolean;
  text: string;
  variant?: "light" | "solid-accent" | "subtle";
  className?: string;
}

const VARIANT_CLASSES: Record<
  NonNullable<SlotLabelBadgeProps["variant"]>,
  string
> = {
  light:
    "text-slate-600/85 bg-white/60 backdrop-blur-xs px-2.5 py-1 rounded-full",
  "solid-accent": "text-white/95 truncate",
  subtle: "text-slate-500 truncate",
};

/**
 * Animated wireframe slot label badge rendered uniformly across skeleton sections.
 */
export function SlotLabelBadge({
  visible,
  text,
  variant = "light",
  className = "",
}: SlotLabelBadgeProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          initial={{ opacity: 0, scale: 0.9, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 4 }}
          transition={SPRING_TACTILE}
          className={`text-[11px] font-mono uppercase tracking-wider ${VARIANT_CLASSES[variant]} ${className}`}
        >
          {text}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/**
 * Subtle ambient light sweep for blank wireframe surfaces.
 */
export function ShimmerSweep({ delay = 0 }: { delay?: number }) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ x: "-120%" }}
      animate={{ x: "180%" }}
      transition={{
        repeat: Infinity,
        repeatDelay: 4.5,
        duration: 2.2,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
    />
  );
}
