import { STORIES, type Story } from "@/data/stories";
import { OfflineStatus } from "@/components/OfflineStatus";
import { trackEvent } from "@/lib/analytics";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const COMPLETED_STORIES_KEY = "speechbuddy_completed_stories";

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function readCompletedStories() {
  if (typeof window === "undefined") return [] as string[];
  try {
    const stored = JSON.parse(window.localStorage.getItem(COMPLETED_STORIES_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function isStoryAnswerCorrect(answer: string | undefined, selectedOption: string | null) {
  return !answer || answer === selectedOption;
}

export function getStoryCompletionMessage() {
  return "Story complete! You listened, talked, and thought like a story explorer. ⭐";
}

function saveCompletedStory(id: string) {
  const next = Array.from(new Set([...readCompletedStories(), id]));
  window.localStorage.setItem(COMPLETED_STORIES_KEY, JSON.stringify(next));
  return next;
}

function stepLabel(type: string) {
  if (type === "listen") return "Listen";
  if (type === "picture") return "Choose";
  if (type === "repeat") return "Say it";
  return "Think";
}

export default function StoryMode() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [completedStories, setCompletedStories] = useState<string[]>(readCompletedStories);

  const active = useMemo(() => STORIES.find((story) => story.id === activeId) ?? null, [activeId]);
  const step = active?.steps[stepIndex];
  const isLastStep = Boolean(active && step && stepIndex === active.steps.length - 1);

  useEffect(() => {
    document.title = active ? `${active.title} | Story Mode | SpeechBuddy` : "Story Mode | SpeechBuddy";
  }, [active]);

  const openStory = (story: Story) => {
    setActiveId(story.id);
    setStepIndex(0);
    setSelectedOption(null);
    setMessage(null);
    trackEvent("story_start", { story_id: story.id });
  };

  const leaveStory = () => {
    setActiveId(null);
    setStepIndex(0);
    setSelectedOption(null);
    setMessage(null);
  };

  const advance = () => {
    if (!active || !step) return;
    if (step.options && !isStoryAnswerCorrect(step.answer, selectedOption)) {
      setMessage(selectedOption ? "Try again — look and listen for a clue." : "Choose one answer first.");
      return;
    }
    trackEvent("story_step_complete", { story_id: active.id, step_number: stepIndex + 1, step_type: step.type });
    if (!isLastStep) {
      setStepIndex((index) => index + 1);
      setSelectedOption(null);
      setMessage(null);
      return;
    }
    const nextCompleted = saveCompletedStory(active.id);
    setCompletedStories(nextCompleted);
    setMessage(getStoryCompletionMessage());
    trackEvent("story_complete", { story_id: active.id, step_count: active.steps.length });
  };

  if (active && step) {
    const isComplete = completedStories.includes(active.id) && Boolean(message?.startsWith("Story complete"));
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16">
        <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
            <button type="button" onClick={leaveStory} className="text-xl font-black text-purple-600" aria-label="Back to stories">←</button>
            <div className="min-w-0 flex-1"><p className="text-xs font-black uppercase tracking-widest text-purple-500">{active.title}</p><h1 className="truncate text-lg font-black text-gray-800">{active.emoji} Story step {stepIndex + 1}</h1></div>
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-700">{stepIndex + 1}/{active.steps.length}</span>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-7"><OfflineStatus surface="Story Mode" />
          <div className="mb-5 flex gap-2" aria-label="Story progress">
            {active.steps.map((item, index) => <div key={`${item.type}-${index}`} className={`h-3 flex-1 rounded-full ${index <= stepIndex ? "bg-purple-600" : "bg-purple-100"}`} aria-label={`${stepLabel(item.type)} ${index + 1}`} />)}
          </div>
          <AnimatePresence mode="wait">
            <motion.section key={`${active.id}-${stepIndex}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} className="rounded-[2rem] border border-purple-100 bg-white p-7 text-center shadow-md">
              <p className="mb-3 text-xs font-black uppercase tracking-widest text-purple-500">{stepLabel(step.type)} the story</p>
              <p className="mb-5 text-7xl" role="img" aria-label="Story illustration">{step.emoji}</p>
              <h2 className="mb-3 text-2xl font-black text-gray-800">{step.prompt}</h2>
              <p className="mb-4 rounded-2xl bg-purple-50 p-4 text-2xl font-black text-purple-700">“{step.say}”</p>
              <p className="mb-5 text-sm font-semibold leading-6 text-gray-600">💡 {step.hint}</p>
              <button type="button" onClick={() => speak(step.say)} className="mb-5 rounded-2xl bg-purple-100 px-5 py-3 font-black text-purple-700 active:scale-95">🔊 Hear it</button>
              {step.options && <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Story answers">{step.options.map((option) => <button type="button" key={option} onClick={() => { setSelectedOption(option); setMessage(null); }} aria-pressed={selectedOption === option} className={`rounded-2xl border-2 px-3 py-4 font-black transition active:scale-95 ${selectedOption === option ? "border-purple-500 bg-purple-100 text-purple-800" : "border-purple-100 bg-white text-gray-700"}`}>{option}</button>)}</div>}
            </motion.section>
          </AnimatePresence>
          {message && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="status" className={`mt-5 rounded-2xl p-4 text-center font-black ${isComplete ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{message}</motion.p>}
          <button type="button" onClick={isComplete ? leaveStory : advance} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white shadow-md active:scale-[0.98]">{isComplete ? "Choose another story" : isLastStep ? "Finish story ⭐" : "Next story step →"}</button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16">
      <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/90 backdrop-blur-sm"><div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3"><Link href="/" className="text-xl font-black text-purple-600" aria-label="Back to home">←</Link><div><p className="text-xs font-black uppercase tracking-widest text-purple-500">Listen · talk · think</p><h1 className="text-xl font-black text-gray-800">📚 Story Mode</h1></div><span className="ml-auto rounded-full bg-green-100 px-3 py-1 text-xs font-black text-green-700">{completedStories.length}/{STORIES.length} complete</span></div></header>
      <main className="mx-auto max-w-5xl px-4 py-7"><OfflineStatus surface="Story Mode" />
        <section className="mb-6 rounded-[2rem] bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white shadow-lg"><p className="text-xs font-black uppercase tracking-widest text-indigo-200">Interactive stories</p><h2 className="mt-1 text-3xl font-black">Small stories, big talking moments.</h2><p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-indigo-100">Listen to a short story, choose pictures, repeat a sentence, and answer a friendly question. Story Mode supports practice and participation; it does not assess speech ability.</p></section>
        <div className="grid gap-4 md:grid-cols-3">{STORIES.map((story, index) => { const complete = completedStories.includes(story.id); return <motion.button type="button" key={story.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} onClick={() => openStory(story)} className={`relative overflow-hidden rounded-[1.7rem] bg-gradient-to-br ${story.color} p-5 text-left text-white shadow-md active:scale-[0.98]`}><span className="absolute -right-3 -top-5 text-8xl opacity-20" aria-hidden="true">{story.emoji}</span><div className="relative"><p className="text-5xl" role="img" aria-label={`${story.title} illustration`}>{story.emoji}</p><h3 className="mt-4 text-xl font-black">{story.title}</h3><p className="mt-2 min-h-12 text-sm font-semibold text-white/90">{story.subtitle}</p><p className="mt-4 text-xs font-black">{complete ? "✓ Practise again" : "5 steps · Start →"}</p><div className="mt-3 flex flex-wrap gap-1">{story.targetWords.map((word) => <span key={word} className="rounded-full bg-white/20 px-2 py-1 text-[11px] font-bold">{word}</span>)}</div></div></motion.button>; })}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm font-black"><Link href="/lessons" className="rounded-xl bg-white px-4 py-3 text-purple-700 shadow-sm">More lessons →</Link><Link href="/parent-practice" className="rounded-xl border border-purple-200 bg-white px-4 py-3 text-purple-700">Parent settings →</Link></div>
      </main>
    </div>
  );
}
