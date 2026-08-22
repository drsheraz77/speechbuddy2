import { useAuth } from "@/_core/hooks/useAuth";
import { getMilestoneBadgeEmoji, getMilestoneBadgeName } from "@/components/StreakCounter";
import { trackRewardPurchase } from "@/lib/analytics";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

// ─── Milestone badge definitions ──────────────────────────────────────────────

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;
const EXERCISE_PROGRESS_KEYS = ["rhyming", "sentences", "twisters", "pictures"] as const;
const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";
const EXERCISE_PROGRESS_CARDS = [
  { key: "rhyming", emoji: "🎵", label: "Rhyming Pairs" },
  { key: "sentences", emoji: "💬", label: "Sentence Repetition" },
  { key: "twisters", emoji: "🌀", label: "Tongue Twisters" },
  { key: "pictures", emoji: "🖼️", label: "Picture Naming" },
] as const;

function ExerciseCompletionCard() {
  const { isAuthenticated } = useAuth();
  const progressQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });
  const [guestCompletedKeys, setGuestCompletedKeys] = useState<string[]>([]);

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[];
      setGuestCompletedKeys(saved);
    } catch {
      setGuestCompletedKeys([]);
    }
  }, [isAuthenticated]);

  const completedKeys = isAuthenticated ? (progressQuery.data?.completedKeys ?? []) : guestCompletedKeys;
  const completedCount = EXERCISE_PROGRESS_KEYS.filter((key) => completedKeys.includes(key)).length;
  const percent = Math.round((completedCount / EXERCISE_PROGRESS_KEYS.length) * 100);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-md border border-purple-100">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-gray-800">🎯 Exercise Checklist</h3>
          <p className="text-xs text-gray-500 mt-0.5">{completedCount} of {EXERCISE_PROGRESS_KEYS.length} activity types completed</p>
        </div>
        <span className="bg-purple-100 text-purple-700 font-black text-sm px-3 py-1.5 rounded-xl">{percent}%</span>
      </div>
      <div className="mt-4 h-3 rounded-full bg-purple-100 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300" style={{ width: `${percent}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        {EXERCISE_PROGRESS_CARDS.map((item) => {
          const complete = completedKeys.includes(item.key);
          const categoryPercent = complete ? 100 : 0;
          return <div key={item.key} className={`rounded-2xl border px-3 py-2.5 ${complete ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-100"}`}>
            <div className="flex items-center gap-2">
              <span className="text-xl">{item.emoji}</span>
              <span className={`flex-1 text-xs font-black leading-tight ${complete ? "text-green-700" : "text-gray-500"}`}>{complete ? "✓ " : ""}{item.label}</span>
              <span className={`text-[10px] font-black ${complete ? "text-green-700" : "text-gray-500"}`}>{categoryPercent}%</span>
            </div>
            <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${complete ? "bg-green-200" : "bg-gray-200"}`}>
              <div className={`h-full rounded-full transition-all duration-300 ${complete ? "bg-green-500" : "bg-gray-300"}`} style={{ width: `${categoryPercent}%` }} />
            </div>
          </div>;
        })}
      </div>
      <a href="/exercises" className="inline-block mt-4 text-sm font-black text-purple-600 hover:text-purple-800">Continue exercises →</a>
    </div>
  );
}


// ─── Share Achievement Modal ───────────────────────────────────────────────────

function ShareAchievementModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const generateCard = trpc.share.generateCard.useMutation();
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen && !cardUrl && !generateCard.isPending) {
      generateCard.mutate(undefined, {
        onSuccess: (data) => setCardUrl(data.url),
        onError: (err) => toast.error(err.message ?? "Could not generate card"),
      });
    }
    if (!isOpen) onClose();
  };

  const handleDownload = async () => {
    if (!cardUrl) return;
    try {
      const response = await fetch(cardUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "speechbuddy-achievement.png";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("📸 Image saved! Open your camera roll to share on Instagram.");
    } catch {
      window.open(cardUrl, "_blank");
    }
  };

  const handleWebShare = async () => {
    if (!cardUrl) return;
    try {
      const response = await fetch(cardUrl);
      const blob = await response.blob();
      const file = new File([blob], "speechbuddy-achievement.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "My SpeechBuddy Achievement!",
          text: "Check out my speech practice progress on SpeechBuddy! 🔥⭐ speechbuddy.org",
        });
      } else {
        handleDownload();
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        handleDownload();
      }
    }
  };

  const handleCopyLink = async () => {
    const textToCopy = cardUrl
      ? `Check out my SpeechBuddy achievement! 🔥⭐ speechbuddy.org`
      : "https://speechbuddy.org";
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      toast.success("🔗 Copied! Paste it in your Instagram story caption.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-sm rounded-3xl p-0 overflow-hidden">
        <DialogHeader className="bg-gradient-to-r from-purple-600 to-pink-500 px-5 pt-5 pb-4">
          <DialogTitle className="text-white text-xl font-black">📸 Share Your Achievement!</DialogTitle>
          <DialogDescription className="text-purple-100 text-sm">
            Your personalised card is ready to share on Instagram.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {/* Card preview */}
          <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
            {generateCard.isPending && (
              <div className="flex flex-col items-center gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-10 h-10 border-4 border-purple-400 border-t-transparent rounded-full"
                />
                <p className="text-purple-600 font-semibold text-sm">Creating your card…</p>
              </div>
            )}
            {generateCard.isError && (
              <div className="text-center p-4">
                <p className="text-4xl mb-2">⚠️</p>
                <p className="text-gray-600 text-sm">Could not generate card. Try again.</p>
                <button
                  onClick={() => generateCard.mutate(undefined, { onSuccess: (d) => setCardUrl(d.url) })}
                  className="mt-3 bg-purple-500 text-white font-bold px-4 py-2 rounded-xl text-sm"
                >
                  Retry
                </button>
              </div>
            )}
            {cardUrl && (
              <motion.img
                src={cardUrl}
                alt="Achievement card"
                className="w-full h-full object-cover"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              />
            )}
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleWebShare}
              disabled={!cardUrl}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black rounded-2xl py-3 text-sm disabled:opacity-50 active:scale-95 transition-transform"
            >
              📲 Share
            </button>
            <button
              onClick={handleDownload}
              disabled={!cardUrl}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-400 to-teal-500 text-white font-black rounded-2xl py-3 text-sm disabled:opacity-50 active:scale-95 transition-transform"
            >
              ⬇️ Download
            </button>
          </div>

          <button
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl py-3 text-sm transition-colors active:scale-95"
          >
            {copied ? "✅ Copied!" : "🔗 Copy speechbuddy.org link"}
          </button>

          <p className="text-center text-xs text-gray-400">
            Save the image, then open Instagram → New Post or Story → select from camera roll.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Reward Shop ──────────────────────────────────────────────────────────────

function RewardShop() {
  const utils = trpc.useUtils();
  const rewardsQuery = trpc.rewards.list.useQuery();
  const profileQuery = trpc.profile.get.useQuery();
  const [purchasing, setPurchasing] = useState<number | null>(null);

  const purchaseMutation = trpc.rewards.purchase.useMutation({
    onMutate: (vars) => setPurchasing(vars.itemId),
    onSuccess: (updatedProfile, vars) => {
      utils.rewards.list.invalidate();
      utils.profile.get.invalidate();
      toast.success("🎉 Item unlocked! Enjoy your reward!");
      // GA4: track reward purchase
      const purchasedItem = items.find((i) => i.id === vars.itemId);
      if (purchasedItem) {
        trackRewardPurchase({
          itemId: purchasedItem.id,
          itemName: purchasedItem.name,
          itemType: purchasedItem.type,
          starsCost: purchasedItem.cost,
          newStarBalance: updatedProfile.availableStars,
        });
      }
    },
    onError: (err) => {
      toast.error(err.message ?? "Could not purchase item");
    },
    onSettled: () => setPurchasing(null),
  });

  const items = rewardsQuery.data ?? [];
  const frames = items.filter((i) => i.type === "frame");
  const themes = items.filter((i) => i.type === "theme");
  const freezeItems = items.filter((i) => i.type === "streak_freeze");
  const availableStars = profileQuery.data?.availableStars ?? 0;
  const streakFreezeActive = profileQuery.data?.streakFreezeActive ?? false;

  return (
    <div className="bg-white rounded-3xl p-5 shadow-md border border-yellow-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-black text-gray-800">⭐ Reward Shop</h2>
          <p className="text-sm text-gray-500">Spend your stars to unlock cool rewards!</p>
        </div>
        <div className="bg-yellow-50 rounded-2xl px-3 py-2 text-center">
          <p className="text-xl font-black text-yellow-600">⭐ {availableStars}</p>
          <p className="text-xs text-gray-500 font-semibold">Available</p>
        </div>
      </div>

      {/* Streak Freeze */}
      {freezeItems.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-sm font-black text-gray-600 uppercase tracking-wider">
              🛡️ Streak Protection
            </h3>
            {streakFreezeActive && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
              >
                🛡️ Active
              </motion.span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {freezeItems.map((item) => (
              <StreakFreezeShopItem
                key={item.id}
                item={item}
                availableStars={availableStars}
                isPurchasing={purchasing === item.id}
                isActive={streakFreezeActive}
                onPurchase={() => purchaseMutation.mutate({ itemId: item.id })}
              />
            ))}
          </div>
        </div>
      )}

      {/* Avatar Frames */}
      <div className="mb-5">
        <h3 className="text-sm font-black text-gray-600 uppercase tracking-wider mb-3">
          🖼️ Avatar Frames
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {frames.map((item) => (
            <ShopItem
              key={item.id}
              item={item}
              availableStars={availableStars}
              isPurchasing={purchasing === item.id}
              onPurchase={() => purchaseMutation.mutate({ itemId: item.id })}
            />
          ))}
        </div>
      </div>

      {/* Background Themes */}
      <div>
        <h3 className="text-sm font-black text-gray-600 uppercase tracking-wider mb-3">
          🎨 Background Themes
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {themes.map((item) => (
            <ShopItem
              key={item.id}
              item={item}
              availableStars={availableStars}
              isPurchasing={purchasing === item.id}
              onPurchase={() => purchaseMutation.mutate({ itemId: item.id })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface ShopItemData {
  id: number;
  name: string;
  description: string | null;
  type: "frame" | "theme" | "streak_freeze";
  cost: number;
  emoji: string | null;
  themeColor: string | null;
  isUnlocked: boolean;
  canAfford: boolean;
}

function ShopItem({
  item,
  availableStars,
  isPurchasing,
  onPurchase,
}: {
  item: ShopItemData;
  availableStars: number;
  isPurchasing: boolean;
  onPurchase: () => void;
}) {
  const bgStyle = item.type === "theme" && item.themeColor
    ? { backgroundColor: item.themeColor }
    : {};

  return (
    <motion.div
      layout
      className={`rounded-2xl p-3 border-2 transition-colors ${
        item.isUnlocked
          ? "border-green-300 bg-green-50"
          : availableStars >= item.cost
          ? "border-yellow-200 bg-yellow-50"
          : "border-gray-200 bg-gray-50 opacity-70"
      }`}
      style={item.isUnlocked ? bgStyle : {}}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-2xl">{item.emoji ?? "🎁"}</span>
        <div className="flex-1 min-w-0">
          <p className="font-black text-gray-800 text-sm leading-tight truncate">{item.name}</p>
          <p className="text-xs text-gray-500 leading-tight">{item.description}</p>
        </div>
      </div>

      {item.isUnlocked ? (
        <div className="flex items-center gap-1 text-green-600 font-bold text-xs">
          <span>✅</span> Unlocked!
        </div>
      ) : (
        <motion.button
          whileTap={{ scale: 0.94 }}
          disabled={!item.canAfford || isPurchasing}
          onClick={onPurchase}
          className={`w-full py-2 rounded-xl font-black text-sm transition-colors ${
            item.canAfford
              ? "bg-gradient-to-r from-yellow-400 to-orange-400 text-white shadow-sm"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {isPurchasing ? (
            <span className="animate-pulse">Unlocking…</span>
          ) : (
            <>⭐ {item.cost} Stars</>
          )}
        </motion.button>
      )}
    </motion.div>
  );
}

