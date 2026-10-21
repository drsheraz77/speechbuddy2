import { trackEvent } from "@/lib/analytics";
import { useEffect, useState } from "react";

export function OfflineStatus({ surface }: { surface: string }) {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    const update = () => {
      const nextOffline = !navigator.onLine;
      setOffline(nextOffline);
      if (nextOffline) trackEvent("offline_learning_entry", { surface });
    };
    if (!navigator.onLine) trackEvent("offline_learning_entry", { surface });
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, [surface]);

  return <div role="status" className={`mb-4 rounded-2xl border p-3 text-xs font-bold ${offline ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-sky-100 bg-sky-50 text-sky-900"}`}><span aria-hidden="true">{offline ? "✓" : "●"}</span> {offline ? `Offline mode: ${surface} is available on this device. No recording is uploaded from this learning page.` : `Online: ${surface} is ready. Practice data stays local unless you explicitly choose a parent-authorized feature.`}</div>;
}
