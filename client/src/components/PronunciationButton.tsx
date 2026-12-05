import { useEffect, useState } from "react";

type PronunciationButtonProps = {
  word: string;
  contentType?: "word" | "phrase" | "sentence";
  className?: string;
};

export function PronunciationButton({ word, contentType = "word", className = "" }: PronunciationButtonProps) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState<"normal" | "slow" | null>(null);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const spokenWords = word.trim().split(/\s+/).filter(Boolean);

  const wordIndexAtCharacter = (charIndex: number) => {
    let cursor = 0;
    const index = spokenWords.findIndex((spokenWord) => {
      const start = cursor;
      cursor += spokenWord.length + 1;
      return charIndex >= start && charIndex < cursor;
    });
    return index >= 0 ? index : Math.max(0, spokenWords.length - 1);
  };

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  const speak = (playbackSpeed: "normal" | "slow") => {
    if (!supported) {
      setMessage("Audio pronunciation is unavailable in this browser. A parent can read the word aloud.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = playbackSpeed === "slow" ? 0.5 : 0.78;
    utterance.pitch = 1;
    utterance.onstart = () => { setSpeaking(true); setSpeed(playbackSpeed); setActiveWordIndex(0); setMessage(playbackSpeed === "slow" ? `Playing ${word} slowly.` : `Playing ${word}.`); };
    utterance.onboundary = (event) => {
      if (typeof event.charIndex === "number") setActiveWordIndex(wordIndexAtCharacter(event.charIndex));
    };
    utterance.onend = () => { setSpeaking(false); setSpeed(null); setActiveWordIndex(null); setMessage(""); };
    utterance.onerror = () => { setSpeaking(false); setSpeed(null); setActiveWordIndex(null); setMessage("Audio pronunciation could not play. A parent can read the word aloud."); };
    window.speechSynthesis.speak(utterance);
  };

  return <div className={`mt-4 ${className}`}>
    <div role="group" aria-label={`Words in ${contentType} pronunciation`} className="mx-auto mb-3 flex max-w-sm flex-wrap justify-center gap-1.5">
      {spokenWords.map((spokenWord, index) => (
        <span key={`${spokenWord}-${index}`} aria-current={speaking && activeWordIndex === index ? "true" : undefined} className={`rounded-lg px-2 py-1 text-sm font-black transition-colors duration-150 ${speaking && activeWordIndex === index ? "bg-amber-300 text-amber-950 shadow-sm ring-2 ring-amber-500" : "bg-white/70 text-slate-600"}`}>
          {spokenWord}
        </span>
      ))}
    </div>
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" onClick={() => speak("normal")} aria-pressed={speaking && speed === "normal"} aria-label={`Hear the pronunciation of ${word}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-purple-200 bg-purple-50 px-4 py-3 font-black text-purple-800 transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600">
        <span aria-hidden="true" className="text-xl">{speaking && speed === "normal" ? "🔊" : "🔈"}</span>
        {speaking && speed === "normal" ? "Playing model…" : `Hear the ${contentType}`}
      </button>
      <button type="button" onClick={() => speak("slow")} aria-pressed={speaking && speed === "slow"} aria-label={`Hear ${word} slowly, syllable by syllable`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-blue-200 bg-blue-50 px-4 py-3 font-black text-blue-800 transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        <span aria-hidden="true" className="text-xl">🐢</span>
        {speaking && speed === "slow" ? "Playing slowly…" : "Hear slowly"}
      </button>
    </div>
    <p aria-live="polite" className="sr-only">{speaking && activeWordIndex !== null ? `Speaking word ${activeWordIndex + 1} of ${spokenWords.length}: ${spokenWords[activeWordIndex]}` : ""}</p>
    <p aria-live="polite" className="mx-auto mt-2 max-w-sm text-xs font-semibold text-gray-500">{message || "Choose Hear slowly to make the model easier to follow. The spoken word is highlighted when your browser provides word timing. Plays locally; nothing is recorded or uploaded."}</p>
  </div>;
}
