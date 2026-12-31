import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface PreloaderProps {
  onComplete?: () => void;
}

const TOTAL_HOLD_MS = 1850;

/**
 * Full-screen choreographed brand preloader matching the 4-stage reveal:
 * 1. Glowing comet draws the aerodynamic bus roof -> bus silhouette illuminates
 * 2. Light-blade sweeps across "RADHA"
 * 3. Golden light-blade sweeps across "TRAVEL" + "TRAVEL WITH AKSHAY" fades in
 * 4. Diagonal specular sheen glides across the completed logo before reveal
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const duration = prefersReduced ? 350 : TOTAL_HOLD_MS;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  const handleDismiss = () => {
    setVisible(false);
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading Radha Travel"
          onClick={handleDismiss}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReduced ? 1 : 1.02 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, #0f3675 0%, #06214c 52%, #03122c 100%)",
          }}
        >
          {/* Ambient soft radial aura */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 0.55, 0.35], scale: [0.7, 1.08, 1] }}
            transition={{ duration: 1.8, ease: "easeOut" }}
            className="pointer-events-none absolute h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full bg-[#3b82f6]/18 blur-3xl"
          />

          {/* Stacked Logo Animation Stage */}
          <div className="relative w-[240px] sm:w-[320px] aspect-[800/678]">
            {/* Stage 1A: Glowing Comet Drawing the Bus Silhouette Curve (0.00s -> 0.55s) */}
            {!prefersReduced && (
              <svg
                viewBox="0 0 800 678"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                fill="none"
              >
                <defs>
                  <filter
                    id="comet-glow"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Primary aerodynamic roof & nose trace */}
                <motion.path
                  d="M 88 242 C 250 112 465 20 658 46 C 724 56 742 96 742 142"
                  stroke="#ffffff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  filter="url(#comet-glow)"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: [0, 1, 1],
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    duration: 0.56,
                    times: [0, 0.62, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />

                {/* Secondary sleek lower body swoosh */}
                <motion.path
                  d="M 164 202 C 330 130 485 110 582 224"
                  stroke="#fde047"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  filter="url(#comet-glow)"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: [0, 1, 1],
                    opacity: [0, 0.9, 0],
                  }}
                  transition={{
                    duration: 0.5,
                    delay: 0.08,
                    times: [0, 0.6, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </svg>
            )}

            {/* Stage 1B: White Bus Emblem Band (0% -> 38.2%) */}
            <motion.img
              src="/images/loader-logo.webp"
              alt=""
              aria-hidden="true"
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : {
                      clipPath: "inset(0% 100% 61.8% 0%)",
                      opacity: 0.2,
                      filter: "brightness(1.3)",
                    }
              }
              animate={{
                clipPath: "inset(0% 0% 61.8% 0%)",
                opacity: 1,
                filter: "brightness(1)",
              }}
              transition={{
                duration: prefersReduced ? 0.18 : 0.42,
                delay: prefersReduced ? 0 : 0.16,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 h-full w-full object-contain"
            />

            {/* Stage 2: "RADHA" Band (38.2% -> 61.54%) + White Light-Blade Wipe */}
            <motion.img
              src="/images/loader-logo.webp"
              alt=""
              aria-hidden="true"
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : {
                      clipPath: "inset(38.2% 100% 38.46% 0%)",
                      opacity: 0,
                    }
              }
              animate={{
                clipPath: "inset(38.2% 0% 38.46% 0%)",
                opacity: 1,
              }}
              transition={{
                duration: prefersReduced ? 0.18 : 0.36,
                delay: prefersReduced ? 0 : 0.5,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 h-full w-full object-contain"
            />

            {!prefersReduced && (
              <motion.div
                aria-hidden="true"
                initial={{ left: "0%", opacity: 0 }}
                animate={{
                  left: ["0%", "94%"],
                  opacity: [0, 1, 0.95, 0],
                }}
                transition={{
                  duration: 0.38,
                  delay: 0.48,
                  times: [0, 0.18, 0.8, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute top-[38%] h-[23%] w-8 -skew-x-12 bg-gradient-to-r from-transparent via-white/90 to-transparent blur-[2px]"
              />
            )}

            {/* Spark cue before TRAVEL gold wipe */}
            {!prefersReduced && (
              <motion.div
                aria-hidden="true"
                initial={{ left: "6%", opacity: 0, scaleX: 0.4 }}
                animate={{
                  left: ["6%", "38%"],
                  opacity: [0, 1, 0],
                  scaleX: [0.4, 1.3, 0.6],
                }}
                transition={{
                  duration: 0.28,
                  delay: 0.78,
                  ease: "easeOut",
                }}
                className="pointer-events-none absolute top-[61%] h-[3px] w-14 rounded-full bg-gradient-to-r from-transparent via-[#f5b700] to-white shadow-[0_0_12px_#f5b700]"
              />
            )}

            {/* Stage 3A: Golden "TRAVEL" Band (61.54% -> 82.82%) + Gold Light-Blade Wipe */}
            <motion.img
              src="/images/loader-logo.webp"
              alt=""
              aria-hidden="true"
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : {
                      clipPath: "inset(61.54% 100% 17.18% 0%)",
                      opacity: 0,
                    }
              }
              animate={{
                clipPath: "inset(61.54% 0% 17.18% 0%)",
                opacity: 1,
              }}
              transition={{
                duration: prefersReduced ? 0.18 : 0.36,
                delay: prefersReduced ? 0 : 0.84,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 h-full w-full object-contain"
            />

            {!prefersReduced && (
              <motion.div
                aria-hidden="true"
                initial={{ left: "2%", opacity: 0 }}
                animate={{
                  left: ["2%", "94%"],
                  opacity: [0, 1, 0.95, 0],
                }}
                transition={{
                  duration: 0.38,
                  delay: 0.82,
                  times: [0, 0.18, 0.8, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute top-[61%] h-[21%] w-9 -skew-x-12 bg-gradient-to-r from-transparent via-[#fde047] to-transparent blur-[2px]"
              />
            )}

            {/* Stage 3B: "TRAVEL WITH AKSHAY" Subtitle Band (82.82% -> 100%) */}
            <motion.img
              src="/images/loader-logo.webp"
              alt="Radha Travel — Travel With Akshay"
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : {
                      clipPath: "inset(82.82% 100% 0% 0%)",
                      opacity: 0,
                    }
              }
              animate={{
                clipPath: "inset(82.82% 0% 0% 0%)",
                opacity: 1,
              }}
              transition={{
                duration: prefersReduced ? 0.15 : 0.3,
                delay: prefersReduced ? 0 : 1.14,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 h-full w-full object-contain"
            />

            {/* Stage 4: Diagonal Light Sheen Across Full Stacked Logo (1.74s -> 2.18s) */}
            {!prefersReduced && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <motion.div
                  initial={{ x: "-140%", opacity: 0 }}
                  animate={{ x: "160%", opacity: [0, 0.85, 0.85, 0] }}
                  transition={{
                    duration: 0.42,
                    delay: 1.38,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="h-full w-1/3 -skew-x-25 bg-gradient-to-r from-transparent via-white/35 to-transparent blur-sm"
                />
              </div>
            )}
          </div>

          {/* Minimal Bottom Loading Hairline */}
          <div className="mt-7 w-36 sm:w-44 h-[3px] rounded-full bg-white/12 overflow-hidden">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{
                duration: prefersReduced ? 0.25 : 1.75,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full rounded-full bg-gradient-to-r from-[#f5b700] via-[#fde047] to-[#f5b700]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
