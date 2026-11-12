import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { buildClinicianReviewNote, dateKey, getActiveChild, lastNDays, localPracticeStreak, readLocalPracticeState, weeklyPracticeSummary } from "@/lib/localPractice";
import { trackEvent } from "@/lib/analytics";
import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { dailyChallengeForDate, dailyChallengeIsComplete, readDailyChallengeState } from "@/data/dailyChallenge";

const CATEGORY_CARDS = [
  { key: "rhyming", emoji: "🎵", label: "Rhyming Pairs", accent: "bg-violet-600", surface: "bg-violet-50 text-violet-800" },
  { key: "sentences", emoji: "💬", label: "Sentence Repetition", accent: "bg-blue-600", surface: "bg-blue-50 text-blue-800" },
  { key: "twisters", emoji: "🌀", label: "Tongue Twisters", accent: "bg-orange-500", surface: "bg-orange-50 text-orange-800" },
  { key: "pictures", emoji: "🖼️", label: "Picture Naming", accent: "bg-teal-600", surface: "bg-teal-50 text-teal-800" },
] as const;

const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";
const CHART_RANGE_OPTIONS = [7, 14, 30] as const;
type ChartRange = (typeof CHART_RANGE_OPTIONS)[number];

function DailyChallengeCard({ isAuthenticated, localChildId }: { isAuthenticated: boolean; localChildId?: string }) {
  const [now, setNow] = useState(() => new Date());
  const [state, setState] = useState(() => readDailyChallengeState(isAuthenticated ? "account" : localChildId ?? "guest"));
  const challenge = dailyChallengeForDate(now);
  const scope = isAuthenticated ? "account" : localChildId ?? "guest";
  const complete = dailyChallengeIsComplete(state, now);

  useEffect(() => {
    setState(readDailyChallengeState(scope));
    const sync = (event: StorageEvent) => { if (event.key === `speechbuddy_daily_challenge_v1:${scope}`) setState(readDailyChallengeState(scope)); };
    window.addEventListener("storage", sync);
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => { window.removeEventListener("storage", sync); window.clearInterval(timer); };
  }, [scope]);

  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const minutesLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 60000));
  const hoursLeft = Math.floor(minutesLeft / 60);
  const remainingMinutes = minutesLeft % 60;

  return <section className="rounded-[28px] border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 shadow-[0_14px_36px_rgba(245,158,11,0.10)]" aria-labelledby="daily-challenge-title"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-black tracking-wide text-orange-700">TODAY’S DAILY CHALLENGE</p><h2 id="daily-challenge-title" className="mt-1 text-2xl font-black text-slate-900">{challenge.emoji} {challenge.title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{challenge.description} Complete it before the day changes to collect today’s limited badge.</p></div><span className="rounded-2xl bg-white px-3 py-2 text-sm font-black text-orange-800 shadow-sm">⏳ {hoursLeft}h {remainingMinutes}m left</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white/80 p-3"><div><p className="text-sm font-black text-slate-900">{complete ? `Badge collected: ${challenge.badgeEmoji} ${challenge.badgeTitle}` : `Reward: ${challenge.badgeEmoji} ${challenge.badgeTitle}`}</p><p className="text-xs font-semibold text-slate-600">{complete ? "You completed today’s challenge. Try another activity if you feel like it." : "A completed practice set is enough. There is no score or ranking."}</p></div><a href={`/exercises?category=${challenge.exerciseKey}`} onClick={() => trackEvent("daily_challenge_start", { challenge_id: challenge.id, exercise_key: challenge.exerciseKey })} className={`rounded-xl px-4 py-2 text-sm font-black text-white shadow-sm transition-transform active:scale-95 ${complete ? "bg-orange-400" : "bg-orange-600"}`}>{complete ? "Replay set" : "Start challenge →"}</a></div></section>;
}

function Stat({ emoji, value, label, tone }: { emoji: string; value: number | string; label: string; tone: string }) {
  return <div className={`${tone} rounded-3xl border border-white/80 p-4 shadow-sm`}><p aria-hidden="true" className="text-2xl">{emoji}</p><p className="mt-1 text-2xl font-black text-slate-900">{value}</p><p className="text-xs font-bold text-slate-600">{label}</p></div>;
}

