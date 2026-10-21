import { WORD_PATH_LEVELS, THEMED_CONTENT_PACKS, levelText, nextWordPathLevel, wordPathCompletionKey, type ThemedContentPack, type WordPathLevel } from "@/data/wordPaths";
import { OfflineStatus } from "@/components/OfflineStatus";
import { trackEvent } from "@/lib/analytics";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const STORAGE_KEY = "speechbuddy_word_path_progress_v1";
type ProgressState = Record<string, boolean>;

function readProgress(): ProgressState {
  if (typeof window === "undefined") return {};
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return value && typeof value === "object" ? value as ProgressState : {};
  } catch { return {}; }
}

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export default function WordPaths() {
  const [packId, setPackId] = useState(THEMED_CONTENT_PACKS[0]!.id);
  const [level, setLevel] = useState<WordPathLevel>("words");
  const [progress, setProgress] = useState<ProgressState>(readProgress);
  const [repeated, setRepeated] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<string | null>(null);
  const pack = useMemo(() => THEMED_CONTENT_PACKS.find((item) => item.id === packId) ?? THEMED_CONTENT_PACKS[0]!, [packId]);
  const completedCount = pack.items.filter((item) => progress[wordPathCompletionKey(pack.id, level, item.id)]).length;
  const allComplete = completedCount === pack.items.length;

  useEffect(() => { document.title = `${pack.title} | Word Path | SpeechBuddy`; }, [pack.title]);

  const choosePack = (nextPack: ThemedContentPack) => {
    setPackId(nextPack.id); setLevel("words"); setMessage(null); setRepeated({});
    trackEvent("word_path_pack_start", { pack_id: nextPack.id });
  };

  const markComplete = (itemId: string) => {
    const key = wordPathCompletionKey(pack.id, level, itemId);
    const next = { ...progress, [key]: true };
    setProgress(next); window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setMessage("Nice talking! This practice card is complete.");
    trackEvent("word_path_item_complete", { pack_id: pack.id, level, item_id: itemId });
  };

  const markRepeated = (itemId: string) => {
    setRepeated((current) => ({ ...current, [itemId]: true }));
    setMessage("Great repeating! You can practise it again or mark the card complete.");
    trackEvent("word_path_item_repeated", { pack_id: pack.id, level, item_id: itemId });
  };

  const advanceLevel = () => {
    const nextLevel = nextWordPathLevel(level);
    if (!nextLevel) { setMessage("You explored all three levels in this pack. Great job!"); return; }
    setLevel(nextLevel); setMessage(null); setRepeated({});
    trackEvent("word_path_level_complete", { pack_id: pack.id, level, next_level: nextLevel });
  };

  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16"><header className="sticky top-0 z-10 border-b border-purple-100 bg-white/90 backdrop-blur-sm"><div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3"><Link href="/" className="text-xl font-black text-purple-600" aria-label="Back to home">←</Link><div><p className="text-xs font-black uppercase tracking-widest text-purple-500">Words · phrases · sentences</p><h1 className="text-xl font-black text-gray-800">🧩 Word Path</h1></div><span className="ml-auto rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-700">{completedCount}/{pack.items.length} here</span></div></header><main className="mx-auto max-w-5xl px-4 py-7"><OfflineStatus surface="Word Path" />
    <section className="mb-6 rounded-[2rem] bg-gradient-to-r from-violet-600 to-fuchsia-600 p-6 text-white shadow-lg"><p className="text-xs font-black uppercase tracking-widest text-violet-200">Themed content packs</p><h2 className="mt-1 text-3xl font-black">Build ideas one step at a time.</h2><p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-violet-100">Start with a word, grow it into a phrase, and then use it in a sentence. Parents can stay on one level or move forward when the activity feels comfortable.</p></section>
    <section className="mb-6"><h2 className="mb-3 text-lg font-black text-gray-800">Choose a theme</h2><div className="grid gap-3 md:grid-cols-3">{THEMED_CONTENT_PACKS.map((item) => <button type="button" key={item.id} onClick={() => choosePack(item)} aria-pressed={item.id === pack.id} className={`rounded-3xl bg-gradient-to-br ${item.color} p-4 text-left text-white shadow-sm transition active:scale-[0.98] ${item.id === pack.id ? "ring-4 ring-purple-300 ring-offset-2" : "opacity-85"}`}><span className="text-4xl" aria-hidden="true">{item.emoji}</span><h3 className="mt-2 text-lg font-black">{item.title}</h3><p className="mt-1 text-xs font-semibold text-white/85">{item.subtitle}</p></button>)}</div></section>
    <section className="rounded-[2rem] border border-purple-100 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-purple-500">{pack.emoji} {pack.title}</p><h2 className="mt-1 text-2xl font-black text-gray-800">Choose a practice level</h2></div><p className="text-sm font-black text-purple-700">{completedCount}/{pack.items.length} complete</p></div><div className="mt-5 grid gap-2 sm:grid-cols-3">{WORD_PATH_LEVELS.map((item, index) => <button type="button" key={item.id} onClick={() => { setLevel(item.id); setMessage(null); setRepeated({}); }} aria-pressed={level === item.id} className={`rounded-2xl border-2 p-3 text-left ${level === item.id ? "border-purple-600 bg-purple-50" : "border-purple-100 bg-white"}`}><span className="text-xs font-black uppercase tracking-widest text-purple-500">Step {index + 1}</span><p className="font-black text-gray-800">{item.label}</p><p className="mt-1 text-xs font-semibold text-gray-500">{item.description}</p></button>)}</div><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{pack.items.map((item, index) => { const complete = Boolean(progress[wordPathCompletionKey(pack.id, level, item.id)]); const hasRepeated = Boolean(repeated[item.id]); const text = levelText(item, level); return <motion.article key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className={`rounded-3xl border p-4 ${complete ? "border-green-200 bg-green-50" : "border-purple-100 bg-purple-50/50"}`}><p className="text-5xl text-center" role="img" aria-label={`${item.word} picture`}>{item.emoji}</p><p className="mt-3 text-center text-lg font-black text-gray-800">{text}</p><p className="mt-2 min-h-10 text-center text-xs font-semibold leading-5 text-gray-600">{item.hint}</p><button type="button" onClick={() => speak(text)} className="mt-3 w-full rounded-xl bg-white px-3 py-2 text-sm font-black text-purple-700">🔊 Hear it</button><button type="button" onClick={() => markRepeated(item.id)} aria-pressed={hasRepeated} className={`mt-2 w-full rounded-xl px-3 py-2 text-sm font-black ${hasRepeated ? "bg-amber-100 text-amber-900" : "border border-amber-300 bg-white text-amber-800"}`}>{hasRepeated ? "✓ I repeated it" : "I repeated it"}</button><button type="button" onClick={() => markComplete(item.id)} disabled={complete} className={`mt-2 w-full rounded-xl px-3 py-2 text-sm font-black ${complete ? "bg-green-200 text-green-800" : "bg-purple-600 text-white"}`}>{complete ? "✓ Done" : "Mark practice complete"}</button></motion.article>; })}</div>{message && <p role="status" className="mt-5 rounded-2xl bg-green-50 p-4 text-center text-sm font-black text-green-800">{message}</p>}{allComplete && <button type="button" onClick={advanceLevel} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white">{nextWordPathLevel(level) ? `Continue to ${nextWordPathLevel(level)} →` : "Finish pack ⭐"}</button>}</section><p className="mt-5 rounded-2xl bg-white p-4 text-center text-xs leading-5 text-gray-500">Completion means a practice card was explored. It is not a pronunciation score, diagnosis, or measure of speech ability.</p></main></div>;
}
