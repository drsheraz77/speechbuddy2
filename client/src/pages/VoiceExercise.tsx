/**
 * VoiceExercise page (/voice)
 * A dedicated page for AI-powered speech recognition exercises.
 * - Shows a target word with phoneme hint
 * - Lets the child record their voice
 * - Sends to backend (Whisper + LLM) for feedback
 * - Displays VoiceFeedbackCard with score, phoneme breakdown, encouragement
 * - Shows recent attempt history
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { VoiceFeedbackCard, type VoiceFeedback } from "@/components/VoiceFeedbackCard";
import { VoiceRecorder, type RecordingResult } from "@/components/VoiceRecorder";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Link } from "wouter";
import { trackEvent } from "@/lib/analytics";

// ── Word bank ──────────────────────────────────────────────────────────────────
// Each entry: word, phoneme hint (IPA-ish), difficulty emoji
const WORD_BANK = [
  { word: "rabbit",   phonemes: "r-æ-b-ɪ-t",   emoji: "🐰", level: "Easy" },
  { word: "apple",    phonemes: "æ-p-ə-l",       emoji: "🍎", level: "Easy" },
  { word: "ball",     phonemes: "b-ɔ-l",         emoji: "⚽", level: "Easy" },
  { word: "cat",      phonemes: "k-æ-t",         emoji: "🐱", level: "Easy" },
  { word: "dog",      phonemes: "d-ɒ-g",         emoji: "🐶", level: "Easy" },
  { word: "elephant", phonemes: "ɛ-l-ə-f-ə-n-t", emoji: "🐘", level: "Medium" },
  { word: "flower",   phonemes: "f-l-aʊ-ə-r",   emoji: "🌸", level: "Medium" },
  { word: "rainbow",  phonemes: "r-eɪ-n-b-oʊ",  emoji: "🌈", level: "Medium" },
  { word: "butterfly",phonemes: "b-ʌ-t-ə-r-f-l-aɪ", emoji: "🦋", level: "Hard" },
  { word: "strawberry",phonemes: "s-t-r-ɔ-b-ɛ-r-i", emoji: "🍓", level: "Hard" },
];

type PageState = "pick" | "record" | "analysing" | "result";

export default function VoiceExercise() {
  const { isAuthenticated } = useAuth();
  const [wordIndex, setWordIndex] = useState(0);
  const [pageState, setPageState] = useState<PageState>("pick");
  const [feedback, setFeedback] = useState<VoiceFeedback | null>(null);
  const [transcription, setTranscription] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentWord = WORD_BANK[wordIndex]!;

  const submitMutation = trpc.voice.submitAttempt.useMutation({
    onSuccess: (data) => {
      setFeedback(data.feedback as VoiceFeedback);
      setTranscription(data.transcription);
      setPageState("result");
      trackEvent("voice_exercise_complete", {
        target_word: currentWord.word,
        score: data.score,
      });
    },
    onError: (err) => {
      setErrorMsg(err.message);
      setPageState("record");
    },
  });

  const handleRecordingResult = (result: RecordingResult) => {
    setPageState("analysing");
    setErrorMsg(null);
    submitMutation.mutate({
      targetWord: currentWord.word,
      targetPhonemes: currentWord.phonemes,
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
    });
  };

  const handleTryAgain = () => {
    setFeedback(null);
    setTranscription("");
    setPageState("record");
  };

  const handleNextWord = () => {
    setFeedback(null);
    setTranscription("");
    setWordIndex((i) => (i + 1) % WORD_BANK.length);
    setPageState("pick");
  };

  const handlePickWord = (idx: number) => {
    setWordIndex(idx);
    setFeedback(null);
    setTranscription("");
    setPageState("record");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-pink-50">
        <p className="text-2xl font-black text-gray-700">Please log in to use Voice Exercises</p>
        <Link href="/" className="text-purple-600 underline">← Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-20">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-purple-100 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/" className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</Link>
          <div className="flex-1">
            <h1 className="text-lg font-black text-gray-800">🎤 Voice Practice</h1>
            <p className="text-xs text-gray-500">AI-powered speech feedback</p>
          </div>
          <span className="text-sm font-bold text-purple-600 bg-purple-100 rounded-full px-3 py-1">
            {wordIndex + 1}/{WORD_BANK.length}
          </span>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">

        {/* Word card */}
        <motion.div
          key={currentWord.word}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-md border border-purple-100 px-6 py-6 text-center"
        >
          <p className="text-6xl mb-2">{currentWord.emoji}</p>
          <p className="text-4xl font-black text-gray-800 mb-1">{currentWord.word}</p>
          <p className="text-sm text-gray-400 font-mono">{currentWord.phonemes}</p>
          <span className={`inline-block mt-2 text-xs font-bold px-3 py-1 rounded-full ${
            currentWord.level === "Easy"   ? "bg-green-100 text-green-700" :
            currentWord.level === "Medium" ? "bg-yellow-100 text-yellow-700" :
                                             "bg-orange-100 text-orange-700"
          }`}>
            {currentWord.level}
          </span>
        </motion.div>

        {/* Error */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-red-600 text-sm text-center">
            {errorMsg}
          </div>
        )}

        {/* State machine */}
        <AnimatePresence mode="wait">
          {/* Word picker */}
          {pageState === "pick" && (
            <motion.div
              key="pick"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <p className="text-center text-gray-500 text-sm font-semibold">Tap a word to practise it:</p>
              <div className="grid grid-cols-2 gap-2">
                {WORD_BANK.map((w, i) => (
                  <button
                    key={w.word}
                    onClick={() => handlePickWord(i)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-3 text-left transition-all active:scale-95 ${
                      i === wordIndex
                        ? "border-purple-400 bg-purple-50 shadow-sm"
                        : "border-gray-200 bg-white hover:border-purple-300"
                    }`}
                  >
                    <span className="text-2xl">{w.emoji}</span>
                    <div>
                      <p className="font-black text-gray-800 text-sm">{w.word}</p>
                      <p className="text-[10px] text-gray-400">{w.level}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Recorder */}
          {pageState === "record" && (
            <motion.div
              key="record"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-3xl shadow-md border border-purple-100 px-4 py-2"
            >
              <p className="text-center text-gray-600 font-semibold text-sm pt-3">
                Say <span className="text-purple-600 font-black">"{currentWord.word}"</span> into the mic!
              </p>
              <VoiceRecorder
                onResult={handleRecordingResult}
                onCancel={() => setPageState("pick")}
                maxDurationMs={8_000}
              />
            </motion.div>
          )}

          {/* Analysing spinner */}
          {pageState === "analysing" && (
            <motion.div
              key="analysing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-3xl shadow-md border border-purple-100 px-6 py-10 flex flex-col items-center gap-4"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                className="w-14 h-14 border-4 border-purple-400 border-t-transparent rounded-full"
              />
              <p className="text-gray-600 font-semibold text-center">
                Analysing your pronunciation…<br />
                <span className="text-xs text-gray-400">This takes a few seconds</span>
              </p>
            </motion.div>
          )}

          {/* Feedback result */}
          {pageState === "result" && feedback && (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <VoiceFeedbackCard
                targetWord={currentWord.word}
                transcription={transcription}
                feedback={feedback}
                onTryAgain={handleTryAgain}
                onNextWord={handleNextWord}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recent history */}
        <RecentHistory />
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <a href="https://speechbuddy.org" target="_blank" rel="noopener noreferrer"
          className="text-xs text-purple-400 hover:text-purple-600 transition-colors">
          speechbuddy.org
        </a>
      </div>
    </div>
  );
}

// ── Recent history sub-component ──────────────────────────────────────────────
function RecentHistory() {
  const { data: history, isLoading } = trpc.voice.getHistory.useQuery();

  if (isLoading || !history || history.length === 0) return null;

  return (
    <div>
      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-2">Recent Attempts</p>
      <div className="space-y-2">
        {history.slice(0, 5).map((attempt) => (
          <div
            key={attempt.id}
            className="bg-white rounded-2xl border border-gray-100 px-4 py-3 flex items-center gap-3"
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black ${
              (attempt.score ?? 0) >= 80 ? "bg-green-100 text-green-700" :
              (attempt.score ?? 0) >= 50 ? "bg-yellow-100 text-yellow-700" :
                                           "bg-orange-100 text-orange-700"
            }`}>
              {attempt.score ?? "—"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-black text-gray-800 text-sm">{attempt.targetWord}</p>
              {attempt.transcription && (
                <p className="text-xs text-gray-400 truncate">Heard: "{attempt.transcription}"</p>
              )}
            </div>
            <p className="text-[10px] text-gray-300 shrink-0">
              {new Date(attempt.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
