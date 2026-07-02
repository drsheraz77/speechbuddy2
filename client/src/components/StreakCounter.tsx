import { motion } from "framer-motion";

const MILESTONES = [3, 7, 14, 30, 60, 100] as const;

function getNextMilestone(streak: number): number {
  return MILESTONES.find((m) => m > streak) ?? 100;
}

function getPrevMilestone(streak: number): number {
  const prev = [...MILESTONES].reverse().find((m) => m <= streak);
  return prev ?? 0;
}

interface StreakCounterProps {
  streak: number;
  compact?: boolean;
  streakFreezeActive?: boolean;
}

export default function StreakCounter({ streak, compact = false, streakFreezeActive = false }: StreakCounterProps) {
  const next = getNextMilestone(streak);
  const prev = getPrevMilestone(streak);
  const progress = next === prev ? 100 : Math.min(100, ((streak - prev) / (next - prev)) * 100);
  const isAtMilestone = (MILESTONES as readonly number[]).includes(streak);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <motion.span
          animate={streak > 0 ? { scale: [1, 1.2, 1] } : {}}
          transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
          className="text-2xl"
        >
          🔥
        </motion.span>
        <span className="text-2xl font-black text-white">{streak}</span>
        {streakFreezeActive && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="text-xl"
            title="Streak Freeze Active"
          >
            🛡️
          </motion.span>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-orange-400 to-red-500 rounded-3xl p-5 shadow-xl text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <motion.span
            animate={
              streak > 0
                ? {
                    scale: [1, 1.25, 1],
                    rotate: [0, -8, 8, 0],
                  }
                : {}
            }
            transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
            className="text-4xl drop-shadow"
          >
            🔥
          </motion.span>
          <div>
            <p className="text-xs font-bold text-orange-100 uppercase tracking-widest">
              Day Streak
            </p>
            <motion.p
              key={streak}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="text-5xl font-black leading-none"
            >
              {streak}
            </motion.p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAtMilestone && streak > 0 && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="bg-white/20 rounded-2xl px-3 py-1.5 text-center"
            >
              <p className="text-xs font-bold text-orange-100">Milestone!</p>
              <p className="text-xl">{getMilestoneBadgeEmoji(streak)}</p>
            </motion.div>
          )}
          {streakFreezeActive && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="bg-blue-400/30 rounded-2xl px-3 py-1.5 text-center border border-blue-300/40"
              title="Streak Freeze Active"
            >
              <p className="text-xs font-bold text-blue-100">Protected!</p>
              <p className="text-xl">🛡️</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Progress bar to next milestone */}
      <div className="mt-1">
        <div className="flex justify-between text-xs text-orange-100 font-semibold mb-1">
          <span>{streak} days</span>
          <span>Next: {next} days 🎯</span>
        </div>
        <div className="h-3 bg-white/20 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-white rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-orange-100 mt-1 text-center font-medium">
          {next - streak === 0
            ? "🏆 Milestone reached!"
            : `${next - streak} more day${next - streak !== 1 ? "s" : ""} to reach ${next}-day badge`}
        </p>
      </div>
    </div>
  );
}

export function getMilestoneBadgeEmoji(milestone: number): string {
  const map: Record<number, string> = {
    3: "🌱",
    7: "⭐",
    14: "🌟",
    30: "🏅",
    60: "🥇",
    100: "🏆",
  };
  return map[milestone] ?? "🎖️";
}

export function getMilestoneBadgeName(milestone: number): string {
  const map: Record<number, string> = {
    3: "First Steps",
    7: "One Week Wonder",
    14: "Two Week Champion",
    30: "Monthly Master",
    60: "Two Month Hero",
    100: "Century Legend",
  };
  return map[milestone] ?? `${milestone}-Day Badge`;
}