export default function ProgressDashboard() {
  const { isAuthenticated, loading } = useAuth();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const exerciseProgressQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });
  const rewardsQuery = trpc.rewards.list.useQuery(undefined, { enabled: isAuthenticated });
  const [guestCompleted, setGuestCompleted] = useState<string[]>([]);
  const [localPracticeState, setLocalPracticeState] = useState(readLocalPracticeState);
  const [chartRange, setChartRange] = useState<ChartRange>(14);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) return;
    try { setGuestCompleted(JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[]); } catch { setGuestCompleted([]); }
  }, [isAuthenticated]);

  useEffect(() => {
    const syncLocalPractice = (event: StorageEvent) => { if (event.key === "speechbuddy_local_practice_v1") setLocalPracticeState(readLocalPracticeState()); };
    window.addEventListener("storage", syncLocalPractice);
    return () => window.removeEventListener("storage", syncLocalPractice);
  }, []);

  const completedKeys = isAuthenticated ? (exerciseProgressQuery.data?.completedKeys ?? []) : guestCompleted;
  const completedCount = CATEGORY_CARDS.filter((category) => completedKeys.includes(category.key)).length;
  const overallPercent = Math.round((completedCount / CATEGORY_CARDS.length) * 100);
  const unlockedRewards = useMemo(() => (rewardsQuery.data ?? []).filter((reward) => reward.isUnlocked).length, [rewardsQuery.data]);
  const profile = profileQuery.data;
  const localChild = getActiveChild(localPracticeState);
  const simpleLanguage = localChild?.simpleLanguage === true;
  const localAttempts = useMemo(() => localPracticeState.attempts.filter((attempt) => attempt.childId === localChild?.id), [localPracticeState, localChild]);
  const localPracticeDays = new Set(localAttempts.map((attempt) => dateKey(attempt.createdAt))).size;
  const localStreak = localPracticeStreak(localAttempts);
  const recentLocalAttempts = [...localAttempts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);
  const nextCategory = CATEGORY_CARDS.find((category) => !completedKeys.includes(category.key));
  const continueHref = nextCategory ? `/exercises?category=${nextCategory.key}` : "/lessons";
  const continueLabel = nextCategory ? `Continue Learning: ${nextCategory.label}` : "All exercise categories complete — explore lessons";
  const localPracticeHref = localChild ? "/voice" : "/parent-practice";
  const localPracticeLabel = localChild ? "Open parent-guided practice" : "Set up local practice";
  const chartDays = useMemo(() => lastNDays(chartRange), [chartRange]);
  const completionTimeline = exerciseProgressQuery.data?.completions ?? [];
  const chartData = useMemo(() => chartDays.map((day) => {
    const localMoments = localAttempts.filter((attempt) => dateKey(attempt.createdAt) === day).length;
    const completedSets = completionTimeline.filter((completion) => dateKey(completion.completedAt) <= day).length;
    return { day, label: new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }), localMoments, completedSets };
  }), [chartDays, completionTimeline, localAttempts]);
  const activityTotal = chartData.reduce((total, day) => total + day.localMoments, 0);
  const latestCompletedSets = chartData.at(-1)?.completedSets ?? 0;
  const weeklySummary = useMemo(() => weeklyPracticeSummary(localAttempts), [localAttempts]);
  const weeklyMinutes = weeklySummary.reduce((total, day) => total + day.minutes, 0);
  const weeklyPracticeDays = weeklySummary.filter((day) => day.attempts > 0).length;
  const clinicianNote = useMemo(() => buildClinicianReviewNote(localChild?.targets ?? [], localAttempts), [localChild, localAttempts]);

  const exportClinicianNote = async () => {
    try {
      await navigator.clipboard.writeText(clinicianNote);
      setExportMessage("Parent review note copied. It contains no audio, transcript, score, diagnosis, or child name.");
    } catch {
      const blob = new Blob([clinicianNote], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "speechbuddy-parent-review-note.txt"; link.click();
      URL.revokeObjectURL(url);
      setExportMessage("Parent review note downloaded. Share it with a qualified SLP for review.");
    }
    trackEvent("dashboard_clinician_note_export", { attempt_count: localAttempts.length, practice_days: weeklyPracticeDays });
  };

  if (loading || (isAuthenticated && profileQuery.isLoading)) return <div className="flex min-h-screen items-center justify-center bg-violet-50"><div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" /></div>;

  return <div className="min-h-screen bg-[#fcfbff] pb-12">
    <header className="bg-gradient-to-r from-violet-700 via-purple-700 to-fuchsia-600 px-4 pb-16 pt-8 text-white">
      <div className="mx-auto max-w-4xl"><a href="/" className="text-sm font-bold text-white/80 hover:text-white">← Home</a><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold text-violet-100">Your practice snapshot</p><h1 className="text-3xl font-black sm:text-4xl">Progress Dashboard</h1><p className="mt-1 text-sm text-violet-100">Completion, parent-guided activity, and a helpful next step in one place.</p></div><a href={continueHref} aria-label={continueLabel} className="rounded-2xl bg-white px-4 py-3 text-sm font-black text-violet-700 shadow-lg transition-transform active:scale-95">Continue learning →</a></div></div>
    </header>

    <main className="mx-auto -mt-8 max-w-4xl space-y-5 px-4">
      {!isAuthenticated && <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 shadow-sm"><div><p className="font-black text-amber-900">Guest progress stays on this device</p><p className="text-sm text-amber-800">Sign in to carry exercise completion to another device.</p></div><a href={getLoginUrl()} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-black text-white">Sign in</a></div>}

      <DailyChallengeCard isAuthenticated={isAuthenticated} localChildId={localChild?.id} />

      <section aria-label="At a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat emoji="🎯" value={`${overallPercent}%`} label="Activity sets" tone="bg-white" /><Stat emoji="📅" value={localPracticeDays} label="Local practice days" tone="bg-blue-50" /><Stat emoji="📝" value={localAttempts.length} label="Parent marks" tone="bg-teal-50" /><Stat emoji="🔥" value={localStreak || profile?.currentStreak || 0} label="Practice-day streak" tone="bg-orange-50" /></section>

      <section className="rounded-[28px] border border-violet-100 bg-white p-5 shadow-[0_14px_36px_rgba(91,72,155,0.08)]"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-black tracking-wide text-violet-700">ACTIVITY SETS</p><h2 className="text-2xl font-black text-slate-900">{completedCount} of {CATEGORY_CARDS.length} categories complete</h2></div><span className="rounded-2xl bg-violet-50 px-3 py-2 text-lg font-black text-violet-700">{overallPercent}%</span></div><div className="mt-4 h-4 overflow-hidden rounded-full bg-violet-100" role="progressbar" aria-label="Overall activity-set completion" aria-valuenow={overallPercent} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full rounded-full bg-violet-600" initial={{ width: 0 }} animate={{ width: `${overallPercent}%` }} transition={{ duration: 0.45 }} /></div><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold text-slate-600">{nextCategory ? `Next set: ${nextCategory.emoji} ${nextCategory.label}` : "Every activity set is complete. Revisit a favourite or try a lesson."}</p><a href={continueHref} className="rounded-xl bg-violet-700 px-4 py-2 text-sm font-black text-white shadow-sm transition-transform active:scale-95">{nextCategory ? "Open next set" : "Explore lessons"}</a></div></section>

      <section><div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-xl font-black text-slate-900">Exercise status</h2><p className="text-sm text-slate-500">Completion is about finishing a practice set, not speech ability.</p></div><a href="/exercises" className="text-sm font-black text-violet-700">View exercises →</a></div><div className="grid gap-3 sm:grid-cols-2">{CATEGORY_CARDS.map((category, index) => { const complete = completedKeys.includes(category.key); const percent = complete ? 100 : 0; return <motion.a key={category.key} href={`/exercises?category=${category.key}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="block rounded-3xl border border-slate-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span aria-hidden="true" className={`grid h-11 w-11 place-items-center rounded-2xl text-2xl ${category.surface}`}>{category.emoji}</span><div><p className="font-black text-slate-900">{category.label}</p><p className="text-xs font-semibold text-slate-500">{complete ? "Set completed — revisit anytime" : "Ready for a short set"}</p></div></div><span className="font-black text-slate-700">{percent}%</span></div><div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${category.accent} transition-all duration-300`} style={{ width: `${percent}%` }} /></div></motion.a>; })}</div></section>

      <section className="rounded-[28px] border border-blue-100 bg-white p-5 shadow-[0_14px_36px_rgba(37,99,235,0.08)]" aria-labelledby="progress-over-time-title"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-black tracking-wide text-blue-700">PROGRESS OVER TIME</p><h2 id="progress-over-time-title" className="text-2xl font-black text-slate-900">Practice activity and completed sets</h2><p className="mt-1 text-sm text-slate-600">Hover or tap a point for its day. These charts show participation and completed activity sets, not speech performance.</p></div><div className="flex rounded-2xl bg-blue-50 p-1" role="group" aria-label="Chart date range">{CHART_RANGE_OPTIONS.map((range) => <button key={range} type="button" onClick={() => setChartRange(range)} aria-pressed={chartRange === range} className={`min-h-10 rounded-xl px-3 text-sm font-black transition ${chartRange === range ? "bg-blue-700 text-white shadow-sm" : "text-blue-800 hover:bg-white"}`}>{range}d</button>)}</div></div><p className="sr-only" aria-live="polite">Showing {activityTotal} local parent-marked practice moment{activityTotal === 1 ? "" : "s"} and {latestCompletedSets} completed activity set{latestCompletedSets === 1 ? "" : "s"} across the last {chartRange} days.</p><div className="mt-5 grid gap-5 lg:grid-cols-2"><div className="rounded-3xl border border-teal-100 bg-teal-50/50 p-3"><div className="flex items-baseline justify-between gap-2 px-2"><div><h3 className="font-black text-slate-900">Local practice moments</h3><p className="text-xs text-slate-600">Parent-marked activity by day</p></div><span className="text-lg font-black text-teal-700">{activityTotal}</span></div><div className="mt-3 h-52" data-testid="local-practice-trend-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}><CartesianGrid vertical={false} stroke="#dff5f0"/><XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><Tooltip cursor={{ fill: "rgba(13, 148, 136, 0.08)" }} formatter={(value) => [value, "Parent-marked moments"]}/><Bar dataKey="localMoments" fill="#0f766e" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div><div className="rounded-3xl border border-violet-100 bg-violet-50/50 p-3"><div className="flex items-baseline justify-between gap-2 px-2"><div><h3 className="font-black text-slate-900">Completed activity sets</h3><p className="text-xs text-slate-600">Cumulative account completion</p></div><span className="text-lg font-black text-violet-700">{latestCompletedSets}/{CATEGORY_CARDS.length}</span></div><div className="mt-3 h-52" data-testid="completion-timeline-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}><defs><linearGradient id="completedSetsFill" x1="0" x2="0" y1="0" y2="1"><stop offset="5%" stopColor="#6d28d9" stopOpacity={0.35}/><stop offset="95%" stopColor="#6d28d9" stopOpacity={0.03}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#ede9fe"/><XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} domain={[0, CATEGORY_CARDS.length]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [value, "Completed activity sets"]}/><Area type="stepAfter" dataKey="completedSets" stroke="#6d28d9" strokeWidth={3} fill="url(#completedSetsFill)" /></AreaChart></ResponsiveContainer></div></div></div><p className="mt-4 rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">Account completion dates are shown only when signed in. Local practice stays on this device and can be reviewed here without uploading recordings.</p></section>

      <section className="grid gap-5 md:grid-cols-2"><div className="rounded-[28px] border border-teal-100 bg-teal-50/70 p-5 shadow-sm"><p className="text-sm font-black tracking-wide text-teal-700">PARENT-GUIDED PRACTICE</p><h2 className="mt-1 text-2xl font-black text-slate-900">{localChild ? `${localChild.firstName}'s local activity` : "Set up local activity"}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{localChild ? `${localAttempts.length} parent-marked moments across ${localPracticeDays} practice day${localPracticeDays === 1 ? "" : "s"}. These are private practice notes, not an assessment.` : "Choose a target sound and keep recordings on this device by default."}</p><a href={localPracticeHref} className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-sm font-black text-white">{localPracticeLabel} →</a></div><div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-black tracking-wide text-orange-700">RECENT LOCAL ACTIVITY</p><h2 className="text-xl font-black text-slate-900">Latest parent notes</h2></div><a href="/practice-progress" className="text-sm font-black text-orange-700">More detail →</a></div>{recentLocalAttempts.length === 0 ? <p className="mt-4 rounded-2xl bg-orange-50 p-4 text-sm font-semibold text-orange-900">No local practice moments yet. Begin with one short parent-guided activity when it feels right.</p> : <ul className="mt-3 space-y-2">{recentLocalAttempts.map((attempt) => <li key={attempt.id} className="flex items-center justify-between gap-3 rounded-2xl bg-orange-50 px-3 py-2"><div className="min-w-0"><p className="font-black text-slate-900">{attempt.emoji} {attempt.word}</p><p className="text-xs text-slate-600">/{attempt.phoneme}/ · Parent mark: {attempt.outcome === "correct" ? "correct" : attempt.outcome === "approximate" ? "close" : attempt.outcome === "not_produced" ? "try again" : "skipped"}</p></div><span className="shrink-0 text-xs font-bold text-slate-500">{new Date(attempt.createdAt).toLocaleDateString()}</span></li>)}</ul>}</div></section>

      <section className="grid gap-5 md:grid-cols-2" aria-label="Parent weekly review"><div className="rounded-[28px] border border-indigo-100 bg-indigo-50/70 p-5 shadow-sm"><p className="text-sm font-black tracking-wide text-indigo-700">THIS WEEK</p><h2 className="mt-1 text-2xl font-black text-slate-900">Practice rhythm</h2><p className="mt-2 text-sm text-slate-600">{weeklyMinutes} minute{weeklyMinutes === 1 ? "" : "s"} across {weeklyPracticeDays} day{weeklyPracticeDays === 1 ? "" : "s"}. This describes participation, not speech performance.</p><div className="mt-4 grid grid-cols-7 gap-1">{weeklySummary.map((day) => <div key={day.day} className="text-center"><div className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-xs font-black ${day.attempts ? "bg-indigo-600 text-white" : "bg-white text-indigo-300"}`} title={`${day.attempts} parent-marked moments`}>{day.attempts || "·"}</div><p className="mt-1 text-[10px] font-bold text-slate-500">{new Date(`${day.day}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}</p></div>)}</div></div><div className="rounded-[28px] border border-sky-100 bg-sky-50/70 p-5 shadow-sm"><p className="text-sm font-black tracking-wide text-sky-700">FOR PROFESSIONAL REVIEW</p><h2 className="mt-1 text-2xl font-black text-slate-900">Prepare a parent note</h2><p className="mt-2 text-sm leading-6 text-slate-600">Copy or download a limited summary of selected targets and parent-marked practice moments. It never includes audio, transcripts, automated scores, diagnosis, or the child’s name.</p><button type="button" onClick={exportClinicianNote} className="mt-4 rounded-xl bg-sky-700 px-4 py-2 text-sm font-black text-white">Copy / download review note</button>{exportMessage && <p role="status" className="mt-3 text-xs font-bold text-sky-800">{exportMessage}</p>}</div></section>

      <section className="rounded-[28px] border border-slate-200 bg-white p-5 text-center"><p className="text-sm font-black text-violet-800">{simpleLanguage ? "Practice dashboard" : "SpeechBuddy supports practice, not assessment"}</p><p className="mt-1 text-sm text-slate-600">{simpleLanguage ? "Choose an activity and review parent notes. Ask an SLP when you need expert help." : "Use the dashboard to choose a comfortable next activity and review parent notes. It does not diagnose, score speech ability, or replace a speech-language professional."}</p><div className="mt-4 flex flex-wrap justify-center gap-3"><a href="/parent-practice" className="text-sm font-black text-violet-700 underline">{simpleLanguage ? "Settings" : "Parent settings"}</a><a href="/when-to-seek-help" className="text-sm font-black text-violet-700 underline">{simpleLanguage ? "Get professional help" : "When to seek professional help"}</a>{isAuthenticated && <span className="text-sm font-semibold text-slate-500">{unlockedRewards} account rewards unlocked</span>}</div></section>
    </main>
  </div>;
}
