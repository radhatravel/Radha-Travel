import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function initPwaInstallTracking(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notifyListeners();
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal if SW registration fails
    });
  }
}

export function usePwaInstall() {
  const [hasPrompt, setHasPrompt] = useState<boolean>(() =>
    Boolean(deferredPrompt)
  );
  const [installed, setInstalled] = useState<boolean>(isRunningStandalone);

  useEffect(() => {
    initPwaInstallTracking();
    const sync = () => {
      setHasPrompt(Boolean(deferredPrompt));
      setInstalled(isRunningStandalone());
    };
    listeners.add(sync);
    sync();

    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener?.("change", sync);
    return () => {
      listeners.delete(sync);
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  const promptInstall = async (): Promise<
    "accepted" | "dismissed" | "manual"
  > => {
    if (!deferredPrompt) {
      return "manual";
    }
    const ev = deferredPrompt;
    deferredPrompt = null;
    notifyListeners();
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      return choice.outcome;
    } catch {
      return "manual";
    }
  };

  return {
    hasNativePrompt: hasPrompt,
    isInstalled: installed,
    isIos: isIosDevice(),
    promptInstall,
  };
}
