import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { getMilestoneBadgeEmoji, getMilestoneBadgeName } from "@/components/StreakCounter";
import { ACHIEVEMENT_BADGES, achievementPercent, earnedAchievementIds } from "@/data/achievements";
import { dailyChallengeFromBadgeId, readDailyChallengeState } from "@/data/dailyChallenge";
import { playGentleCelebrationSound, readCelebrationSoundMuted } from "@/lib/celebrationSound";
import { dateKey, getActiveChild, localPracticeStreak, readLocalPracticeState } from "@/lib/localPractice";
import { trpc } from "@/lib/trpc";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";
const EXERCISE_KEYS = ["rhyming", "sentences", "twisters", "pictures"] as const;

export default function Achievements() {
  const { isAuthenticated, loading } = useAuth();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const exerciseQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });
  const [guestCompleted, setGuestCompleted] = useState<string[]>([]);
  const [practiceState, setPracticeState] = useState(readLocalPracticeState);
  const localChild = getActiveChild(practiceState);
  const dailyScope = isAuthenticated ? "account" : localChild?.id ?? "guest";
  const [dailyState, setDailyState] = useState(() => readDailyChallengeState(dailyScope));
  const [celebrationBadge, setCelebrationBadge] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) return;
    try { setGuestCompleted(JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[]); } catch { setGuestCompleted([]); }
  }, [isAuthenticated]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === GUEST_EXERCISE_PROGRESS_KEY) {
        try { setGuestCompleted(JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[]); } catch { setGuestCompleted([]); }
      }
      if (event.key === "speechbuddy_local_practice_v1") setPracticeState(readLocalPracticeState());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const attempts = useMemo(() => practiceState.attempts.filter((attempt) => attempt.childId === localChild?.id), [localChild?.id, practiceState.attempts]);
  const localStreak = localPracticeStreak(attempts);
  const accountStreak = profileQuery.data?.currentStreak ?? 0;
  const streak = Math.max(localStreak, accountStreak);
  const completedExercises = isAuthenticated ? (exerciseQuery.data?.completedKeys ?? []) : guestCompleted.filter((key) => EXERCISE_KEYS.includes(key as typeof EXERCISE_KEYS[number]));
  const earned = useMemo(() => earnedAchievementIds({ streak, completedExercises, practiceMoments: attempts.length }), [attempts.length, completedExercises, streak]);
  const accountMilestones = (profileQuery.data?.earnedMilestones ?? []) as number[];
  const earnedCount = earned.size;
  const percent = achievementPercent(earnedCount);

  useEffect(() => {
    setDailyState(readDailyChallengeState(dailyScope));
    const sync = (event: StorageEvent) => { if (event.key === `speechbuddy_daily_challenge_v1:${dailyScope}`) setDailyState(readDailyChallengeState(dailyScope)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [dailyScope]);

  useEffect(() => {
    const seenKey = `speechbuddy_daily_badges_seen_v1:${dailyScope}`;
    let seen: string[] = [];
    try { seen = JSON.parse(localStorage.getItem(seenKey) ?? "[]") as string[]; } catch { seen = []; }
    const freshBadge = dailyState.badgeIds.find((badgeId) => !seen.includes(badgeId));
    if (!freshBadge) return;
    localStorage.setItem(seenKey, JSON.stringify([...seen, freshBadge].slice(-90)));
    const reduced = localChild?.reducedCelebrations === true;
    if (reduced) return;
    setCelebrationBadge(freshBadge);
    if (readCelebrationSoundMuted()) return;
    playGentleCelebrationSound();
  }, [dailyScope, dailyState.badgeIds, localChild?.reducedCelebrations]);

  if (loading || (isAuthenticated && profileQuery.isLoading)) return <div className="flex min-h-screen items-center justify-center bg-violet-50"><div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" /></div>;

  return <div className="min-h-screen bg-gradient-to-b from-violet-50 via-white to-pink-50 pb-14">
    <header className="bg-gradient-to-r from-violet-700 via-purple-700 to-fuchsia-600 px-4 pb-14 pt-7 text-white"><div className="mx-auto max-w-4xl"><Link href="/" className="text-sm font-bold text-white/80 hover:text-white">← Home</Link><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold text-violet-100">Your collection</p><h1 className="text-3xl font-black sm:text-4xl">Achievements</h1><p className="mt-2 max-w-xl text-sm leading-6 text-violet-100">Celebrate practice moments, completed activities, and steady routines. Badges show participation—not speech ability or a clinical result.</p></div><span className="text-6xl" aria-hidden="true">🏆</span></div></div></header>
    <main className="mx-auto -mt-7 max-w-4xl space-y-5 px-4">
      {!isAuthenticated && <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 shadow-sm"><div><p className="font-black text-amber-900">Guest achievements stay on this device</p><p className="text-sm text-amber-800">Sign in if you want account activity to follow you to another device.</p></div><a href={getLoginUrl()} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-black text-white">Sign in</a></div>}
      <section className="rounded-[28px] bg-white p-5 shadow-[0_14px_36px_rgba(91,72,155,0.10)]"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-black tracking-wide text-violet-700">BADGE COLLECTION</p><h2 className="mt-1 text-2xl font-black text-slate-900">{earnedCount} of {ACHIEVEMENT_BADGES.length} badges collected</h2><p className="mt-1 text-sm font-semibold text-slate-600">Keep going at a comfortable pace.</p></div><span className="rounded-2xl bg-violet-100 px-4 py-2 text-xl font-black text-violet-800">{percent}%</span></div><div className="mt-4 h-4 overflow-hidden rounded-full bg-violet-100" role="progressbar" aria-label="Achievement collection progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-pink-500" initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 0.5 }} /></div><div className="mt-4 grid grid-cols-3 gap-3 text-center"><div className="rounded-2xl bg-violet-50 p-3"><p className="text-2xl font-black text-violet-800">🔥 {streak}</p><p className="text-xs font-bold text-slate-600">Practice-day streak</p></div><div className="rounded-2xl bg-teal-50 p-3"><p className="text-2xl font-black text-teal-800">🎯 {completedExercises.length}</p><p className="text-xs font-bold text-slate-600">Activity sets</p></div><div className="rounded-2xl bg-orange-50 p-3"><p className="text-2xl font-black text-orange-800">📝 {attempts.length}</p><p className="text-xs font-bold text-slate-600">Parent marks</p></div></div></section>
      <section><div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-2xl font-black text-slate-900">All achievements</h2><p className="text-sm text-slate-600">Earned badges stay here as a record of your journey.</p></div><Link href="/dashboard" className="text-sm font-black text-violet-700">View dashboard →</Link></div><div className="grid gap-3 sm:grid-cols-2">{ACHIEVEMENT_BADGES.map((badge, index) => { const isEarned = earned.has(badge.id); return <motion.article key={badge.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className={`rounded-3xl border p-4 shadow-sm ${isEarned ? "border-amber-200 bg-gradient-to-br from-white to-amber-50" : "border-slate-100 bg-white/70"}`}><div className="flex items-start gap-3"><span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl ${isEarned ? "bg-amber-100" : "bg-slate-100 grayscale opacity-60"}`} aria-hidden="true">{isEarned ? badge.emoji : "🔒"}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`font-black ${isEarned ? "text-slate-900" : "text-slate-500"}`}>{badge.title}</h3>{isEarned && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-black text-green-800">Collected</span>}</div><p className="mt-1 text-sm leading-5 text-slate-600">{badge.description}</p><p className="mt-2 text-xs font-bold text-violet-700">{isEarned ? "Great work—this badge is yours!" : `Next: ${badge.requirement}`}</p></div></div></motion.article>; })}</div></section>
      {dailyState.badgeIds.length > 0 && <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5"><h2 className="text-xl font-black text-slate-900">Daily Challenge badges</h2><p className="mt-1 text-sm text-slate-600">One badge for each completed daily challenge. Older badges remain in your local collection.</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{dailyState.badgeIds.slice().reverse().map((badgeId) => { const challenge = dailyChallengeFromBadgeId(badgeId); return <div key={badgeId} className="rounded-2xl bg-white px-3 py-2"><p className="font-black text-orange-900">{challenge?.badgeEmoji ?? "🏆"} {challenge?.badgeTitle ?? "Daily Challenge"}</p><p className="text-xs font-bold text-slate-500">Collected {badgeId.slice(-10)}</p></div>; })}</div></section>}
      {accountMilestones.length > 0 && <section className="rounded-3xl border border-orange-100 bg-orange-50/70 p-5"><h2 className="text-xl font-black text-slate-900">Account streak badges</h2><p className="mt-1 text-sm text-slate-600">Badges earned on your signed-in account.</p><div className="mt-3 flex flex-wrap gap-2">{accountMilestones.map((milestone) => <span key={milestone} className="rounded-2xl bg-white px-3 py-2 text-sm font-black text-orange-900">{getMilestoneBadgeEmoji(milestone)} {getMilestoneBadgeName(milestone)}</span>)}</div></section>}
      <p className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs leading-5 text-slate-600">Achievements record completion and parent-guided participation only. SpeechBuddy does not use badges to score, diagnose, or rank a child’s communication.</p>
      <footer className="flex justify-center gap-4 pb-3 text-xs font-bold text-purple-700"><Link href="/exercises">Exercises</Link><Link href="/parent-practice">Parent settings</Link><Link href="/about">About SpeechBuddy</Link></footer>
    </main>
    <AnimatePresence>{celebrationBadge && <motion.div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="New Daily Challenge badge"><motion.div initial={{ scale: 0.9, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} className="relative w-full max-w-sm overflow-hidden rounded-[32px] bg-white p-7 text-center shadow-2xl"><div aria-hidden="true" className="pointer-events-none absolute inset-0">{["🎉", "⭐", "✨", "🌈", "🎈", "💫"].map((spark, index) => <motion.span key={index} className="absolute text-2xl" style={{ left: `${12 + index * 15}%`, top: `${8 + (index % 3) * 28}%` }} animate={{ y: [0, -12, 0], rotate: [0, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 1.5 + index * 0.1, delay: index * 0.08 }}>{spark}</motion.span>)}</div><p className="relative text-sm font-black uppercase tracking-[0.16em] text-orange-600">New badge unlocked!</p><p className="relative mt-4 text-7xl">{dailyChallengeFromBadgeId(celebrationBadge)?.badgeEmoji ?? "🏆"}</p><h2 className="relative mt-3 text-2xl font-black text-slate-900">{dailyChallengeFromBadgeId(celebrationBadge)?.badgeTitle ?? "Daily Challenge"}</h2><p className="relative mt-2 text-sm leading-6 text-slate-600">You completed today’s challenge. This badge celebrates showing up—not speech ability or a score.</p><button type="button" onClick={() => setCelebrationBadge(null)} className="relative mt-6 min-h-12 w-full rounded-2xl bg-orange-600 px-4 py-3 font-black text-white shadow-sm active:scale-95">Keep exploring</button></motion.div></motion.div>}</AnimatePresence>
  </div>;
}
