import { LESSONS, type Lesson } from "@/data/lessons";
import { OfflineStatus } from "@/components/OfflineStatus";
import { trackEvent } from "@/lib/analytics";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Link } from "wouter";

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export default function Lessons() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);

  const active = LESSONS.find((lesson) => lesson.id === activeId) ?? null;
  const step = active?.steps[stepIndex];

  const openLesson = (lesson: Lesson) => {
    setActiveId(lesson.id);
    setStepIndex(0);
    setSelectedOption(null);
    setMessage(null);
    trackEvent("lesson_start", { lesson_id: lesson.id, lesson_skill: lesson.skill });
  };

  const goBack = () => {
    setActiveId(null);
    setStepIndex(0);
    setSelectedOption(null);
    setMessage(null);
  };

  const advance = () => {
    if (!active || !step) return;
    if (step.answer && selectedOption !== step.answer) {
      setMessage(selectedOption ? "Try once more — listen to the hint!" : "Choose an answer first.");
      return;
    }
    if (stepIndex + 1 < active.steps.length) {
      setStepIndex((index) => index + 1);
      setSelectedOption(null);
      setMessage(null);
      return;
    }
    if (!completed.includes(active.id)) {
      setCompleted((items) => [...items, active.id]);
      trackEvent("lesson_complete", { lesson_id: active.id, lesson_skill: active.skill, step_count: active.steps.length });
    }
    setMessage("Lesson complete! You did brilliant practise today. 🌟");
  };

  if (active && step) {
    const done = completed.includes(active.id);
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16">
        <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/85 backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
            <button onClick={goBack} className="text-xl font-black text-purple-600" aria-label="Back to lessons">←</button>
            <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-widest text-purple-500">{active.skill}</p><h1 className="truncate text-lg font-black text-gray-800">{active.emoji} {active.title}</h1></div>
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-700">{stepIndex + 1}/{active.steps.length}</span>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-7">
          <div className="mb-6 flex gap-2">{active.steps.map((_, index) => <div key={index} className={`h-2 flex-1 rounded-full ${index <= stepIndex ? "bg-purple-600" : "bg-purple-100"}`} />)}</div>
          <AnimatePresence mode="wait"><motion.section key={`${active.id}-${stepIndex}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} className="rounded-[2rem] border border-purple-100 bg-white p-7 text-center shadow-md">
            <p className="mb-3 text-xs font-black uppercase tracking-widest text-purple-500">Let’s practise together</p>
            <p className="mb-5 text-6xl">{active.emoji}</p>
            <h2 className="mb-3 text-2xl font-black text-gray-800">{step.prompt}</h2>
            <p className="mb-2 text-3xl font-black text-purple-700">“{step.say}”</p>
            <p className="mb-6 rounded-2xl bg-purple-50 p-3 text-sm font-semibold text-purple-700">💡 {step.hint}</p>
            <button onClick={() => speak(step.say)} className="mb-5 rounded-2xl bg-purple-100 px-5 py-3 font-black text-purple-700 active:scale-95">🔊 Hear it</button>
            {step.options && <div className="grid gap-3 sm:grid-cols-3">{step.options.map((option) => <button key={option} onClick={() => { setSelectedOption(option); setMessage(null); }} className={`rounded-2xl border-2 px-3 py-4 font-black transition active:scale-95 ${selectedOption === option ? "border-purple-500 bg-purple-100 text-purple-800" : "border-purple-100 bg-white text-gray-700"}`}>{option}</button>)}</div>}
          </motion.section></AnimatePresence>
          {message && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`mt-5 rounded-2xl p-4 text-center font-black ${done ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{message}</motion.p>}
          <button onClick={done ? goBack : advance} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white shadow-md active:scale-[0.98]">{done ? "Choose another lesson" : stepIndex + 1 === active.steps.length ? "Finish lesson ⭐" : "Next step →"}</button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16">
      <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/85 backdrop-blur-sm"><div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3"><Link href="/" className="text-xl font-black text-purple-600">←</Link><div><p className="text-xs font-bold uppercase tracking-widest text-purple-500">Learn one little skill at a time</p><h1 className="text-xl font-black text-gray-800">📘 Lesson Library</h1></div><span className="ml-auto rounded-full bg-green-100 px-3 py-1 text-xs font-black text-green-700">{completed.length}/{LESSONS.length} complete</span></div></header>
      <main className="mx-auto max-w-5xl px-4 py-7"><OfflineStatus surface="the lesson library"/><section className="mb-6 rounded-[2rem] bg-gradient-to-r from-purple-600 to-pink-500 p-6 text-white shadow-lg"><p className="text-xs font-black uppercase tracking-widest text-purple-200">Guided lesson library</p><h2 className="mt-1 text-3xl font-black">Twelve short lessons. Three steps each.</h2><p className="mt-2 max-w-xl text-sm font-semibold text-purple-100">Choose from vocabulary, listening, questions, routines, feelings, and more. Listen, speak, and play through three friendly steps.</p><div className="mt-4 flex flex-wrap gap-2"><Link href="/stories" className="rounded-xl bg-white px-4 py-3 text-sm font-black text-purple-700">Try interactive Story Mode →</Link><Link href="/word-paths" className="rounded-xl bg-purple-950/30 px-4 py-3 text-sm font-black text-white">Build words into sentences →</Link></div></section><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{LESSONS.map((lesson, index) => <motion.button key={lesson.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} onClick={() => openLesson(lesson)} className={`relative overflow-hidden rounded-[1.7rem] bg-gradient-to-br ${lesson.color} p-5 text-left text-white shadow-md active:scale-[0.98]`}><span className="absolute -right-3 -top-5 text-8xl opacity-20">{lesson.emoji}</span><div className="relative"><p className="text-4xl">{lesson.emoji}</p><p className="mt-4 text-xs font-black uppercase tracking-widest text-white/75">{lesson.skill}</p><h2 className="mt-1 text-xl font-black">{lesson.title}</h2><p className="mt-2 min-h-10 text-sm font-semibold text-white/85">{lesson.subtitle}</p><p className="mt-4 text-xs font-black">{completed.includes(lesson.id) ? "✓ Practise again" : "3 steps · Start →"}</p></div></motion.button>)}</div></main>
    </div>
  );
}
