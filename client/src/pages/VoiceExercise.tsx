/**
 * VoiceExercise page (/voice)
 * AI-powered speech recognition exercises with Easy / Medium / Hard difficulty selector.
 * - Difficulty tabs filter the word bank (10 words per level)
 * - Selected difficulty persists in localStorage
 * - Each word card shows a difficulty badge
 * - Sends recording to backend (Whisper + LLM) for feedback
 * - Displays VoiceFeedbackCard with score, phoneme breakdown, pronunciation guide
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { VoiceFeedbackCard, type VoiceFeedback } from "@/components/VoiceFeedbackCard";
import { VoiceRecorder, type RecordingResult } from "@/components/VoiceRecorder";
import { trpc } from "@/lib/trpc";
import { trackEvent } from "@/lib/analytics";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Link } from "wouter";

// ── Word bank: 24 words per difficulty level (72 total) ──────────────────────
type Difficulty = "Easy" | "Medium" | "Hard";

const WORD_BANK: { word: string; phonemes: string; emoji: string; level: Difficulty; category: string }[] = [
  // ─── EASY — short CVC/CVCC words ─────────────────────────────────────────────
  { word: "cat",     phonemes: "k-æ-t",         emoji: "🐱", level: "Easy", category: "Animals" },
  { word: "dog",     phonemes: "d-ɒ-g",         emoji: "🐶", level: "Easy", category: "Animals" },
  { word: "pig",     phonemes: "p-ɪ-g",         emoji: "🐷", level: "Easy", category: "Animals" },
  { word: "hen",     phonemes: "h-ɛ-n",         emoji: "🐔", level: "Easy", category: "Animals" },
  { word: "cow",     phonemes: "k-aʊ",          emoji: "🐄", level: "Easy", category: "Animals" },
  { word: "frog",    phonemes: "f-r-ɒ-g",       emoji: "🐸", level: "Easy", category: "Animals" },
  { word: "fish",    phonemes: "f-ɪ-ʃ",         emoji: "🐟", level: "Easy", category: "Animals" },
  { word: "ball",    phonemes: "b-ɔ-l",         emoji: "⚽", level: "Easy", category: "Toys" },
  { word: "hat",     phonemes: "h-æ-t",         emoji: "🎩", level: "Easy", category: "Clothes" },
  { word: "cup",     phonemes: "k-ʌ-p",         emoji: "☕", level: "Easy", category: "Food" },
  { word: "apple",   phonemes: "æ-p-ə-l",       emoji: "🍎", level: "Easy", category: "Food" },
  { word: "milk",    phonemes: "m-ɪ-l-k",       emoji: "🥛", level: "Easy", category: "Food" },
  { word: "bed",     phonemes: "b-ɛ-d",         emoji: "🛏️", level: "Easy", category: "Home" },
  { word: "bus",     phonemes: "b-ʌ-s",         emoji: "🚌", level: "Easy", category: "Transport" },
  { word: "sun",     phonemes: "s-ʌ-n",         emoji: "☀️", level: "Easy", category: "Nature" },
  { word: "tree",    phonemes: "t-r-iː",        emoji: "🌳", level: "Easy", category: "Nature" },
  { word: "star",    phonemes: "s-t-ɑ-r",       emoji: "⭐", level: "Easy", category: "Nature" },
  { word: "red",     phonemes: "r-ɛ-d",         emoji: "🟥", level: "Easy", category: "Colors" },
  { word: "blue",    phonemes: "b-l-uː",        emoji: "🟦", level: "Easy", category: "Colors" },
  { word: "hand",    phonemes: "h-æ-n-d",       emoji: "✋", level: "Easy", category: "Body Parts" },
  { word: "nose",    phonemes: "n-oʊ-z",        emoji: "👃", level: "Easy", category: "Body Parts" },
  { word: "shoe",    phonemes: "ʃ-uː",          emoji: "👟", level: "Easy", category: "Clothes" },
  { word: "train",   phonemes: "t-r-eɪ-n",      emoji: "🚂", level: "Easy", category: "Transport" },
  { word: "green",   phonemes: "g-r-iː-n",      emoji: "🟩", level: "Easy", category: "Colors" },

  // ─── MEDIUM — 2-syllable words, blends, digraphs ─────────────────────────────
  { word: "rabbit",  phonemes: "r-æ-b-ɪ-t",     emoji: "🐰", level: "Medium", category: "Animals" },
  { word: "monkey",  phonemes: "m-ʌ-ŋ-k-i",     emoji: "🐒", level: "Medium", category: "Animals" },
  { word: "turtle",  phonemes: "t-ɜ-r-t-ə-l",   emoji: "🐢", level: "Medium", category: "Animals" },
  { word: "spider",  phonemes: "s-p-aɪ-d-ə-r",  emoji: "🕷️", level: "Medium", category: "Animals" },
  { word: "elephant",phonemes: "ɛ-l-ə-f-ə-n-t", emoji: "🐘", level: "Medium", category: "Animals" },
  { word: "chicken", phonemes: "tʃ-ɪ-k-ɪ-n",    emoji: "🍗", level: "Medium", category: "Food" },
  { word: "butter",  phonemes: "b-ʌ-t-ə-r",     emoji: "🧈", level: "Medium", category: "Food" },
  { word: "basket",  phonemes: "b-æ-s-k-ɪ-t",   emoji: "🧺", level: "Medium", category: "Home" },
  { word: "ladder",  phonemes: "l-æ-d-ə-r",     emoji: "🪜", level: "Medium", category: "Home" },
  { word: "rocket",  phonemes: "r-ɒ-k-ɪ-t",     emoji: "🚀", level: "Medium", category: "Transport" },
  { word: "flower",  phonemes: "f-l-aʊ-ə-r",    emoji: "🌸", level: "Medium", category: "Nature" },
  { word: "rainbow", phonemes: "r-eɪ-n-b-oʊ",   emoji: "🌈", level: "Medium", category: "Nature" },
  { word: "garden",  phonemes: "g-ɑ-r-d-ə-n",   emoji: "🌻", level: "Medium", category: "Nature" },
  { word: "winter",  phonemes: "w-ɪ-n-t-ə-r",   emoji: "❄️", level: "Medium", category: "Nature" },
  { word: "yellow",  phonemes: "j-ɛ-l-oʊ",      emoji: "🟡", level: "Medium", category: "Colors" },
  { word: "orange",  phonemes: "ɔ-r-ɪ-n-dʒ",    emoji: "🟠", level: "Medium", category: "Colors" },
  { word: "purple",  phonemes: "p-ɜ-r-p-ə-l",   emoji: "🟣", level: "Medium", category: "Colors" },
  { word: "pencil",  phonemes: "p-ɛ-n-s-ɪ-l",   emoji: "✏️", level: "Medium", category: "School" },
  { word: "doctor",  phonemes: "d-ɒ-k-t-ə-r",   emoji: "👨‍⚕️", level: "Medium", category: "People" },
  { word: "finger",  phonemes: "f-ɪ-ŋ-g-ə-r",   emoji: "☝️", level: "Medium", category: "Body Parts" },
  { word: "zebra",   phonemes: "z-iː-b-r-ə",    emoji: "🦓", level: "Medium", category: "Animals" },
  { word: "cookie",  phonemes: "k-ʊ-k-i",       emoji: "🍪", level: "Medium", category: "Food" },
  { word: "window",  phonemes: "w-ɪ-n-d-oʊ",    emoji: "🪟", level: "Medium", category: "Home" },
  { word: "teacher", phonemes: "t-iː-tʃ-ə-r",   emoji: "👩‍🏫", level: "Medium", category: "People" },

  // ─── HARD — 3+ syllable words, consonant clusters, tricky blends ─────────────
  { word: "butterfly",    phonemes: "b-ʌ-t-ə-r-f-l-aɪ",          emoji: "🦋", level: "Hard", category: "Animals" },
  { word: "crocodile",    phonemes: "k-r-ɒ-k-ə-d-aɪ-l",           emoji: "🐊", level: "Hard", category: "Animals" },
  { word: "caterpillar",  phonemes: "k-æ-t-ə-r-p-ɪ-l-ə-r",        emoji: "🐛", level: "Hard", category: "Animals" },
  { word: "alligator",    phonemes: "æ-l-ɪ-g-eɪ-t-ə-r",           emoji: "🦎", level: "Hard", category: "Animals" },
  { word: "strawberry",   phonemes: "s-t-r-ɔ-b-ɛ-r-i",            emoji: "🍓", level: "Hard", category: "Food" },
  { word: "chocolate",    phonemes: "tʃ-ɒ-k-l-ɪ-t",               emoji: "🍫", level: "Hard", category: "Food" },
  { word: "watermelon",   phonemes: "w-ɔ-t-ə-r-m-ɛ-l-ə-n",        emoji: "🍉", level: "Hard", category: "Food" },
  { word: "spaghetti",    phonemes: "s-p-ə-g-ɛ-t-i",              emoji: "🍝", level: "Hard", category: "Food" },
  { word: "refrigerator", phonemes: "r-ɪ-f-r-ɪ-dʒ-ə-r-eɪ-t-ə-r", emoji: "🧊", level: "Hard", category: "Home" },
  { word: "television",   phonemes: "t-ɛ-l-ɪ-v-ɪ-ʒ-ə-n",         emoji: "📺", level: "Hard", category: "Home" },
  { word: "helicopter",   phonemes: "h-ɛ-l-ɪ-k-ɒ-p-t-ə-r",        emoji: "🚁", level: "Hard", category: "Transport" },
  { word: "ambulance",    phonemes: "æ-m-b-j-ə-l-ə-n-s",          emoji: "🚑", level: "Hard", category: "Transport" },
  { word: "submarine",    phonemes: "s-ʌ-b-m-ə-r-iː-n",           emoji: "🤿", level: "Hard", category: "Transport" },
  { word: "trampoline",   phonemes: "t-r-æ-m-p-ə-l-iː-n",         emoji: "🤸", level: "Hard", category: "Toys" },
  { word: "umbrella",     phonemes: "ʌ-m-b-r-ɛ-l-ə",              emoji: "☂️", level: "Hard", category: "Clothes" },
  { word: "thunderstorm", phonemes: "θ-ʌ-n-d-ə-r-s-t-ɔ-r-m",      emoji: "⛈️", level: "Hard", category: "Nature" },
  { word: "calculator",   phonemes: "k-æ-l-k-j-ə-l-eɪ-t-ə-r",    emoji: "🖩", level: "Hard", category: "School" },
  { word: "dictionary",   phonemes: "d-ɪ-k-ʃ-ə-n-ɛ-r-i",         emoji: "📖", level: "Hard", category: "School" },
  { word: "astronaut",    phonemes: "æ-s-t-r-ə-n-ɔ-t",            emoji: "👨‍🚀", level: "Hard", category: "People" },
  { word: "thermometer",  phonemes: "θ-ə-r-m-ɒ-m-ɪ-t-ə-r",        emoji: "🌡️", level: "Hard", category: "School" },
  { word: "octopus",      phonemes: "ɒ-k-t-ə-p-ə-s",              emoji: "🐙", level: "Hard", category: "Animals" },
  { word: "dinosaur",     phonemes: "d-aɪ-n-ə-s-ɔ-r",             emoji: "🦖", level: "Hard", category: "Animals" },
  { word: "playground",   phonemes: "p-l-eɪ-g-r-aʊ-n-d",          emoji: "🛝", level: "Hard", category: "Toys" },
  { word: "binoculars",   phonemes: "b-ɪ-n-ɒ-k-j-ə-l-ə-r-z",      emoji: "🔭", level: "Hard", category: "Toys" },
];

const DIFFICULTY_CONFIG: Record<Difficulty, { label: string; color: string; bg: string; activeBg: string; activeText: string; emoji: string }> = {
  Easy:   { label: "Easy",   color: "text-green-700",  bg: "bg-green-50 border-green-200",   activeBg: "bg-green-500",  activeText: "text-white", emoji: "🌱" },
  Medium: { label: "Medium", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", activeBg: "bg-yellow-500", activeText: "text-white", emoji: "⭐" },
  Hard:   { label: "Hard",   color: "text-orange-700", bg: "bg-orange-50 border-orange-200", activeBg: "bg-orange-500", activeText: "text-white", emoji: "🔥" },
};

const STORAGE_KEY = "speechbuddy_voice_difficulty";

type PageState = "pick" | "record" | "analysing" | "result";

export default function VoiceExercise() {
  const { isAuthenticated } = useAuth();

  // Persist difficulty selection in localStorage
  const [difficulty, setDifficulty] = useState<Difficulty>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "Easy" || saved === "Medium" || saved === "Hard") return saved;
    } catch {}
    return "Easy";
  });

  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  // All categories available for the selected difficulty level
  const availableCategories = Array.from(
    new Set(WORD_BANK.filter((w) => w.level === difficulty).map((w) => w.category))
  ).sort();

  const filteredWords = WORD_BANK.filter(
    (w) => w.level === difficulty && (categoryFilter === null || w.category === categoryFilter)
  );

  const [wordIndex, setWordIndex] = useState(0);
  const [pageState, setPageState] = useState<PageState>("pick");
  const [feedback, setFeedback] = useState<VoiceFeedback | null>(null);
  const [transcription, setTranscription] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [starsEarned, setStarsEarned] = useState<number>(0);
  const [showStarBanner, setShowStarBanner] = useState(false);

  // Reset word index and category filter when difficulty changes
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, difficulty); } catch {}
    setWordIndex(0);
    setFeedback(null);
    setTranscription("");
    setPageState("pick");
    setCategoryFilter(null);
  }, [difficulty]);

  const currentWord = filteredWords[wordIndex] ?? filteredWords[0]!;
  const cfg = DIFFICULTY_CONFIG[difficulty];

  const submitMutation = trpc.voice.submitAttempt.useMutation({
    onSuccess: (data) => {
      setFeedback(data.feedback as VoiceFeedback);
      setTranscription(data.transcription);
      setStarsEarned(data.starsEarned ?? 0);
      setPageState("result");
      // Show star banner briefly if stars were earned
      if ((data.starsEarned ?? 0) > 0) {
        setShowStarBanner(true);
        setTimeout(() => setShowStarBanner(false), 3000);
      }
      trackEvent("exercise_complete", {
        stars_earned: data.starsEarned ?? 0,
        current_streak: data.newStreak ?? 0,
        milestone_reached: data.newMilestone ?? null,
        difficulty,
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
    setWordIndex((i) => (i + 1) % filteredWords.length);
    setPageState("pick");
  };

  const handlePickWord = (idx: number) => {
    setWordIndex(idx);
    setFeedback(null);
    setTranscription("");
    setPageState("record");
  };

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
            {wordIndex + 1}/{filteredWords.length}
          </span>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">

        {/* ── Guest banner ── */}
        {!isAuthenticated && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
            <span className="text-xl">🌟</span>
            <div className="flex-1">
              <p className="text-xs font-black text-amber-800">Guest Mode — AI feedback works, but progress won't be saved.</p>
            </div>
            <a
              href={getLoginUrl()}
              className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-3 py-1.5 rounded-xl transition-colors"
            >
              Sign In
            </a>
          </div>
        )}

        {/* ── Category filter chips ─────────────────────────────────────── */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { setCategoryFilter(null); setWordIndex(0); setPageState("pick"); }}
            className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all active:scale-95 ${
              categoryFilter === null
                ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-purple-300"
            }`}
          >
            All
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setCategoryFilter(cat); setWordIndex(0); setPageState("pick"); }}
              className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all active:scale-95 ${
                categoryFilter === cat
                  ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:border-purple-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ── Difficulty selector tabs ─────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1">
          {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => {
            const lcfg = DIFFICULTY_CONFIG[level];
            const isActive = difficulty === level;
            return (
              <button
                key={level}
                onClick={() => setDifficulty(level)}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-black transition-all duration-200 active:scale-95 ${
                  isActive
                    ? `${lcfg.activeBg} ${lcfg.activeText} shadow-sm`
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                <span>{lcfg.emoji}</span>
                <span>{lcfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Current word card ────────────────────────────────────────────── */}
        <motion.div
          key={currentWord.word}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-md border border-purple-100 px-6 py-6 text-center"
        >
          <p className="text-6xl mb-2">{currentWord.emoji}</p>
          <p className="text-4xl font-black text-gray-800 mb-1">{currentWord.word}</p>
          <p className="text-sm text-gray-400 font-mono">{currentWord.phonemes}</p>
          <span className={`inline-block mt-2 text-xs font-bold px-3 py-1 rounded-full border ${cfg.bg} ${cfg.color}`}>
            {cfg.emoji} {cfg.label}
          </span>
        </motion.div>

        {/* Error */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-red-600 text-sm text-center">
            {errorMsg}
          </div>
        )}

        {/* ── State machine ─────────────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {/* Word picker grid */}
          {pageState === "pick" && (
            <motion.div
              key="pick"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <p className="text-center text-gray-500 text-sm font-semibold">
                Tap a word to practise it:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {filteredWords.map((w, i) => (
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
                    <div className="min-w-0">
                      <p className="font-black text-gray-800 text-sm">{w.word}</p>
                      <span className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${DIFFICULTY_CONFIG[w.level].bg} ${DIFFICULTY_CONFIG[w.level].color}`}>
                        {DIFFICULTY_CONFIG[w.level].emoji} {w.level}
                      </span>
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
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              {/* ── Animated star award banner ── */}
              <AnimatePresence>
                {showStarBanner && starsEarned > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85, y: -10 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className="bg-gradient-to-r from-yellow-400 to-orange-400 rounded-2xl px-5 py-3 flex items-center justify-center gap-3 shadow-md"
                  >
                    <span className="text-3xl">{"⭐".repeat(starsEarned)}</span>
                    <div className="text-white">
                      <p className="font-black text-lg leading-tight">+{starsEarned} {starsEarned === 1 ? "Star" : "Stars"} Earned!</p>
                      <p className="text-xs opacity-90">Added to your total ✨</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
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
