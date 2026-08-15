import React, { useState } from "react";
import { Link } from "wouter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { trpc } from "@/lib/trpc";
import { trackEvent } from "@/lib/analytics";

function RecentActivity({ userId }: { userId: number }) {
  const { data: history, isLoading } = trpc.voice.getHistory.useQuery();

  if (isLoading)
    return (
      <p className="text-xs text-gray-400 animate-pulse">Loading recent activity…</p>
    );
  if (!history || history.length === 0)
    return (
      <p className="text-xs text-gray-400">No recent voice attempts yet.</p>
    );

  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-600 mb-2 uppercase tracking-wide">
        🕐 Recent Activity
      </h4>
      <ul className="space-y-2">
        {history.slice(0, 5).map((attempt) => {
          const score = attempt.score ?? 0;
          const color =
            score >= 90
              ? "text-green-600 bg-green-50"
              : score >= 70
              ? "text-blue-600 bg-blue-50"
              : score >= 40
              ? "text-yellow-600 bg-yellow-50"
              : "text-red-600 bg-red-50";
          return (
            <li
              key={attempt.id}
              className="flex items-center gap-3 bg-white rounded-xl px-3 py-2 shadow-sm border border-gray-100"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${color}`}
              >
                {score}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 capitalize truncate">
                  {attempt.targetWord}
                </p>
                {attempt.transcription && (
                  <p className="text-xs text-gray-400 truncate">
                    Heard: &ldquo;{attempt.transcription}&rdquo;
                  </p>
                )}
              </div>
              <span className="text-xs text-gray-400 flex-shrink-0">
                {new Date(attempt.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const MILESTONE_EMOJIS: Record<number, string> = {
  3: "🌱",
  7: "⭐",
  14: "🔥",
  30: "💎",
  60: "🏆",
  100: "👑",
};

function ScoreRing({ score }: { score: number | null }) {
  if (score === null) return <span className="text-gray-400 text-sm">—</span>;
  const color =
    score >= 90
      ? "#22c55e"
      : score >= 70
      ? "#3b82f6"
      : score >= 40
      ? "#f59e0b"
      : "#ef4444";
  return (
    <span
      className="inline-flex items-center justify-center w-10 h-10 rounded-full text-white text-xs font-bold"
      style={{ background: color }}
    >
      {score}
    </span>
  );
}

type Profile = {
  id: number;
  userId: number;
  childName: string;
  totalStars: number;
  spentStars: number;
  availableStars: number;
  currentStreak: number;
  longestStreak: number;
  exercisesCompleted: number;
  avatarEmoji: string | null;
  milestonesEarned: number;
  milestones: number[];
  voiceStats: {
    totalAttempts: number;
    averageScore: number | null;
    bestWord: string | null;
    bestScore: number | null;
  };
  weeklyActivity: { date: string; attempts: number }[];
};

function ProfileCard({ profile }: { profile: Profile }) {
  const [expanded, setExpanded] = useState(false);

  const availableStars = profile.totalStars - profile.spentStars;
  const weeklyTotal = profile.weeklyActivity.reduce(
    (sum, d) => sum + d.attempts,
    0
  );

  // Format dates for chart labels (Mon, Tue…)
  const chartData = profile.weeklyActivity.map((d) => ({
    day: new Date(d.date + "T00:00:00Z").toLocaleDateString("en-US", {
      weekday: "short",
    }),
    attempts: d.attempts,
  }));

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden transition-all duration-300">
      {/* ── Card Header ── */}
      <div className="p-5">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-2xl shadow">
            {profile.avatarEmoji ?? "🌟"}
          </div>

          {/* Name + streak */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-800 truncate">
              {profile.childName}
            </h3>
            <div className="flex items-center gap-1 text-orange-500 font-semibold text-sm">
              🔥 {profile.currentStreak} day streak
            </div>
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => {
              setExpanded((v) => !v);
              trackEvent("parent_dashboard_expand_profile", {
                child_name: profile.childName,
              });
            }}
            className="text-gray-400 hover:text-purple-600 transition-colors p-1 rounded-full"
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            <svg
              className={`w-5 h-5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {/* ── Stat Pills ── */}
        <div className="grid grid-cols-4 gap-2 mt-4">
          <StatPill emoji="⭐" value={availableStars} label="Stars" color="yellow" />
          <StatPill emoji="📚" value={profile.exercisesCompleted} label="Exercises" color="blue" />
          <StatPill emoji="🎤" value={profile.voiceStats.totalAttempts} label="Voice" color="green" />
          <StatPill emoji="🏅" value={profile.milestonesEarned} label="Badges" color="purple" />
        </div>
      </div>

      {/* ── Expanded Detail ── */}
      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-5">
          {/* Voice Stats */}
          <div>
            <h4 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
              🎤 Voice Practice
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <DetailCard
                label="Avg Score"
                value={
                  profile.voiceStats.averageScore !== null ? (
                    <ScoreRing score={profile.voiceStats.averageScore} />
                  ) : (
                    <span className="text-gray-400 text-sm">—</span>
                  )
                }
              />
              <DetailCard
                label="Best Word"
                value={
                  <span className="text-sm font-bold text-purple-700 capitalize">
                    {profile.voiceStats.bestWord ?? "—"}
                  </span>
                }
              />
              <DetailCard
                label="Best Score"
                value={<ScoreRing score={profile.voiceStats.bestScore} />}
              />
            </div>
          </div>

          {/* Milestone Badges */}
          <div>
            <h4 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
              🏅 Streak Badges
            </h4>
            {profile.milestones.length === 0 ? (
              <p className="text-sm text-gray-400">No badges earned yet — keep practising!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.milestones.map((m) => (
                  <span
                    key={m}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold border border-orange-200"
                  >
                    {MILESTONE_EMOJIS[m] ?? "🏅"} {m}-Day
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Activity Chart */}
          <div>
            <h4 className="text-sm font-semibold text-gray-600 mb-1 uppercase tracking-wide">
              📅 Voice Activity This Week
              <span className="ml-2 text-purple-600 font-bold normal-case">
                {weeklyTotal} attempt{weeklyTotal !== 1 ? "s" : ""}
              </span>
            </h4>
            {weeklyTotal === 0 ? (
              <p className="text-sm text-gray-400 py-2">
                No voice exercises this week yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "#9ca3af" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#9ca3af" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "none",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [
                      `${value} attempt${value !== 1 ? "s" : ""}`,
                      "Voice",
                    ]}
                  />
                  <Bar
                    dataKey="attempts"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Longest Streak */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>🏆 Longest streak:</span>
            <span className="font-bold text-orange-500">
              {profile.longestStreak} day{profile.longestStreak !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Recent Voice Activity */}
          <RecentActivity userId={profile.userId} />
        </div>
      )}
    </div>
  );
}

function StatPill({
  emoji,
  value,
  label,
  color,
}: {
  emoji: string;
  value: number;
  label: string;
  color: "yellow" | "blue" | "green" | "purple";
}) {
  const colorMap = {
    yellow: "bg-yellow-50 text-yellow-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    purple: "bg-purple-50 text-purple-700",
  };
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl py-2 px-1 ${colorMap[color]}`}
    >
      <span className="text-base">{emoji}</span>
      <span className="text-sm font-bold leading-none">{value}</span>
      <span className="text-xs opacity-70 leading-none mt-0.5">{label}</span>
    </div>
  );
}

function DetailCard({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl p-3 text-center shadow-sm border border-gray-100">
      <div className="flex justify-center mb-1">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

export default function ParentDashboard() {
  const { data: profiles, isLoading, error } = trpc.parent.getAllProfiles.useQuery();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-4 pt-10 pb-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <Link href="/">
              <button className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Parent Dashboard</h1>
              <p className="text-white/80 text-sm">
                Track all child profiles at a glance
              </p>
            </div>
            <Link
              href="/delete-account"
              className="ml-auto rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              Account & Privacy
            </Link>
          </div>

          {/* Summary bar */}
          {profiles && profiles.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <SummaryCard
                label="Profiles"
                value={profiles.length}
                emoji="👦"
              />
              <SummaryCard
                label="Total Exercises"
                value={profiles.reduce(
                  (s, p) => s + p.exercisesCompleted,
                  0
                )}
                emoji="📚"
              />
              <SummaryCard
                label="Voice Attempts"
                value={profiles.reduce(
                  (s, p) => s + p.voiceStats.totalAttempts,
                  0
                )}
                emoji="🎤"
              />
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <div className="w-10 h-10 border-4 border-purple-300 border-t-purple-600 rounded-full animate-spin mb-3" />
            <p className="text-sm">Loading profiles…</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm text-center">
            Could not load profiles. Please try again.
          </div>
        )}

        {!isLoading && profiles && profiles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <span className="text-5xl mb-4">👶</span>
            <p className="text-lg font-semibold text-gray-600">
              No child profiles yet
            </p>
            <p className="text-sm mt-1">
              Profiles are created automatically when a child logs in and
              completes their first exercise.
            </p>
            <Link href="/">
              <button className="mt-6 px-5 py-2 bg-purple-600 text-white rounded-full text-sm font-semibold hover:bg-purple-700 transition-colors">
                Go to Home
              </button>
            </Link>
          </div>
        )}

        {profiles && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profiles.map((profile) => (
              <ProfileCard key={profile.id} profile={profile} />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center py-6 text-xs text-gray-400">
        <a
          href="https://speechbuddy.org"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-purple-500 transition-colors"
        >
          speechbuddy.org
        </a>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  emoji,
}: {
  label: string;
  value: number;
  emoji: string;
}) {
  return (
    <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center">
      <div className="text-xl">{emoji}</div>
      <div className="text-lg font-bold leading-none">{value}</div>
      <div className="text-xs text-white/80 mt-0.5">{label}</div>
    </div>
  );
}
