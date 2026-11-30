import React, { useState, useEffect } from "react";
import { Download, X, Check } from "lucide-react";

// Global cache for prompt so it survives re-renders & early events
let deferredPromptGlobal = typeof window !== "undefined" ? (window.deferredPwaPrompt || null) : null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  if (window.deferredPwaPrompt) {
    deferredPromptGlobal = window.deferredPwaPrompt;
  }

  window.addEventListener("pwa-prompt-ready", () => {
    if (window.deferredPwaPrompt) {
      deferredPromptGlobal = window.deferredPwaPrompt;
      notifyListeners();
    }
  });

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPromptGlobal = e;
    window.deferredPwaPrompt = e;
    notifyListeners();
  });

  window.addEventListener("appinstalled", () => {
    deferredPromptGlobal = null;
    if (window.deferredPwaPrompt) window.deferredPwaPrompt = null;
    notifyListeners();
  });
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    listeners.add(onChange);
    return () => listeners.delete(onChange);
  }, []);

  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true);

  const isInstallable = !isStandalone;

  const directInstall = async () => {
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3500);

    const promptEvent = deferredPromptGlobal || (typeof window !== "undefined" ? window.deferredPwaPrompt : null);

    // 1. If native PWA install prompt is supported and ready, trigger it
    if (promptEvent) {
      try {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === "accepted") {
          deferredPromptGlobal = null;
          if (typeof window !== "undefined") window.deferredPwaPrompt = null;
          notifyListeners();
          return;
        }
      } catch (err) {
        console.warn("Native PWA prompt error, falling back to direct shortcut download:", err);
      }
    }

    // 2. Direct 1-Click File Download: GateWay App desktop shortcut
    try {
      const currentOrigin = typeof window !== "undefined" ? window.location.origin : "https://gateway.iitrpr-portal.workers.dev";
      const shortcutContent = `[InternetShortcut]\r\nURL=${currentOrigin}/\r\nIconIndex=0\r\nIconFile=${currentOrigin}/favicon.svg\r\n`;
      const blob = new Blob([shortcutContent], { type: "application/internet-shortcut;charset=utf-8" });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = "GateWay-Campus-App.url";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("1-Click download error:", err);
    }
  };

  return {
    isInstallable,
    isInstalled: isStandalone,
    hasNativePrompt: Boolean(deferredPromptGlobal || (typeof window !== "undefined" && window.deferredPwaPrompt)),
    directInstall,
    downloadSuccess,
  };
}

export default function InstallPrompt() {
  const { isInstallable, directInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(false);

  if (!isInstallable || dismissed) return null;

  return (
    <aside
      aria-label="App installation notification"
      className="fixed bottom-3 right-3 left-3 sm:left-auto sm:bottom-6 sm:right-6 sm:w-96 bg-white border border-sky-200 rounded-2xl shadow-2xl p-3 sm:p-4 z-[60] flex items-center justify-between space-x-3 transition-all"
    >
      <div className="flex items-center space-x-2.5 sm:space-x-3">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
          <Download className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">Install GateWay App</h4>
          <p className="text-[11px] sm:text-xs text-slate-500">1-Click direct install for PC & Android.</p>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        <button
          onClick={directInstall}
          className="px-3 sm:px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer"
        >
          Download
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 sm:p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
