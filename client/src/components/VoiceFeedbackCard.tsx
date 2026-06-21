/**
 * VoiceFeedbackCard
 * Displays the AI speech recognition feedback after a voice exercise attempt.
 * Shows: score ring, encouragement message, transcription, phoneme breakdown, parent tips.
 */
import { motion } from "framer-motion";

export type PhonemeResult = {
  phoneme: string;
  status: "correct" | "close" | "needs_work";
  tip: string;
};

export type VoiceFeedback = {
  score: number;
  phonemes: PhonemeResult[];
  encouragement: string;
  tips: string[];
};

type Props = {
  targetWord: string;
  transcription: string;
  feedback: VoiceFeedback;
  onTryAgain: () => void;
  onNextWord: () => void;
};

const STATUS_CONFIG: Record<PhonemeResult["status"], { emoji: string; color: string; bg: string; label: string }> = {
  correct:    { emoji: "✅", color: "text-green-700",  bg: "bg-green-50 border-green-200",  label: "Great!" },
  close:      { emoji: "🟡", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", label: "Almost!" },
  needs_work: { emoji: "💪", color: "text-orange-700", bg: "bg-orange-50 border-orange-200", label: "Keep trying!" },
};

function ScoreRing({ score }: { score: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? "#22c55e" :
    score >= 50 ? "#eab308" :
    "#f97316";

  const emoji =
    score >= 80 ? "🌟" :
    score >= 50 ? "⭐" :
    "💪";

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg width="96" height="96" className="-rotate-90">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <motion.circle
          cx="48" cy="48" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl">{emoji}</span>
        <span className="text-lg font-black text-gray-800">{score}</span>
      </div>
    </div>
  );
}

export function VoiceFeedbackCard({ targetWord, transcription, feedback, onTryAgain, onNextWord }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
      className="bg-white rounded-3xl shadow-lg border border-purple-100 overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-5 py-4 flex items-center gap-4">
        <ScoreRing score={feedback.score} />
        <div className="flex-1 min-w-0">
          <p className="text-white/80 text-xs font-semibold uppercase tracking-wide">Result</p>
          <p className="text-white text-xl font-black truncate">{targetWord}</p>
          <p className="text-purple-100 text-sm mt-0.5 leading-snug">{feedback.encouragement}</p>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* What Whisper heard */}
        <div className="bg-gray-50 rounded-2xl px-4 py-3">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">What I heard</p>
          <p className="text-gray-800 font-semibold text-base">
            {transcription ? `"${transcription}"` : <span className="text-gray-400 italic">Nothing detected — try again!</span>}
          </p>
        </div>

        {/* Phoneme breakdown */}
        {feedback.phonemes.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-2">Sound by sound</p>
            <div className="flex flex-wrap gap-2">
              {feedback.phonemes.map((p, i) => {
                const cfg = STATUS_CONFIG[p.status] ?? STATUS_CONFIG.needs_work;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.06, duration: 0.25 }}
                    className={`flex flex-col items-center rounded-2xl border px-3 py-2 min-w-[56px] ${cfg.bg}`}
                  >
                    <span className="text-base">{cfg.emoji}</span>
                    <span className={`text-sm font-black ${cfg.color}`}>{p.phoneme}</span>
                    <span className={`text-[10px] font-semibold ${cfg.color}`}>{cfg.label}</span>
                    {p.tip && (
                      <span className="text-[10px] text-gray-500 text-center mt-0.5 leading-tight">{p.tip}</span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Parent tips */}
        {feedback.tips.length > 0 && (
          <div className="bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3">
            <p className="text-xs text-blue-500 font-semibold uppercase tracking-wide mb-1">💡 Parent tip{feedback.tips.length > 1 ? "s" : ""}</p>
            {feedback.tips.map((tip, i) => (
              <p key={i} className="text-blue-700 text-sm">{tip}</p>
            ))}
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={onTryAgain}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-black rounded-2xl py-3 text-sm transition-colors active:scale-95"
          >
            🔄 Try Again
          </button>
          <button
            onClick={onNextWord}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black rounded-2xl py-3 text-sm active:scale-95 transition-transform"
          >
            Next Word ➡️
          </button>
        </div>
      </div>
    </motion.div>
  );
}
