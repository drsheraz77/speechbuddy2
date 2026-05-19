import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { getMilestoneBadgeEmoji, getMilestoneBadgeName } from "./StreakCounter";

// ─── Confetti ─────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = [
  "#FF6B6B", "#FFD93D", "#6BCB77", "#4D96FF",
  "#FF922B", "#CC5DE8", "#F06595", "#20C997",
];

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  size: number;
  rotation: number;
}

function Confetti({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (!active) { setPieces([]); return; }
    const newPieces = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]!,
      delay: Math.random() * 0.6,
      size: 7 + Math.random() * 9,
      rotation: Math.random() * 360,
    }));
    setPieces(newPieces);
    const t = setTimeout(() => setPieces([]), 3500);
    return () => clearTimeout(t);
  }, [active]);

  if (pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: p.rotation }}
          animate={{ y: "110vh", opacity: 0, rotate: p.rotation + 360 }}
          transition={{ duration: 2.5 + Math.random(), delay: p.delay, ease: "easeIn" }}
          style={{
            position: "absolute",
            top: 0,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
          }}
        />
      ))}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface MilestoneCelebrationModalProps {
  milestone: number | null;
  onClose: () => void;
}

const MILESTONE_MESSAGES: Record<number, string> = {
  3: "You practiced 3 days in a row! You're on your way! 🌱",
  7: "A whole week of practice! You're amazing! ⭐",
  14: "Two weeks strong! You're a true champion! 🌟",
  30: "One whole month! You're a speech superstar! 🏅",
  60: "Two months of daily practice! Incredible! 🥇",
  100: "100 DAYS! You are a LEGEND! 🏆",
};

export default function MilestoneCelebrationModal({
  milestone,
  onClose,
}: MilestoneCelebrationModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (milestone !== null) {
      setShowConfetti(true);
      const t = setTimeout(() => setShowConfetti(false), 3500);
      return () => clearTimeout(t);
    }
  }, [milestone]);

  return (
    <>
      <Confetti active={showConfetti} />

      <AnimatePresence>
        {milestone !== null && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 z-50"
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              key="modal"
              initial={{ scale: 0.6, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
              className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            >
              <div
                className="pointer-events-auto bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full mx-4 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Badge emoji */}
                <motion.div
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.15 }}
                  className="text-8xl mb-4 block"
                >
                  {getMilestoneBadgeEmoji(milestone)}
                </motion.div>

                {/* Headline */}
                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="text-3xl font-black text-gray-800 mb-1"
                >
                  {milestone}-Day Streak!
                </motion.h2>

                {/* Badge name */}
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32 }}
                  className="text-lg font-bold text-purple-600 mb-3"
                >
                  🎖️ {getMilestoneBadgeName(milestone)} Unlocked!
                </motion.p>

                {/* Message */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-gray-600 text-base mb-6 leading-relaxed"
                >
                  {MILESTONE_MESSAGES[milestone] ??
                    `You reached a ${milestone}-day streak! Keep it up!`}
                </motion.p>

                {/* Stars decoration */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.45 }}
                  className="flex justify-center gap-1 text-2xl mb-6"
                >
                  {["⭐", "⭐", "⭐"].map((s, i) => (
                    <motion.span
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.5 + i * 0.1, type: "spring", stiffness: 400 }}
                    >
                      {s}
                    </motion.span>
                  ))}
                </motion.div>

                {/* CTA */}
                <motion.button
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onClose}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-lg py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
                >
                  Awesome! 🎉
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
