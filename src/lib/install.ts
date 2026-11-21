import { useEffect, useState } from "react";

// Chrome and Edge fire beforeinstallprompt once, often before React mounts,
// so it is captured at module load and shared with any component that asks.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
}

function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isAndroid() {
  return /Android/.test(navigator.userAgent);
}

export type InstallMode = "hidden" | "prompt" | "ios" | "android";

function currentMode(): InstallMode {
  if (installed || isStandalone()) return "hidden";
  if (deferred) return "prompt";
  if (isIOS()) return "ios";
  if (isAndroid()) return "android";
  return "hidden";
}

export function useInstall() {
  // Start hidden so the server render and first client render match.
  const [mode, setMode] = useState<InstallMode>("hidden");
  useEffect(() => {
    const update = () => setMode(currentMode());
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  async function promptInstall() {
    const e = deferred;
    if (!e) return false;
    deferred = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome === "accepted") installed = true;
    notify();
    return true;
  }

  return { mode, promptInstall };
}