function StreakFreezeShopItem({
  item,
  availableStars,
  isPurchasing,
  isActive,
  onPurchase,
}: {
  item: ShopItemData;
  availableStars: number;
  isPurchasing: boolean;
  isActive: boolean;
  onPurchase: () => void;
}) {
  return (
    <motion.div
      layout
      className={`rounded-2xl p-3 border-2 transition-colors ${
        isActive
          ? "border-blue-300 bg-blue-50"
          : availableStars >= item.cost
          ? "border-yellow-200 bg-yellow-50"
          : "border-gray-200 bg-gray-50 opacity-70"
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-2xl">{item.emoji ?? "🛡️"}</span>
        <div className="flex-1 min-w-0">
          <p className="font-black text-gray-800 text-sm leading-tight truncate">{item.name}</p>
          <p className="text-xs text-gray-500 leading-tight">{item.description}</p>
        </div>
      </div>

      {isActive ? (
        <div className="flex items-center gap-1 text-blue-600 font-bold text-xs">
          <span>🛡️</span> Streak Freeze Active
        </div>
      ) : (
        <motion.button
          whileTap={{ scale: 0.94 }}
          disabled={!availableStars || availableStars < item.cost || isPurchasing}
          onClick={onPurchase}
          className={`w-full py-2 rounded-xl font-black text-sm transition-colors ${
            availableStars >= item.cost
              ? "bg-gradient-to-r from-blue-400 to-indigo-400 text-white shadow-sm"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {isPurchasing ? (
            <span className="animate-pulse">Activating…</span>
          ) : (
            <>⭐ {item.cost} Stars</>
          )}
        </motion.button>
      )}
    </motion.div>
  );
}

