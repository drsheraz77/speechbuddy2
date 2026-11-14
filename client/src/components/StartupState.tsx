import { useEffect, useState } from "react";

export default function StartupState({ stalled = false }: { stalled?: boolean }) {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-purple-100 via-pink-50 to-white p-6" role="status" aria-live="polite">
      <section className="w-full max-w-md rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-md">
        <p className="text-5xl" aria-hidden="true">🦉</p>
        <h1 className="mt-4 text-2xl font-black text-gray-900">{stalled ? "SpeechBuddy needs a little help" : "SpeechBuddy is getting ready"}</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">{offline ? "You are offline. You can still open saved local practice pages once the app shell is available." : stalled ? "The app shell has taken longer than expected. Try again, or open the exercise library without waiting for sign-in." : "This usually takes a moment. Your local practice data stays on this device."}</p>
        <div className="mx-auto mt-5 h-2 w-40 overflow-hidden rounded-full bg-purple-100" aria-hidden="true"><div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-purple-500 to-pink-500" /></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => window.location.reload()} className="min-h-12 rounded-2xl bg-purple-600 px-4 py-3 font-black text-white transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700">Try again</button>
          <a href="/exercises" className="flex min-h-12 items-center justify-center rounded-2xl border border-purple-200 bg-white px-4 py-3 font-black text-purple-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700">Open exercises</a>
        </div>
        <p className="mt-5 text-xs leading-5 text-gray-500">If this screen remains for more than a few seconds, check your connection and try again.</p>
      </section>
    </main>
  );
}
