import { getActiveChild, readLocalPracticeState } from "@/lib/localPractice";
import { OfflineStatus } from "@/components/OfflineStatus";
import { trackEvent } from "@/lib/analytics";
import { activitiesForMinutes, buildDailyPracticeCompletion, dailyPracticeStorageKey, formatCountdown, nextDailyPracticeStep, routineTotalMinutes, type DailyPracticeActivity, type DailyPracticeMinutes } from "@/data/dailyPractice";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const SESSION_COMPLETE_KEY = "complete";

type SavedRoutine = { completedAt: string; completedSteps: number; minutes: DailyPracticeMinutes };

function readSavedRoutine(childId: string | null): SavedRoutine | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(dailyPracticeStorageKey(childId)) ?? "null");
    return value && typeof value === "object" && typeof value.completedAt === "string" ? value as SavedRoutine : null;
  } catch {
    return null;
  }
}

function saveRoutine(childId: string | null, routine: SavedRoutine) {
  window.localStorage.setItem(dailyPracticeStorageKey(childId), JSON.stringify(routine));
}

export default function DailyPractice() {
  const child = getActiveChild(readLocalPracticeState());
  const childId = child?.id ?? null;
  const defaultMinutes = child?.sessionMinutes ?? 10;
  const [minutes, setMinutes] = useState<DailyPracticeMinutes>(defaultMinutes);
  const [started, setStarted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [savedRoutine, setSavedRoutine] = useState<SavedRoutine | null>(() => readSavedRoutine(childId));

  const activities = useMemo(() => activitiesForMinutes(minutes), [minutes]);
  const activity = activities[stepIndex];
  const totalSeconds = routineTotalMinutes(activities) * 60;
  const completedSeconds = activities.slice(0, stepIndex).reduce((total, item) => total + item.minutes * 60, 0) + Math.max(0, (activity?.minutes ?? 0) * 60 - remainingSeconds);
  const progressPercent = started ? Math.min(100, Math.round((completedSeconds / totalSeconds) * 100)) : 0;

  useEffect(() => {
    document.title = started ? "Daily Practice Session | SpeechBuddy" : "Daily Guided Practice | SpeechBuddy";
  }, [started]);

  useEffect(() => {
    if (!started || paused || finished || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => setRemainingSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [started, paused, finished, remainingSeconds]);

  useEffect(() => {
    if (started && !finished && activity && remainingSeconds === 0) {
      if (stepIndex + 1 < activities.length) {
        trackEvent("daily_practice_step_complete", { activity_id: activity.id, step_number: stepIndex + 1, planned_minutes: activity.minutes });
        setStepIndex((index) => index + 1);
        setRemainingSeconds(activities[stepIndex + 1]!.minutes * 60);
        setPaused(false);
      } else {
        finishRoutine();
      }
    }
    // The activity and index intentionally define the transition; finishRoutine is stable for this local flow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, started, finished]);

  const startRoutine = () => {
    setStarted(true); setFinished(false); setPaused(false); setStepIndex(0); setRemainingSeconds(activities[0]!.minutes * 60); setSavedRoutine(readSavedRoutine(childId));
    trackEvent("daily_practice_start", { planned_minutes: minutes, activity_count: activities.length });
  };

  function finishRoutine() {
    const completed = buildDailyPracticeCompletion(minutes, Math.min(activities.length, stepIndex + 1), new Date().toISOString()) satisfies SavedRoutine;
    saveRoutine(childId, completed); setSavedRoutine(completed); setFinished(true); setPaused(false);
    trackEvent("daily_practice_complete", { planned_minutes: minutes, completed_steps: completed.completedSteps, finished_early: completed.completedSteps < activities.length });
  }

  const nextStep = () => {
    if (!activity) return;
    trackEvent("daily_practice_step_complete", { activity_id: activity.id, step_number: stepIndex + 1, planned_minutes: activity.minutes, ended_early: true });
    const nextIndex = nextDailyPracticeStep(stepIndex, activities.length);
    if (nextIndex === null) { finishRoutine(); return; }
    setStepIndex(nextIndex); setRemainingSeconds(activities[nextIndex]!.minutes * 60); setPaused(false);
  };

  if (started && activity && !finished) {
    return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16">
      <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/90 backdrop-blur-sm"><div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3"><button type="button" onClick={() => setStarted(false)} className="text-xl font-black text-purple-600" aria-label="Pause and leave session">←</button><div className="min-w-0 flex-1"><p className="text-xs font-black uppercase tracking-widest text-purple-500">Daily practice</p><h1 className="truncate text-lg font-black text-gray-800">{child ? `${child.firstName}'s routine` : "Today's routine"}</h1></div><span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-700">{stepIndex + 1}/{activities.length}</span></div></header>
      <main className="mx-auto max-w-2xl px-4 py-7"><OfflineStatus surface="Daily Guided Practice" />
        <div className="mb-5 h-3 overflow-hidden rounded-full bg-purple-100" role="progressbar" aria-label="Daily practice progress" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-500 transition-all" style={{ width: `${progressPercent}%` }} /></div>
        <section className={`rounded-[2rem] bg-gradient-to-br ${activity.color} p-7 text-center text-white shadow-lg`}><p className="text-xs font-black uppercase tracking-widest text-white/75">Step {stepIndex + 1} · {activity.minutes} minutes</p><p className="my-5 text-7xl" role="img" aria-label={`${activity.title} illustration`}>{activity.emoji}</p><h2 className="text-3xl font-black">{activity.title}</h2><p className="mx-auto mt-3 max-w-md text-sm font-semibold leading-6 text-white/90">{activity.description}</p><div className="mx-auto mt-6 rounded-2xl bg-white/20 px-5 py-3"><p className="text-4xl font-black tabular-nums" aria-live="polite">{formatCountdown(remainingSeconds)}</p><p className="text-xs font-bold text-white/80">time for this activity</p></div></section>
        <div className="mt-5 grid grid-cols-2 gap-3"><button type="button" onClick={() => { setPaused((value) => !value); trackEvent("daily_practice_pause", { paused: !paused, step_number: stepIndex + 1 }); }} className="rounded-2xl border border-purple-200 bg-white py-4 font-black text-purple-700">{paused ? "▶ Resume" : "Ⅱ Pause"}</button><button type="button" onClick={nextStep} className="rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white">{stepIndex + 1 === activities.length ? "Finish routine ⭐" : "Done with this step →"}</button></div>
        <p className="mt-5 rounded-2xl bg-white p-4 text-center text-sm font-semibold leading-6 text-gray-600">Follow the child’s comfort and interest. This routine tracks participation, not speech accuracy or clinical progress.</p>
      </main>
    </div>;
  }

  if (finished) {
    return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16"><main className="mx-auto max-w-xl px-4 py-10"><OfflineStatus surface="Daily Guided Practice" /><section className="rounded-[2rem] bg-white p-7 text-center shadow-lg"><motion.p initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="text-7xl">🌟</motion.p><h1 className="mt-4 text-3xl font-black text-gray-800">Routine complete!</h1><p className="mt-3 text-gray-600">You finished a gentle {minutes}-minute practice plan. Great job making time to listen, talk, and play.</p><p className="mt-4 rounded-2xl bg-green-50 p-4 text-sm font-bold text-green-800">Saved locally on this device. No audio was saved by Daily Guided Practice.</p><div className="mt-6 grid gap-3"><button type="button" onClick={startRoutine} className="rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white">Practise again</button><Link href="/" className="rounded-2xl border border-purple-200 bg-white py-4 font-black text-purple-700">Back home</Link></div></section></main></div>;
  }

  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-16"><header className="bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-6 text-white"><div className="mx-auto flex max-w-2xl items-center gap-3"><Link href="/" className="text-2xl" aria-label="Back to home">←</Link><div><p className="text-xs font-black uppercase tracking-widest text-purple-200">Listen · practise · play</p><h1 className="text-2xl font-black">Daily Guided Practice</h1><p className="mt-1 text-sm text-purple-100">{child ? `A gentle routine for ${child.firstName}` : "A short routine for today"}</p></div></div></header><main className="mx-auto max-w-2xl space-y-5 px-4 py-6"><OfflineStatus surface="Daily Guided Practice" /><section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><h2 className="text-xl font-black text-gray-800">Choose a comfortable session</h2><p className="mt-1 text-sm leading-6 text-gray-600">The routine gives you a clear stopping point. You can pause, skip ahead, or finish early at any time.</p><div className="mt-5 grid grid-cols-3 gap-3">{([5, 10, 15] as const).map((value) => <button type="button" key={value} onClick={() => setMinutes(value)} aria-pressed={minutes === value} className={`rounded-2xl py-4 font-black ${minutes === value ? "bg-gradient-to-br from-purple-600 to-pink-500 text-white" : "bg-purple-50 text-purple-700"}`}>{value} min</button>)}</div></section><section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black text-gray-800">Today's routine</h2><p className="mt-1 text-sm text-gray-500">{activities.length} gentle steps · {routineTotalMinutes(activities)} minutes planned</p></div><span className="rounded-full bg-green-100 px-3 py-1 text-xs font-black text-green-800">No scoring</span></div><div className="mt-4 space-y-3">{activities.map((item, index) => <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-purple-50 p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-2xl">{item.emoji}</span><div className="min-w-0 flex-1"><p className="font-black text-gray-800">{index + 1}. {item.title}</p><p className="text-xs font-semibold text-gray-500">{item.description}</p></div><span className="text-xs font-black text-purple-700">{item.minutes} min</span></div>)}</div><button type="button" onClick={startRoutine} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white shadow-md">Start today's routine →</button></section>{savedRoutine && <p className="rounded-2xl bg-green-50 p-4 text-center text-sm font-bold text-green-800">Last completed {new Date(savedRoutine.completedAt).toLocaleDateString()} · {savedRoutine.completedSteps} steps finished.</p>}<p className="rounded-2xl bg-white p-4 text-center text-xs leading-5 text-gray-500">Daily Guided Practice is a participation routine, not a diagnostic assessment or a measure of speech ability. Parent guidance remains important.</p></main></div>;
}
