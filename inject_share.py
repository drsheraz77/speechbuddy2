"""
Inject the ShareAchievementModal component and share button into Progress.tsx.
"""
import re

path = "/home/ubuntu/speechbuddy/client/src/pages/Progress.tsx"
with open(path, "r") as f:
    content = f.read()

# ── 1. Add Dialog import after existing imports ───────────────────────────────
old_import = 'import { getLoginUrl } from "@/const";'
new_import = '''import { getLoginUrl } from "@/const";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";'''

if 'DialogContent' not in content:
    content = content.replace(old_import, new_import, 1)
    print("Added Dialog import")
else:
    print("Dialog import already present")

# ── 2. Insert ShareAchievementModal component before the Reward Shop section ──
share_modal_code = '''
// ─── Share Achievement Modal ───────────────────────────────────────────────────

function ShareAchievementModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const generateCard = trpc.share.generateCard.useMutation();
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen && !cardUrl && !generateCard.isPending) {
      generateCard.mutate(undefined, {
        onSuccess: (data) => setCardUrl(data.url),
        onError: (err) => toast.error((err as Error).message ?? "Could not generate card"),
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
    try {
      await navigator.clipboard.writeText("https://speechbuddy.org");
      setCopied(true);
      toast.success("🔗 Link copied! Paste it in your Instagram bio or story.");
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

'''

# Insert before the Reward Shop section
reward_shop_marker = "// ─── Reward Shop"
if "ShareAchievementModal" not in content:
    # Find the marker using regex to handle unicode dashes
    idx = content.find("// ")
    # Find the reward shop comment
    for line in content.split("\n"):
        if "Reward Shop" in line and line.strip().startswith("//"):
            reward_shop_marker_actual = line
            break
    else:
        reward_shop_marker_actual = None

    if reward_shop_marker_actual:
        content = content.replace(reward_shop_marker_actual, share_modal_code + reward_shop_marker_actual, 1)
        print("Inserted ShareAchievementModal component")
    else:
        print("ERROR: Could not find Reward Shop marker")
else:
    print("ShareAchievementModal already present")

# ── 3. Add useState for shareOpen in the main Progress component ──────────────
old_state = "  const { isAuthenticated, loading } = useAuth();\n  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });\n  const profile = profileQuery.data;"
new_state = "  const { isAuthenticated, loading } = useAuth();\n  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: isAuthenticated });\n  const profile = profileQuery.data;\n  const [shareOpen, setShareOpen] = useState(false);"

if "shareOpen" not in content:
    content = content.replace(old_state, new_state, 1)
    print("Added shareOpen state")
else:
    print("shareOpen state already present")

# ── 4. Insert ShareAchievementModal usage and share button in the JSX ─────────
old_stats_section = '''      <div className="max-w-md mx-auto px-4 py-5 space-y-5 pb-10">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard emoji="🔥" value={profile?.currentStreak ?? 0} label="Day Streak" color="bg-orange-50" />
          <StatCard emoji="⭐" value={profile?.availableStars ?? 0} label="Stars Available" color="bg-yellow-50" />
          <StatCard emoji="📚" value={profile?.exercisesCompleted ?? 0} label="Exercises Done" color="bg-blue-50" />
          <StatCard emoji="🏆" value={profile?.longestStreak ?? 0} label="Best Streak" color="bg-purple-50" />
        </div>'''

new_stats_section = '''      <ShareAchievementModal open={shareOpen} onClose={() => setShareOpen(false)} />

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
        </motion.button>'''

if "ShareAchievementModal open=" not in content:
    if old_stats_section in content:
        content = content.replace(old_stats_section, new_stats_section, 1)
        print("Inserted share button and modal usage in JSX")
    else:
        print("ERROR: Could not find stats section in JSX")
else:
    print("Share modal usage already present")

with open(path, "w") as f:
    f.write(content)

print("Done writing Progress.tsx")
