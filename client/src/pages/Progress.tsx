import { useAuth } from "@/_core/hooks/useAuth";
import { getMilestoneBadgeEmoji, getMilestoneBadgeName } from "@/components/StreakCounter";
import { trackRewardPurchase } from "@/lib/analytics";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

// ─── Milestone badge definitions ──────────────────────────────────────────────

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;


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
  const availableStars = profileQuery.data?.availableStars ?? 0;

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
  type: "frame" | "theme";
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

export default function Progress() {
  const { isAuthenticated, loading } = useAuth();
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });
  const profile = profileQuery.data;
  const [shareOpen, setShareOpen] = useState(false);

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

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-green-50 to-white p-6 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-2xl font-black text-gray-700 mb-2">Sign in to track progress</h2>
        <a href={getLoginUrl()} className="bg-purple-500 text-white font-black px-8 py-4 rounded-2xl shadow-lg">
          Sign In 🚀
        </a>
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

      <div className="max-w-md mx-auto px-4 py-5 space-y-5 pb-10">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard emoji="🔥" value={profile?.currentStreak ?? 0} label="Day Streak" color="bg-orange-50" />
          <StatCard emoji="⭐" value={profile?.availableStars ?? 0} label="Stars Available" color="bg-yellow-50" />
          <StatCard emoji="📚" value={profile?.exercisesCompleted ?? 0} label="Exercises Done" color="bg-blue-50" />
          <StatCard emoji="🏆" value={profile?.longestStreak ?? 0} label="Best Streak" color="bg-purple-50" />
        </div>

        {/* Share button */}
        <motion.button
          onClick={() => setShareOpen(true)}
          whileTap={{ scale: 0.97 }}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-lg rounded-2xl py-4 shadow-md flex items-center justify-center gap-2"
        >
          📸 Share My Achievement on Instagram
        </motion.button>

        {/* Badge Collection – streak milestone badges merged with achievement badges */}
        <BadgeCollection
          earnedMilestones={profile?.earnedMilestones ?? []}
          exercisesCompleted={profile?.exercisesCompleted ?? 0}
          totalStars={profile?.totalStars ?? 0}
        />

        {/* Reward Shop */}
        <RewardShop />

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
