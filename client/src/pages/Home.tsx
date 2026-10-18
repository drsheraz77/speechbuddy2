import { useAuth } from "@/_core/hooks/useAuth";
import MilestoneCelebrationModal from "@/components/MilestoneCelebrationModal";
import StreakCounter from "@/components/StreakCounter";
import { getLoginUrl } from "@/const";
import { trackExerciseComplete, trackMilestoneReached } from "@/lib/analytics";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { DonationModal } from "@/components/DonationModal";

const HOME_DOCUMENT_TITLE = "SpeechBuddy | Parent-Guided Speech Practice for Kids";

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const [pendingMilestone, setPendingMilestone] = useState<number | null>(null);
  const lastStarsEarned = { current: 0 };

  // Guest local state (shown when not logged in)
  const [guestStars, setGuestStars] = useState(0);
  const [guestExercises, setGuestExercises] = useState(0);
  const [guestStreak, setGuestStreak] = useState(0);
  const [guestSaving, setGuestSaving] = useState(false);

  const profileQuery = trpc.profile.get.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const completeExercise = trpc.profile.completeExercise.useMutation({
    onSuccess: (data) => {
      profileQuery.refetch();
      trackExerciseComplete({
        starsEarned: lastStarsEarned.current,
        currentStreak: data.profile.currentStreak,
        newMilestone: data.newMilestone,
      });
      if (data.newMilestone !== null) {
        setPendingMilestone(data.newMilestone);
        trackMilestoneReached(data.newMilestone);
      }
    },
  });

  const profile = profileQuery.data;
  const [donationOpen, setDonationOpen] = useState(false);

  // Derived display values — use real profile for logged-in users, local state for guests
  const displayStars = isAuthenticated ? (profile?.availableStars ?? 0) : guestStars;
  const displayExercises = isAuthenticated ? (profile?.exercisesCompleted ?? 0) : guestExercises;
  const displayBadges = isAuthenticated ? (profile?.earnedMilestones?.length ?? 0) : 0;
  const displayStreak = isAuthenticated ? (profile?.currentStreak ?? 0) : guestStreak;
  const displayFreezeActive = isAuthenticated ? (profile?.streakFreezeActive ?? false) : false;
  const displayName = isAuthenticated ? (profile?.childName ?? "My Child") : "Guest";

  useEffect(() => {
    document.title = HOME_DOCUMENT_TITLE;
  }, []);

  const handleGuestExercise = (stars: number) => {
    setGuestSaving(true);
    setTimeout(() => {
      setGuestStars((s) => s + stars);
      setGuestExercises((e) => e + 1);
      setGuestStreak((s) => s + 1);
      setGuestSaving(false);
    }, 600);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-purple-100 to-white">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-10 h-10 border-4 border-purple-400 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <>
      <MilestoneCelebrationModal
        milestone={pendingMilestone}
        onClose={() => setPendingMilestone(null)}
      />
      <DonationModal open={donationOpen} onOpenChange={setDonationOpen} />

      <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-500 px-4 pt-8 pb-6">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-purple-200 text-sm font-semibold">Hello there!</p>
                <h1 className="text-white text-2xl font-black">
                  {displayName} 👋
                </h1>
                <h2 className="mt-1 text-sm font-bold text-purple-100">
                  Four activities, twelve lessons, themed Word Paths, and parent-guided practice
                </h2>
              </div>
              <motion.div
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="text-5xl"
                role="img"
                aria-label="SpeechBuddy's friendly owl mascot"
              >
                🦉
              </motion.div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-white/20 rounded-2xl p-3 text-center">
                <p className="text-2xl font-black text-white">⭐ {displayStars}</p>
                <p className="text-xs text-purple-200 font-semibold">Stars</p>
              </div>
              <div className="bg-white/20 rounded-2xl p-3 text-center">
                <p className="text-2xl font-black text-white">📚 {displayExercises}</p>
                <p className="text-xs text-purple-200 font-semibold">Exercises</p>
              </div>
              <div className="bg-white/20 rounded-2xl p-3 text-center">
                <p className="text-2xl font-black text-white">🏅 {displayBadges}</p>
                <p className="text-xs text-purple-200 font-semibold">Badges</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto px-4 py-5 space-y-5">

          {/* ── Guest hero CTA ── */}
          {!isAuthenticated && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
              className="relative overflow-hidden bg-gradient-to-br from-purple-600 via-purple-500 to-pink-500 rounded-3xl p-6 shadow-xl"
            >
              {/* decorative blobs */}
              <div className="absolute -top-6 -right-6 w-28 h-28 bg-white/10 rounded-full" />
              <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-white/10 rounded-full" />

              <div className="relative z-10">
                <p className="text-purple-200 text-xs font-bold uppercase tracking-widest mb-1">
                  No account needed
                </p>
                <h2 className="text-white text-2xl font-black leading-tight mb-2">
                  Start practising<br />right now! 🎉
                </h2>
                <p className="text-purple-100 text-sm mb-5">
                  Parent-selected practice with local recordings and private parent check-ins.
                </p>

                {/* Primary CTA */}
                <motion.a
                  href="/voice"
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center justify-center gap-2 w-full bg-white text-purple-700 font-black text-base rounded-2xl py-3.5 shadow-md hover:bg-purple-50 transition-colors"
                >
                  <span className="text-xl">🎤</span>
                  Set Up Local Practice
                  <span className="text-lg">→</span>
                </motion.a>

                {/* Secondary: sign in */}
                <div className="flex items-center justify-center gap-2 mt-3">
                  <span className="text-purple-200 text-xs">Already have an account?</span>
                  <a
                    href={getLoginUrl()}
                    className="text-white text-xs font-black underline underline-offset-2 hover:text-purple-100 transition-colors"
                  >
                    Sign In
                  </a>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Streak Counter ── */}
          <StreakCounter streak={displayStreak} streakFreezeActive={displayFreezeActive} />

          {/* ── Daily Practice ── */}
          <div className="bg-white rounded-3xl p-5 shadow-md border border-purple-100">
            <h2 className="text-lg font-black text-gray-800 mb-1">Daily Practice</h2>
            <p className="text-sm text-gray-500 mb-4">
              {isAuthenticated
                ? "Complete an exercise to build your streak and earn stars!"
                : "Try an exercise — sign in to save your progress!"}
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { stars: 1, label: "Good try! 👍", color: "from-blue-400 to-blue-500" },
                { stars: 2, label: "Great job! 🎉", color: "from-green-400 to-green-500" },
                { stars: 3, label: "Perfect! 🏆", color: "from-yellow-400 to-orange-500" },
              ].map(({ stars, label, color }) => (
                <motion.button
                  key={stars}
                  whileTap={{ scale: 0.94 }}
                  disabled={isAuthenticated ? completeExercise.isPending : guestSaving}
                  onClick={() => {
                    if (isAuthenticated) {
                      lastStarsEarned.current = stars;
                      completeExercise.mutate({ starsEarned: stars });
                    } else {
                      handleGuestExercise(stars);
                    }
                  }}
                  className={`bg-gradient-to-br ${color} text-white font-black rounded-2xl py-3 px-2 text-center shadow-md disabled:opacity-60 text-xs`}
                >
                  <div className="text-2xl mb-1">{"⭐".repeat(stars)}</div>
                  {label}
                </motion.button>
              ))}
            </div>
            {(completeExercise.isPending || guestSaving) && (
              <p className="text-center text-purple-500 text-sm mt-3 font-semibold animate-pulse">
                {isAuthenticated ? "Saving…" : "Nice work! ✨"}
              </p>
            )}
            <a href="/daily-practice" className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-3 text-sm font-black text-white shadow-sm active:scale-95 transition-transform">
              <span aria-hidden="true">🗓️</span> Start a guided routine
            </a>
          </div>

          {/* ── Milestone badges earned (logged-in only) ── */}
          {isAuthenticated && (profile?.earnedMilestones?.length ?? 0) > 0 && (
            <div className="bg-white rounded-3xl p-5 shadow-md border border-yellow-100">
              <h2 className="text-lg font-black text-gray-800 mb-3">🏅 Streak Badges</h2>
              <div className="flex flex-wrap gap-3">
                {profile!.earnedMilestones.map((m) => (
                  <motion.div
                    key={m}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="flex flex-col items-center bg-yellow-50 rounded-2xl p-3 min-w-[64px]"
                  >
                    <span className="text-3xl">{getBadgeEmoji(m)}</span>
                    <span className="text-xs font-bold text-gray-600 mt-1 text-center leading-tight">
                      {m} days
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* ── Navigation links ── */}
          <div className="grid grid-cols-2 gap-3 pb-3">
            <a
              href="/progress"
              className="bg-gradient-to-br from-green-400 to-teal-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">📊</div>
              Progress & Shop
            </a>
            <a
              href="/dashboard"
              className="bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">📈</div>
              My Dashboard
            </a>
            <a
              href="/parent-practice"
              className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">🎤</div>
              Parent Practice Setup
            </a>
            <a
              href="/exercises"
              className="bg-gradient-to-br from-purple-400 to-purple-600 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">🎯</div>
              Exercises
            </a>
            <a
              href="/lessons"
              className="bg-gradient-to-br from-pink-400 to-rose-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">📘</div>
              New Lessons
            </a>
            <a
              href="/stories"
              className="bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">📚</div>
              Story Mode
            </a>
            <a
              href="/word-paths"
              className="bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">🧩</div>
              Word Path
            </a>
            <a
              href="/practice-progress"
              className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform"
            >
              <div className="text-3xl mb-1">👨‍👩‍👧</div>
              Parent Practice View
            </a>
            <a
              href="/video-modeling"
              className="col-span-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform flex items-center justify-center gap-3"
            >
              <span className="text-3xl">🎬</span>
              <div>
                <div className="text-base">Sing-Along Videos</div>
                <div className="text-xs font-semibold opacity-80">Watch &amp; imitate nursery rhymes</div>
              </div>
            </a>
          </div>

          {/* ── Donate button ── */}
          <button
            onClick={() => setDonationOpen(true)}
            className="w-full bg-gradient-to-r from-pink-400 to-purple-500 text-white font-black rounded-2xl p-4 text-center shadow-md active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            <span className="text-xl">❤️</span>
            Support SpeechBuddy
          </button>

          {/* ── Domain and policy footer ── */}
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 pb-6 text-center">
            <a
              href="https://speechbuddy.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-400 font-semibold text-xs underline underline-offset-2 hover:text-pink-400 transition-colors"
            >
              speechbuddy.org
            </a>
            <a
              href="/privacy"
              className="text-purple-400 font-semibold text-xs underline underline-offset-2 hover:text-pink-400 transition-colors"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

function getBadgeEmoji(milestone: number): string {
  const map: Record<number, string> = {
    3: "🌱", 7: "⭐", 14: "🌟", 30: "🏅", 60: "🥇", 100: "🏆",
  };
  return map[milestone] ?? "🎖️";
}
