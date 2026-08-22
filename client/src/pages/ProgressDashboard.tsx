import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";

const CATEGORY_CARDS = [
  { key: "rhyming", emoji: "🎵", label: "Rhyming Pairs", accent: "from-pink-500 to-rose-500" },
  { key: "sentences", emoji: "💬", label: "Sentence Repetition", accent: "from-blue-500 to-indigo-500" },
  { key: "twisters", emoji: "🌀", label: "Tongue Twisters", accent: "from-amber-400 to-orange-500" },
  { key: "pictures", emoji: "🖼️", label: "Picture Naming", accent: "from-emerald-400 to-teal-500" },
] as const;

const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";

function Stat({ emoji, value, label, tone }: { emoji: string; value: number | string; label: string; tone: string }) {
  return (
    <div className={`${tone} rounded-3xl p-4 shadow-sm border border-white/70`}>
      <p className="text-2xl">{emoji}</p>
      <p className="mt-1 text-2xl font-black text-gray-800">{value}</p>
      <p className="text-xs font-bold text-gray-600">{label}</p>
    </div>
  );
}

export default function ProgressDashboard() {
  const { isAuthenticated, loading } = useAuth();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const exerciseProgressQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });
  const rewardsQuery = trpc.rewards.list.useQuery(undefined, { enabled: isAuthenticated });
  const voiceHistoryQuery = trpc.voice.getHistory.useQuery(undefined, { enabled: isAuthenticated });
  const [guestCompleted, setGuestCompleted] = useState<string[]>([]);

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      setGuestCompleted(JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[]);
    } catch {
      setGuestCompleted([]);
    }
  }, [isAuthenticated]);

  const completedKeys = isAuthenticated ? (exerciseProgressQuery.data?.completedKeys ?? []) : guestCompleted;
  const completedCount = CATEGORY_CARDS.filter((category) => completedKeys.includes(category.key)).length;
  const overallPercent = Math.round((completedCount / CATEGORY_CARDS.length) * 100);
  const unlockedRewards = useMemo(
    () => (rewardsQuery.data ?? []).filter((reward) => reward.isUnlocked).length,
    [rewardsQuery.data],
  );
  const profile = profileQuery.data;
  const recentAttempts = voiceHistoryQuery.data?.slice(0, 3) ?? [];
  const nextCategory = CATEGORY_CARDS.find((category) => !completedKeys.includes(category.key));
  const continueHref = nextCategory ? `/exercises?category=${nextCategory.key}` : "/lessons";
  const continueLabel = nextCategory ? `Continue Learning: ${nextCategory.label} →` : "All exercises complete — explore lessons →";

  if (loading || (isAuthenticated && profileQuery.isLoading)) {
    return <div className="min-h-screen bg-violet-50 flex items-center justify-center"><div className="w-10 h-10 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" /></div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-white to-teal-50 pb-12">
      <header className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 px-4 pt-8 pb-16 text-white">
        <div className="max-w-4xl mx-auto">
          <a href="/" className="text-sm font-bold text-white/80 hover:text-white">← Home</a>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-violet-100">Your learning snapshot</p>
              <h1 className="text-3xl sm:text-4xl font-black">Progress Dashboard</h1>
              <p className="mt-1 text-sm text-violet-100">{profile?.childName ?? "My Child"}'s practice, all in one place.</p>
            </div>
            <a href={continueHref} aria-label={continueLabel} className="rounded-2xl bg-white px-4 py-3 text-sm font-black text-violet-700 shadow-lg transition-transform active:scale-95">Continue Learning →</a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 -mt-8 space-y-5">
        {!isAuthenticated && (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div><p className="font-black text-amber-900">Guest progress stays on this device</p><p className="text-sm text-amber-800">Sign in to save your dashboard across devices.</p></div>
            <a href={getLoginUrl()} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-black text-white">Sign in</a>
          </div>
        )}

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat emoji="🎯" value={`${overallPercent}%`} label="Exercise progress" tone="bg-white" />
          <Stat emoji="🔥" value={profile?.currentStreak ?? 0} label="Day streak" tone="bg-orange-50" />
          <Stat emoji="⭐" value={profile?.availableStars ?? 0} label="Stars ready" tone="bg-yellow-50" />
          <Stat emoji="🎁" value={unlockedRewards} label="Rewards unlocked" tone="bg-teal-50" />
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-md border border-violet-100">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-sm font-black text-violet-600">OVERALL EXERCISE JOURNEY</p><h2 className="text-2xl font-black text-gray-800">{completedCount} of {CATEGORY_CARDS.length} categories complete</h2></div>
            <span className="rounded-2xl bg-violet-100 px-3 py-2 text-lg font-black text-violet-700">{overallPercent}%</span>
          </div>
          <div className="mt-4 h-4 overflow-hidden rounded-full bg-violet-100"><motion.div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" initial={{ width: 0 }} animate={{ width: `${overallPercent}%` }} transition={{ duration: 0.45 }} /></div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold text-gray-600">{nextCategory ? `Next up: ${nextCategory.emoji} ${nextCategory.label}` : "Wonderful work — every exercise category is complete!"}</p><a href={continueHref} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-black text-white shadow-sm transition-transform active:scale-95">{nextCategory ? "Continue Learning" : "Try New Lessons"}</a></div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-xl font-black text-gray-800">Category progress</h2><p className="text-sm text-gray-500">Each completed category fills its progress bar.</p></div><a href="/exercises" className="text-sm font-black text-violet-600">View exercises →</a></div>
          <div className="grid sm:grid-cols-2 gap-3">
            {CATEGORY_CARDS.map((category, index) => {
              const complete = completedKeys.includes(category.key);
              const percent = complete ? 100 : 0;
              return <motion.a key={category.key} href="/exercises" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="block rounded-3xl bg-white p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="text-3xl">{category.emoji}</span><div><p className="font-black text-gray-800">{category.label}</p><p className="text-xs font-semibold text-gray-500">{complete ? "Completed — keep practising!" : "Ready for practice"}</p></div></div><span className="font-black text-gray-700">{percent}%</span></div>
                <div className="mt-3 h-2.5 rounded-full bg-gray-100 overflow-hidden"><div className={`h-full rounded-full bg-gradient-to-r ${category.accent} transition-all duration-300`} style={{ width: `${percent}%` }} /></div>
              </motion.a>;
            })}
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-rose-50 p-5 border border-orange-100 shadow-sm"><p className="text-sm font-black text-orange-600">STREAK MOMENTUM</p><h2 className="mt-1 text-2xl font-black text-gray-800">{profile?.currentStreak ?? 0} day{(profile?.currentStreak ?? 0) === 1 ? "" : "s"} in a row</h2><p className="mt-2 text-sm text-gray-600">Best streak: <strong>{profile?.longestStreak ?? 0} days</strong>. A little practice today keeps the rhythm going.</p><a href="/voice" className="inline-block mt-4 rounded-xl bg-orange-500 px-4 py-2 text-sm font-black text-white">Practise a word →</a></div>
          <div className="rounded-3xl bg-white p-5 border border-teal-100 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-sm font-black text-teal-600">RECENT VOICE PRACTICE</p><h2 className="text-xl font-black text-gray-800">Your latest tries</h2></div><a href="/voice" className="text-sm font-black text-teal-600">Open voice →</a></div>{recentAttempts.length === 0 ? <p className="mt-4 rounded-2xl bg-teal-50 p-4 text-sm font-semibold text-teal-800">No voice attempts yet. Try a word to see your recent practice here.</p> : <div className="mt-3 space-y-2">{recentAttempts.map((attempt, index) => <div key={attempt.id ?? index} className="flex items-center justify-between rounded-2xl bg-teal-50 px-3 py-2"><span className="font-black text-gray-800">🎤 {attempt.targetWord}</span><span className="font-black text-teal-700">{attempt.score ?? 0}%</span></div>)}</div>}</div>
        </section>
      </main>
    </div>
  );
}
