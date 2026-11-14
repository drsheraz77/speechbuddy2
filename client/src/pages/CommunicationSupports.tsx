import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trackEvent } from "@/lib/analytics";
import { getActiveChild, readLocalPracticeState } from "@/lib/localPractice";
import { COMMUNICATION_LEVELS, COMMUNICATION_BOARD_CATEGORIES, CORE_WORD_CATEGORIES, INTEREST_PACKS, SUPPORT_TOOLS, communicationProgressKey, communicationSelectionKey, levelText, phraseText, type CommunicationBoardItem, type CommunicationLevel, type SupportToolId } from "@/data/communicationSupports";
import { OfflineStatus } from "@/components/OfflineStatus";

function speak(text: string) {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}

export default function CommunicationSupports() {
  const childId = getActiveChild(readLocalPracticeState())?.id ?? null;
  const [selectedTool, setSelectedTool] = useState<SupportToolId>("picture-cards");
  const [packId, setPackId] = useState(INTEREST_PACKS[0].id);
  const [level, setLevel] = useState<CommunicationLevel>(() => {
    if (typeof window === "undefined") return "single-words";
    const saved = window.localStorage.getItem(communicationSelectionKey(childId));
    return COMMUNICATION_LEVELS.some((item) => item.id === saved) ? saved as CommunicationLevel : "single-words";
  });
  const [completed, setCompleted] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    return Object.keys(window.localStorage).filter((key) => key.startsWith("speechbuddy_communication:") && key.includes(`:${childId ?? "guest"}:`) && key.endsWith(":done")).map((key) => key);
  });
  const pack = INTEREST_PACKS.find((item) => item.id === packId) ?? INTEREST_PACKS[0];
  const activeTool = SUPPORT_TOOLS.find((item) => item.id === selectedTool) ?? SUPPORT_TOOLS[0];
  const completedForPack = useMemo(() => pack.cards.filter((item) => completed.includes(communicationProgressKey(childId, pack.id, level, item.id) + ":done")).length, [childId, completed, level, pack]);
  const [firstCard, setFirstCard] = useState(pack.cards[0].id);
  const [thenCard, setThenCard] = useState(pack.cards[1].id);
  const [boardCategory, setBoardCategory] = useState("core");
  const [phrase, setPhrase] = useState<CommunicationBoardItem[]>([]);
  const boardItems = CORE_WORD_CATEGORIES.find((category) => category.id === boardCategory)?.items ?? CORE_WORD_CATEGORIES[0].items;

  const choosePack = (nextPack: string) => {
    const next = INTEREST_PACKS.find((item) => item.id === nextPack) ?? INTEREST_PACKS[0];
    setPackId(nextPack);
    setFirstCard(next.cards[0].id);
    setThenCard(next.cards[1]?.id ?? next.cards[0].id);
    trackEvent("communication_pack_selected", { pack_id: nextPack });
  };
  const chooseLevel = (nextLevel: CommunicationLevel) => {
    setLevel(nextLevel);
    if (typeof window !== "undefined") window.localStorage.setItem(communicationSelectionKey(childId), nextLevel);
    trackEvent("communication_level_selected", { level: nextLevel });
  };
  const toggleComplete = (cardId: string) => {
    const key = communicationProgressKey(childId, pack.id, level, cardId) + ":done";
    const next = completed.includes(key) ? completed.filter((item) => item !== key) : [...completed, key];
    setCompleted(next);
    if (typeof window !== "undefined") {
      if (next.includes(key)) window.localStorage.setItem(key, "1"); else window.localStorage.removeItem(key);
    }
    trackEvent("communication_item_completed", { pack_id: pack.id, level, item_id: cardId, completed: next.includes(key) });
  };

  const addBoardWord = (item: CommunicationBoardItem) => {
    const next = [...phrase, item].slice(-6);
    setPhrase(next);
    trackEvent("communication_board_word_selected", { category: item.category, word: item.label });
  };
  const speakPhrase = () => {
    const text = phraseText(phrase);
    if (text) speak(text);
    trackEvent("communication_board_phrase_spoken", { word_count: phrase.length });
  };

  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-14">
    <header className="sticky top-0 z-20 border-b border-purple-100 bg-white/90 backdrop-blur-sm"><div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3"><Link href="/" className="text-xl text-purple-600" aria-label="Back to home">←</Link><div><h1 className="text-lg font-black text-gray-900">Communication Supports</h1><p className="text-xs font-medium text-gray-500">Pictures, choices, routines, and parent-led practice</p></div></div></header>
    <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6">
      <OfflineStatus surface="Communication Supports" />
      <section className="rounded-3xl bg-gradient-to-br from-purple-700 to-pink-600 p-6 text-white shadow-sm"><span className="text-5xl" aria-hidden="true">🧩</span><h2 className="mt-3 text-3xl font-black">Make communication visible</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-purple-100">Choose a support, pick an interest, and follow your child’s lead. Parents decide which level feels useful today. These are practice prompts, not tests or developmental judgments.</p></section>
      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><h2 className="text-xl font-black text-gray-900">Choose a support</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{SUPPORT_TOOLS.map((tool) => <button key={tool.id} type="button" onClick={() => { setSelectedTool(tool.id); trackEvent("communication_support_selected", { support: tool.id }); }} aria-pressed={selectedTool === tool.id} className={`rounded-2xl border p-4 text-left transition active:scale-[0.98] ${selectedTool === tool.id ? "border-purple-500 bg-purple-50 ring-2 ring-purple-200" : "border-gray-100 bg-white hover:bg-purple-50"}`}><span className="text-3xl" aria-hidden="true">{tool.emoji}</span><span className="mt-2 block text-sm font-black text-gray-900">{tool.title}</span><span className="mt-1 block text-xs font-medium leading-5 text-gray-500">{tool.description}</span></button>)}</div></section>
      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><h2 className="text-xl font-black text-gray-900">Choose an interest pack</h2><div className="mt-4 flex gap-2 overflow-x-auto pb-2">{INTEREST_PACKS.map((item) => <button key={item.id} type="button" onClick={() => choosePack(item.id)} aria-pressed={pack.id === item.id} className={`min-w-28 rounded-2xl border px-3 py-3 text-center ${pack.id === item.id ? "border-pink-500 bg-pink-50" : "border-gray-100 bg-white"}`}><span className="text-2xl" aria-hidden="true">{item.emoji}</span><span className="mt-1 block text-xs font-black text-gray-800">{item.title}</span></button>)}</div><p className="mt-2 text-sm text-gray-600">{pack.description}</p></section>
      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-black text-gray-900">Parent-selected progression</h2><p className="mt-1 text-sm text-gray-600">Move up, stay here, or step back based on what feels comfortable.</p></div><span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-800">{completedForPack}/{pack.cards.length} marked</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{COMMUNICATION_LEVELS.map((item) => <button key={item.id} type="button" onClick={() => chooseLevel(item.id)} aria-pressed={level === item.id} className={`rounded-xl border p-3 text-left ${level === item.id ? "border-purple-500 bg-purple-50" : "border-gray-100"}`}><span className="block text-sm font-black text-gray-900">{item.label}</span><span className="mt-1 block text-xs leading-5 text-gray-500">{item.description}</span></button>)}</div></section>
      {selectedTool === "communication-board" && <section className="space-y-4 rounded-3xl border border-teal-200 bg-white p-5 shadow-sm" aria-labelledby="communication-board-title"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="communication-board-title" className="text-xl font-black text-gray-900">Speak or point to a message</h2><p className="mt-1 text-sm leading-6 text-gray-600">This board is for communication access. A child can point, tap, gesture, or listen without needing to practise speech.</p></div><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-black text-teal-900">Local voice only</span></div><div className="rounded-2xl border-2 border-teal-200 bg-teal-50 p-4" aria-live="polite"><p className="text-xs font-black uppercase tracking-wide text-teal-800">Message</p><p className="mt-2 min-h-12 text-2xl font-black text-teal-950">{phraseText(phrase) || "Tap words to build a message"}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={speakPhrase} disabled={phrase.length === 0} className="min-h-12 rounded-xl bg-teal-700 px-4 py-2 text-sm font-black text-white disabled:opacity-50">🔊 Speak message</button><button type="button" onClick={() => setPhrase((items) => items.slice(0, -1))} disabled={phrase.length === 0} className="min-h-12 rounded-xl border border-teal-300 bg-white px-4 py-2 text-sm font-black text-teal-900 disabled:opacity-50">⌫ Undo</button><button type="button" onClick={() => setPhrase([])} disabled={phrase.length === 0} className="min-h-12 rounded-xl border border-teal-300 bg-white px-4 py-2 text-sm font-black text-teal-900 disabled:opacity-50">Clear</button></div></div><div className="flex gap-2 overflow-x-auto pb-1">{COMMUNICATION_BOARD_CATEGORIES.map((category) => <button key={category.id} type="button" onClick={() => setBoardCategory(category.id)} aria-pressed={boardCategory === category.id} className={`min-h-11 rounded-xl px-4 py-2 text-sm font-black ${boardCategory === category.id ? "bg-teal-700 text-white" : "border border-teal-200 bg-teal-50 text-teal-900"}`}>{category.title}</button>)}</div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{boardItems.map((item) => <button key={item.id} type="button" onClick={() => addBoardWord(item)} className="min-h-28 rounded-2xl border-2 border-teal-100 bg-white p-3 text-center text-teal-950 shadow-sm transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"><span className="block text-4xl" aria-hidden="true">{item.emoji}</span><span className="mt-2 block text-lg font-black">{item.label}</span></button>)}</div><p className="rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">Parents can choose the category and model words. SpeechBuddy does not decide what a child should communicate, require speech output, or use board choices as a score.</p></section>}
      {selectedTool === "picture-cards" && <section className="grid gap-4 sm:grid-cols-2">{pack.cards.map((item) => { const done = completed.includes(communicationProgressKey(childId, pack.id, level, item.id) + ":done"); return <article key={item.id} className={`rounded-3xl border bg-white p-5 shadow-sm ${done ? "border-green-300" : "border-purple-100"}`}><button type="button" onClick={() => speak(levelText(item, level))} className="flex min-h-32 w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 text-center focus-visible:ring-2 focus-visible:ring-purple-600"><span className="text-6xl" aria-hidden="true">{item.emoji}</span><span className="mt-2 text-2xl font-black text-gray-900">{levelText(item, level)}</span><span className="mt-1 text-xs font-bold text-purple-700">Tap to hear a model</span></button><p className="mt-3 text-sm text-gray-600">Parent prompt: {item.prompt}</p><button type="button" onClick={() => toggleComplete(item.id)} className={`mt-3 min-h-11 w-full rounded-xl px-4 py-2 text-sm font-black ${done ? "bg-green-100 text-green-800" : "bg-purple-600 text-white"}`}>{done ? "Marked for today ✓" : "Mark this practice moment"}</button></article>; })}</section>}
      {selectedTool === "visual-schedule" && <SupportPanel title={activeTool.title} text={activeTool.description}><div className="grid gap-3 sm:grid-cols-3">{["First: choose a picture", "Next: try the words", "Last: celebrate the effort"].map((step) => <div key={step} className="rounded-2xl bg-purple-50 p-5 text-center text-lg font-black text-purple-900">{step}</div>)}</div></SupportPanel>}
      {selectedTool === "first-then" && <SupportPanel title={activeTool.title} text="Use a clear, calm sequence. The parent chooses what comes first and what comes next."><div className="grid gap-3 sm:grid-cols-2"><BoardSelect label="First" value={firstCard} onChange={setFirstCard} cards={pack.cards} /><BoardSelect label="Then" value={thenCard} onChange={setThenCard} cards={pack.cards} /></div></SupportPanel>}
      {selectedTool === "choice-board" && <SupportPanel title={activeTool.title} text="Offer two or more choices, then allow time for pointing, gestures, sounds, or words."><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{pack.cards.map((item) => <button key={item.id} type="button" onClick={() => speak(item.label)} className="rounded-2xl bg-pink-50 p-5 text-center text-lg font-black text-pink-900"><span className="block text-4xl" aria-hidden="true">{item.emoji}</span>{item.label}</button>)}</div></SupportPanel>}
      {selectedTool === "gesture-prompts" && <SupportPanel title={activeTool.title} text="Pair the gesture with the word, then wait. A child may communicate in many different ways."><div className="grid gap-3 sm:grid-cols-2">{[["👋", "wave", "Say hello or goodbye"], ["☝️", "point", "Point to a choice"], ["🙋", "help", "Raise a hand or ask for help"], ["🤲", "more", "Show open hands for more"]].map(([emoji, label, prompt]) => <div key={label} className="rounded-2xl bg-orange-50 p-5"><span className="text-4xl" aria-hidden="true">{emoji}</span><h3 className="mt-2 text-lg font-black text-orange-950">{label}</h3><p className="text-sm text-orange-900">{prompt}</p></div>)}</div></SupportPanel>}
      <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Parent note:</strong> Communication can include pointing, gestures, pictures, sounds, words, and device use. SpeechBuddy does not judge ability or decide which communication method is best. Ask a qualified professional for individualized guidance.</p>
      <footer className="flex flex-wrap justify-center gap-4 pb-3 text-center text-xs font-bold text-purple-700"><Link href="/" className="hover:text-purple-900">Return home</Link><Link href="/parent-practice" className="hover:text-purple-900">Parent settings</Link><Link href="/about" className="hover:text-purple-900">About SpeechBuddy</Link></footer>
    </main>
  </div>;
}

function SupportPanel({ title, text, children }: { title: string; text: string; children: React.ReactNode }) { return <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><h2 className="text-xl font-black text-gray-900">{title}</h2><p className="mt-1 mb-4 text-sm text-gray-600">{text}</p>{children}</section>; }
function BoardSelect({ label, value, onChange, cards }: { label: string; value: string; onChange: (value: string) => void; cards: Array<{ id: string; label: string; emoji: string }> }) { const item = cards.find((card) => card.id === value) ?? cards[0]; return <label className="rounded-2xl bg-purple-50 p-4 text-sm font-black text-purple-900">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-purple-200 bg-white px-3 text-base"><option value={item.id}>{item.emoji} {item.label}</option>{cards.filter((card) => card.id !== item.id).map((card) => <option key={card.id} value={card.id}>{card.emoji} {card.label}</option>)}</select></label>; }
