import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";

export const ANDROID_APP_RELEASE = {
  version: "1.6.0",
  versionCode: 8,
  playUrl: "https://play.google.com/store/apps/details?id=com.driris.babblybloom",
};

const SEEN_VERSION_KEY = "speechbuddy_android_release_seen_v1";

function SpeechBuddyAppIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11 rounded-2xl shadow-sm" role="img" aria-label="SpeechBuddy app icon">
      <defs>
        <linearGradient id="speechbuddy-icon-gradient" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#speechbuddy-icon-gradient)" />
      <circle cx="24" cy="25" r="13" fill="#fbbf24" />
      <path d="M12 18 16 9l7 7M36 18l-4-9-7 7" fill="#f59e0b" />
      <circle cx="19" cy="24" r="2.5" fill="#3b176d" />
      <circle cx="29" cy="24" r="2.5" fill="#3b176d" />
      <path d="m21 30 3-3 3 3-3 3z" fill="#f97316" />
      <path d="M17 36c4 3 10 3 14 0" fill="none" stroke="#3b176d" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function readSeenVersion() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SEEN_VERSION_KEY);
  } catch {
    return null;
  }
}

export default function AppDownloadBanner() {
  const [showNotice, setShowNotice] = useState(() => readSeenVersion() !== ANDROID_APP_RELEASE.version);

  useEffect(() => {
    if (!showNotice) return;
    trackEvent("android_release_notice_view", {
      app_version: ANDROID_APP_RELEASE.version,
      app_version_code: ANDROID_APP_RELEASE.versionCode,
    });
  }, [showNotice]);

  const dismissNotice = () => {
    try {
      window.localStorage.setItem(SEEN_VERSION_KEY, ANDROID_APP_RELEASE.version);
    } catch {
      // The notice remains dismissible even when storage is unavailable.
    }
    setShowNotice(false);
    trackEvent("android_release_notice_dismiss", { app_version: ANDROID_APP_RELEASE.version });
  };

  return (
    <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-md" aria-labelledby="android-app-title">
      <div className="flex items-start gap-3">
        <div className="shrink-0" aria-hidden="true"><SpeechBuddyAppIcon /></div>
        <div className="min-w-0 flex-1">
          <h2 id="android-app-title" className="text-lg font-black text-gray-800">Take SpeechBuddy with you</h2>
          <p className="mt-1 text-sm text-gray-600">
            Get the native Android app from Google Play for microphone practice, games, and local progress.
          </p>
          <p className="mt-2 text-xs font-semibold text-purple-700">
            Latest Android version: {ANDROID_APP_RELEASE.version} (code {ANDROID_APP_RELEASE.versionCode})
          </p>
          <a
            href={ANDROID_APP_RELEASE.playUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("android_app_download_click", { app_version: ANDROID_APP_RELEASE.version })}
            className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-3 text-sm font-black text-white shadow-sm transition-transform active:scale-95"
          >
            Get the Android app on Google Play
          </a>
          <p className="mt-2 text-xs text-gray-500">
            Google Play checks for app updates. The website cannot read the version installed on your device.
          </p>
        </div>
      </div>

      {showNotice && (
        <div className="app-update-slide-in mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3" role="status" aria-live="polite">
          <p className="text-sm font-bold text-amber-900">New Android release available</p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            Open Google Play to install or update to version {ANDROID_APP_RELEASE.version}. Future app releases will appear here when this version number is updated.
          </p>
          <div className="mt-3 flex gap-2">
            <a
              href={ANDROID_APP_RELEASE.playUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("android_update_click", { app_version: ANDROID_APP_RELEASE.version })}
              className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-black text-white"
            >
              Check Google Play
            </a>
            <button type="button" onClick={dismissNotice} className="rounded-xl border border-amber-300 px-3 py-2 text-xs font-bold text-amber-900">
              Not now
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