// ─── Merged Badge Collection ───────────────────────────────────────────────────

function BadgeCollection({
  earnedMilestones,
  exercisesCompleted,
  totalStars,
}: {
  earnedMilestones: number[];
  exercisesCompleted: number;
  totalStars: number;
}) {
  const earnedSet = new Set(earnedMilestones);

  // Achievement badges (star-based and exercise-based)
  const achievementBadges = [
    { id: "first_star", emoji: "⭐", name: "First Star", desc: "Earn your first star", unlocked: totalStars >= 1 },
    { id: "5_stars", emoji: "🌟", name: "Star Collector", desc: "Earn 5 stars", unlocked: totalStars >= 5 },
    { id: "20_stars", emoji: "💫", name: "Star Chaser", desc: "Earn 20 stars", unlocked: totalStars >= 20 },
    { id: "50_stars", emoji: "🌠", name: "Star Master", desc: "Earn 50 stars", unlocked: totalStars >= 50 },
    { id: "first_ex", emoji: "🎯", name: "First Exercise", desc: "Complete 1 exercise", unlocked: exercisesCompleted >= 1 },
    { id: "10_ex", emoji: "📚", name: "Bookworm", desc: "Complete 10 exercises", unlocked: exercisesCompleted >= 10 },
    { id: "25_ex", emoji: "🏋️", name: "Practice Pro", desc: "Complete 25 exercises", unlocked: exercisesCompleted >= 25 },
    { id: "50_ex", emoji: "🎓", name: "Graduate", desc: "Complete 50 exercises", unlocked: exercisesCompleted >= 50 },
  ];

  // Streak milestone badges
  const milestoneBadges = STREAK_MILESTONES.map((m) => ({
    id: `streak_${m}`,
    emoji: getMilestoneBadgeEmoji(m),
    name: getMilestoneBadgeName(m),
    desc: `${m}-day streak`,
    unlocked: earnedSet.has(m),
    isStreak: true,
  }));

  const allBadges = [...achievementBadges, ...milestoneBadges];
  const unlockedCount = allBadges.filter((b) => b.unlocked).length;

  return (
    <div className="bg-white rounded-3xl p-5 shadow-md border border-purple-100">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-black text-gray-800">🏅 Badge Collection</h2>
        <span className="bg-purple-100 text-purple-700 font-black text-sm px-3 py-1 rounded-full">
          {unlockedCount}/{allBadges.length}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {allBadges.map((badge) => (
          <motion.div
            key={badge.id}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className={`flex flex-col items-center rounded-2xl p-2 text-center transition-all ${
              badge.unlocked
                ? "isStreak" in badge && badge.isStreak
                  ? "bg-gradient-to-b from-orange-50 to-yellow-50 border-2 border-orange-200"
                  : "bg-purple-50 border-2 border-purple-200"
                : "bg-gray-50 border-2 border-gray-100 opacity-40"
            }`}
            title={badge.desc}
          >
            <span className={`text-3xl ${badge.unlocked ? "" : "grayscale"}`}>
              {badge.emoji}
            </span>
            <p className="text-xs font-bold text-gray-600 mt-1 leading-tight">{badge.name}</p>
            {("isStreak" in badge) && (badge as { isStreak?: boolean }).isStreak && badge.unlocked && (
              <span className="text-[9px] font-black text-orange-500 mt-0.5">🔥 STREAK</span>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Voice Practice Tab ───────────────────────────────────────────────────────

function VoicePracticeTab() {
  const statsQuery = trpc.voice.stats.useQuery();
  const historyQuery = trpc.voice.getHistory.useQuery();
  const stats = statsQuery.data;
  const history = historyQuery.data ?? [];

  if (statsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-8 h-8 border-4 border-teal-400 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const hasData = (stats?.totalAttempts ?? 0) > 0;

  return (
    <div className="space-y-4">
      {/* ── Voice stats summary ── */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-teal-50 rounded-2xl p-4 text-center">
          <p className="text-3xl mb-1">🎤</p>
          <p className="text-2xl font-black text-gray-800">{stats?.totalAttempts ?? 0}</p>
          <p className="text-xs text-gray-500 font-semibold">Total Attempts</p>
        </div>
        <div className="bg-blue-50 rounded-2xl p-4 text-center">
          <p className="text-3xl mb-1">📊</p>
          <p className="text-2xl font-black text-gray-800">
            {stats?.averageScore != null ? `${stats.averageScore}%` : "—"}
          </p>
          <p className="text-xs text-gray-500 font-semibold">Avg Score</p>
        </div>
        <div className="bg-yellow-50 rounded-2xl p-4 text-center">
          <p className="text-3xl mb-1">🏆</p>
          <p className="text-xl font-black text-gray-800 truncate">
            {stats?.bestWord ?? "—"}
          </p>
          <p className="text-xs text-gray-500 font-semibold">Best Word</p>
        </div>
      </div>

      {/* ── Best score callout ── */}
      {stats?.bestScore != null && (
        <div className="bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl px-5 py-3 flex items-center gap-3">
          <span className="text-3xl">🌟</span>
          <div className="text-white">
            <p className="font-black text-base leading-tight">Best Score: {stats.bestScore}%</p>
            <p className="text-xs opacity-90">on "{stats.bestWord}"</p>
          </div>
        </div>
      )}

      {/* ── Score trend chart ── */}
      {hasData && history.length > 1 && (() => {
        // Build chart data oldest → newest (history is newest-first from API)
        const chartData = [...history]
          .reverse()
          .map((a, i) => ({
            attempt: i + 1,
            score: a.score ?? 0,
            word: a.targetWord,
          }));
        const avgScore = stats?.averageScore ?? 0;
        return (
          <div className="bg-white rounded-3xl p-5 shadow-md border border-teal-100">
            <h3 className="text-lg font-black text-gray-800 mb-1">📈 Score Trend</h3>
            <p className="text-xs text-gray-400 mb-4">Last {chartData.length} attempts</p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="attempt"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: "Attempt", position: "insideBottom", offset: -2, fontSize: 11, fill: "#9ca3af" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload as { attempt: number; score: number; word: string };
                    const score = d.score;
                    const color =
                      score >= 90 ? "#16a34a" :
                      score >= 70 ? "#2563eb" :
                      score >= 40 ? "#d97706" : "#dc2626";
                    return (
                      <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-3 py-2 text-sm">
                        <p className="font-black" style={{ color }}>{score}%</p>
                        <p className="text-gray-500 text-xs">"{d.word}"</p>
                      </div>
                    );
                  }}
                />
                {/* Average reference line */}
                <ReferenceLine
                  y={avgScore}
                  stroke="#14b8a6"
                  strokeDasharray="4 3"
                  label={{ value: `Avg ${avgScore}%`, position: "insideTopRight", fontSize: 10, fill: "#14b8a6" }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  dot={(props) => {
                    const score = props.payload?.score ?? 0;
                    const fill =
                      score >= 90 ? "#16a34a" :
                      score >= 70 ? "#2563eb" :
                      score >= 40 ? "#d97706" : "#dc2626";
                    return (
                      <circle
                        key={props.key}
                        cx={props.cx}
                        cy={props.cy}
                        r={5}
                        fill={fill}
                        stroke="white"
                        strokeWidth={2}
                      />
                    );
                  }}
                  activeDot={{ r: 7, stroke: "#8b5cf6", strokeWidth: 2, fill: "white" }}
                  isAnimationActive
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              </LineChart>
            </ResponsiveContainer>
            {/* Legend */}
            <div className="flex items-center justify-center gap-4 mt-3 text-xs">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-600 inline-block" /><span className="text-gray-500">≥90%</span></span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-600 inline-block" /><span className="text-gray-500">≥70%</span></span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-600 inline-block" /><span className="text-gray-500">≥40%</span></span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /><span className="text-gray-500">&lt;40%</span></span>
            </div>
          </div>
        );
      })()}

      {/* ── Recent attempts ── */}
      <div className="bg-white rounded-3xl p-5 shadow-md border border-teal-100">
        <h3 className="text-lg font-black text-gray-800 mb-3">📋 Recent Attempts</h3>
        {!hasData ? (
          <div className="text-center py-8">
            <p className="text-5xl mb-3">🎤</p>
            <p className="text-gray-500 font-semibold">No voice exercises yet!</p>
            <p className="text-gray-400 text-sm mt-1">Head to Voice Practice to get started.</p>
            <a
              href="/voice"
              className="inline-block mt-4 bg-teal-500 text-white font-black px-6 py-2.5 rounded-xl shadow-sm text-sm"
            >
              🎤 Start Voice Practice
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((attempt, i) => {
              const score = attempt.score ?? 0;
              const scoreColor =
                score >= 90 ? "text-green-600" :
                score >= 70 ? "text-blue-600" :
                score >= 40 ? "text-yellow-600" : "text-red-500";
              const scoreBg =
                score >= 90 ? "bg-green-50 border-green-200" :
                score >= 70 ? "bg-blue-50 border-blue-200" :
                score >= 40 ? "bg-yellow-50 border-yellow-200" : "bg-red-50 border-red-200";
              return (
                <motion.div
                  key={attempt.id ?? i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${scoreBg}`}
                >
                  {/* Score ring */}
                  <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-black text-sm shrink-0 ${scoreColor} border-current`}>
                    {score}%
                  </div>
                  {/* Word + transcription */}
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-gray-800 truncate">{attempt.targetWord}</p>
                    {attempt.transcription && (
                      <p className="text-xs text-gray-500 truncate">Heard: "{attempt.transcription}"</p>
                    )}
                  </div>
                  {/* Date */}
                  <p className="text-xs text-gray-400 shrink-0">
                    {attempt.createdAt
                      ? new Date(attempt.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                      : ""}
                  </p>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Progress Stats ────────────────────────────────────────────────────────────

function StatCard({ emoji, value, label, color }: { emoji: string; value: number | string; label: string; color: string }) {
  return (
    <div className={`${color} rounded-2xl p-4 text-center`}>
      <p className="text-3xl mb-1">{emoji}</p>
      <p className="text-2xl font-black text-gray-800">{value}</p>
      <p className="text-xs text-gray-500 font-semibold">{label}</p>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

type ProgressTab = "overview" | "voice";

export default function Progress() {
  const { isAuthenticated, loading } = useAuth();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const profile = profileQuery.data;
  const [shareOpen, setShareOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProgressTab>("overview");

  if (loading || profileQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-white">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-10 h-10 border-4 border-green-400 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-teal-500 px-4 pt-8 pb-6">
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <a href="/" className="text-white/80 text-sm font-semibold">← Home</a>
          </div>
          <h1 className="text-white text-3xl font-black">My Progress 📊</h1>
          <p className="text-green-100 text-sm mt-1">
            {profile?.childName ?? "My Child"}'s learning journey
          </p>
        </div>
      </div>

      <ShareAchievementModal open={shareOpen} onClose={() => setShareOpen(false)} />

      {/* ── Tab switcher ── */}
      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1">
          {([
            { id: "overview" as ProgressTab, emoji: "📊", label: "Overview" },
            { id: "voice"    as ProgressTab, emoji: "🎤", label: "Voice Practice" },
          ]).map(({ id, emoji, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-black transition-all duration-200 active:scale-95 ${
                activeTab === id
                  ? "bg-gradient-to-r from-green-500 to-teal-500 text-white shadow-sm"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <span>{emoji}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Guest banner */}
      {!isAuthenticated && (
        <div className="max-w-md mx-auto px-4 pt-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <span className="text-2xl">🌟</span>
            <div className="flex-1">
              <p className="text-sm font-black text-amber-800">You're browsing as a Guest</p>
              <p className="text-xs text-amber-700 mt-0.5">Sign in to save your stars, streaks, and unlock rewards!</p>
              <a
                href={getLoginUrl()}
                className="inline-block mt-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-4 py-1.5 rounded-xl transition-colors"
              >
                Sign In to Save Progress 🚀
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto px-4 py-5 space-y-5 pb-10">
        <AnimatePresence mode="wait">
          {activeTab === "overview" ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Stats */}
              <div className="grid grid-cols-2 gap-3">
                <StatCard emoji="🔥" value={profile?.currentStreak ?? 0} label="Day Streak" color="bg-orange-50" />
                <StatCard emoji="⭐" value={profile?.availableStars ?? 0} label="Stars Available" color="bg-yellow-50" />
                <StatCard emoji="📚" value={profile?.exercisesCompleted ?? 0} label="Exercises Done" color="bg-blue-50" />
                <StatCard emoji="🏆" value={profile?.longestStreak ?? 0} label="Best Streak" color="bg-purple-50" />
              </div>

              <ExerciseCompletionCard />

              {/* Share button */}
              <motion.button
                onClick={() => setShareOpen(true)}
                whileTap={{ scale: 0.97 }}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-lg rounded-2xl py-4 shadow-md flex items-center justify-center gap-2"
              >
                📸 Share My Achievement on Instagram
              </motion.button>

              {/* Badge Collection */}
              <BadgeCollection
                earnedMilestones={profile?.earnedMilestones ?? []}
                exercisesCompleted={profile?.exercisesCompleted ?? 0}
                totalStars={profile?.totalStars ?? 0}
              />

              {/* Reward Shop */}
              <RewardShop />
            </motion.div>
          ) : (
            <motion.div
              key="voice"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <VoicePracticeTab />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Domain footer ── */}
        <div className="pb-8 text-center">
          <a
            href="https://speechbuddy.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-purple-400 font-semibold text-xs underline underline-offset-2 hover:text-pink-400 transition-colors"
          >
            speechbuddy.org
          </a>
        </div>
      </div>
    </div>
  );
}
