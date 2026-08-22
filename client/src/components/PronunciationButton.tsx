import { useEffect, useState } from "react";

type PronunciationButtonProps = {
  word: string;
  className?: string;
};

export function PronunciationButton({ word, className = "" }: PronunciationButtonProps) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  const speak = () => {
    if (!supported) {
      setMessage("Audio pronunciation is unavailable in this browser. A parent can read the word aloud.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = 0.78;
    utterance.pitch = 1;
    utterance.onstart = () => { setSpeaking(true); setMessage(`Playing ${word}.`); };
    utterance.onend = () => { setSpeaking(false); setMessage(""); };
    utterance.onerror = () => { setSpeaking(false); setMessage("Audio pronunciation could not play. A parent can read the word aloud."); };
    window.speechSynthesis.speak(utterance);
  };

  return <div className={`mt-4 ${className}`}>
    <button type="button" onClick={speak} aria-pressed={speaking} aria-label={`Hear the pronunciation of ${word}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-purple-200 bg-purple-50 px-4 py-3 font-black text-purple-800 transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600">
      <span aria-hidden="true" className="text-xl">{speaking ? "🔊" : "🔈"}</span>
      {speaking ? "Playing model…" : "Hear the word"}
    </button>
    <p aria-live="polite" className="mx-auto mt-2 max-w-sm text-xs font-semibold text-gray-500">{message || "Plays locally in this browser; nothing is recorded or uploaded."}</p>
  </div>;
}
