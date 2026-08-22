/**
 * Exercises hub page (/exercises)
 * Shows four exercise types: Rhyming Pairs, Sentence Repetition, Tongue Twisters, Picture Naming.
 * Each exercise type is fully self-contained in this file.
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trackEvent } from "@/lib/analytics";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "wouter";

// ── Types ─────────────────────────────────────────────────────────────────────
type ExerciseType = "hub" | "rhyming" | "sentences" | "twisters" | "pictures";

const EXERCISE_PROGRESS_KEYS = ["rhyming", "sentences", "twisters", "pictures"] as const;
type ExerciseProgressKey = (typeof EXERCISE_PROGRESS_KEYS)[number];
const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";

// ── Rhyming Pairs data ────────────────────────────────────────────────────────
const RHYMING_ROUNDS: { word: string; emoji: string; choices: { word: string; emoji: string; correct: boolean }[] }[] = [
  {
    word: "cat", emoji: "🐱",
    choices: [
      { word: "hat", emoji: "🎩", correct: true },
      { word: "dog", emoji: "🐶", correct: false },
      { word: "sun", emoji: "☀️", correct: false },
      { word: "mat", emoji: "🪣", correct: true },
    ],
  },
  {
    word: "ball", emoji: "⚽",
    choices: [
      { word: "wall", emoji: "🧱", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "tall", emoji: "🏗️", correct: true },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "bee", emoji: "🐝",
    choices: [
      { word: "tree", emoji: "🌳", correct: true },
      { word: "cat", emoji: "🐱", correct: false },
      { word: "sea", emoji: "🌊", correct: true },
      { word: "hat", emoji: "🎩", correct: false },
    ],
  },
  {
    word: "cake", emoji: "🎂",
    choices: [
      { word: "lake", emoji: "🏞️", correct: true },
      { word: "dog", emoji: "🐶", correct: false },
      { word: "make", emoji: "🔨", correct: true },
      { word: "bus", emoji: "🚌", correct: false },
    ],
  },
  {
    word: "star", emoji: "⭐",
    choices: [
      { word: "car", emoji: "🚗", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "jar", emoji: "🫙", correct: true },
      { word: "sun", emoji: "☀️", correct: false },
    ],
  },
  {
    word: "king", emoji: "👑",
    choices: [
      { word: "ring", emoji: "💍", correct: true },
      { word: "ball", emoji: "⚽", correct: false },
      { word: "sing", emoji: "🎤", correct: true },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "frog", emoji: "🐸",
    choices: [
      { word: "dog", emoji: "🐶", correct: true },
      { word: "log", emoji: "🪵", correct: true },
      { word: "bee", emoji: "🐝", correct: false },
      { word: "sun", emoji: "☀️", correct: false },
    ],
  },
  {
    word: "boat", emoji: "⛵",
    choices: [
      { word: "goat", emoji: "🐐", correct: true },
      { word: "coat", emoji: "🧥", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "tree", emoji: "🌳", correct: false },
    ],
  },
  {
    word: "moon", emoji: "🌙",
    choices: [
      { word: "spoon", emoji: "🥄", correct: true },
      { word: "balloon", emoji: "🎈", correct: true },
      { word: "cat", emoji: "🐱", correct: false },
      { word: "hat", emoji: "🎩", correct: false },
    ],
  },
  {
    word: "duck", emoji: "🦆",
    choices: [
      { word: "truck", emoji: "🚚", correct: true },
      { word: "luck", emoji: "🍀", correct: true },
      { word: "star", emoji: "⭐", correct: false },
      { word: "bee", emoji: "🐝", correct: false },
    ],
  },
  {
    word: "light", emoji: "💡",
    choices: [
      { word: "kite", emoji: "🪁", correct: true },
      { word: "night", emoji: "🌃", correct: true },
      { word: "frog", emoji: "🐸", correct: false },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "pear", emoji: "🍐",
    choices: [
      { word: "bear", emoji: "🐻", correct: true },
      { word: "chair", emoji: "🪑", correct: true },
      { word: "sun", emoji: "☀️", correct: false },
      { word: "fish", emoji: "🐟", correct: false },
    ],
  },
];

// ── Sentence Repetition data ──────────────────────────────────────────────────
const SENTENCES: { sentence: string; emoji: string; level: "Easy" | "Medium" | "Hard" }[] = [
  { sentence: "The cat sat on the mat.", emoji: "🐱", level: "Easy" },
  { sentence: "I like to eat red apples.", emoji: "🍎", level: "Easy" },
  { sentence: "The big dog runs fast.", emoji: "🐶", level: "Easy" },
  { sentence: "She has a blue ball.", emoji: "⚽", level: "Easy" },
  { sentence: "The sun is hot today.", emoji: "☀️", level: "Easy" },
  { sentence: "My little fish swims in the bowl.", emoji: "🐟", level: "Medium" },
  { sentence: "The yellow butterfly flew over the garden.", emoji: "🦋", level: "Medium" },
  { sentence: "We played in the park after school.", emoji: "🏫", level: "Medium" },
  { sentence: "She found a shiny purple shell on the beach.", emoji: "🐚", level: "Medium" },
  { sentence: "The rabbit hopped quickly through the green grass.", emoji: "🐰", level: "Medium" },
  { sentence: "The astronaut floated slowly through outer space.", emoji: "👨‍🚀", level: "Hard" },
  { sentence: "She carefully placed the chocolate strawberries on the tray.", emoji: "🍓", level: "Hard" },
  { sentence: "The helicopter landed on the rooftop of the tall building.", emoji: "🚁", level: "Hard" },
  { sentence: "My little brother loves to eat spaghetti with meatballs.", emoji: "🍝", level: "Hard" },
  { sentence: "The thunderstorm knocked down the old oak tree in the garden.", emoji: "⛈️", level: "Hard" },
  { sentence: "I can wash my hands before lunch.", emoji: "🧼", level: "Easy" },
  { sentence: "Please pass the blue cup.", emoji: "🥤", level: "Easy" },
  { sentence: "We see a bright star tonight.", emoji: "⭐", level: "Easy" },
  { sentence: "The friendly teacher reads a story to the class.", emoji: "👩‍🏫", level: "Medium" },
  { sentence: "My noisy train goes around the track.", emoji: "🚂", level: "Medium" },
  { sentence: "We packed a picnic for the sunny park.", emoji: "🧺", level: "Medium" },
  { sentence: "The curious dinosaur carefully carried a purple umbrella.", emoji: "🦕", level: "Hard" },
  { sentence: "Our family planted strawberries beside the garden fence.", emoji: "🍓", level: "Hard" },
  { sentence: "The cheerful firefighter drove the red engine quickly.", emoji: "🚒", level: "Hard" },
];

// ── Tongue Twisters data ──────────────────────────────────────────────────────
const TWISTERS: { text: string; emoji: string; tip: string; level: "Easy" | "Medium" | "Hard" }[] = [
  { text: "She sells seashells by the seashore.", emoji: "🐚", tip: "Focus on the 'sh' and 's' sounds.", level: "Easy" },
  { text: "Red lorry, yellow lorry.", emoji: "🚛", tip: "Say it slowly first, then speed up!", level: "Easy" },
  { text: "Big black bugs bleed blue blood.", emoji: "🐛", tip: "Watch the 'bl' blend each time.", level: "Easy" },
  { text: "How much wood would a woodchuck chuck?", emoji: "🪵", tip: "Stress the 'w' and 'ch' sounds.", level: "Medium" },
  { text: "Peter Piper picked a peck of pickled peppers.", emoji: "🌶️", tip: "Keep the 'p' sounds crisp and clear.", level: "Medium" },
  { text: "Fuzzy Wuzzy was a bear. Fuzzy Wuzzy had no hair.", emoji: "🐻", tip: "The 'w' and 'z' sounds are the tricky part.", level: "Medium" },
  { text: "Six slippery snails slid slowly seaward.", emoji: "🐌", tip: "Slow down on every 's' sound.", level: "Hard" },
  { text: "Unique New York, unique New York, you know you need unique New York.", emoji: "🗽", tip: "The 'ny' blend is the challenge here.", level: "Hard" },
  { text: "The thirty-three thieves thought that they thrilled the throne throughout Thursday.", emoji: "👑", tip: "Practice the 'th' sound carefully.", level: "Hard" },
  { text: "Tiny turtles take turns.", emoji: "🐢", tip: "Tap the /t/ sound at the start of each word.", level: "Easy" },
  { text: "Busy bees buzz by blue bells.", emoji: "🐝", tip: "Keep your lips together for each /b/ sound.", level: "Easy" },
  { text: "Silly snakes slither slowly through the sand.", emoji: "🐍", tip: "Let the /s/ sound flow slowly and smoothly.", level: "Medium" },
  { text: "Happy hippos hop home.", emoji: "🦛", tip: "Use a soft puff of air for the /h/ sound.", level: "Medium" },
  { text: "Brave brown bears bring bright blue berries.", emoji: "🐻", tip: "Make each /br/ blend clear before moving on.", level: "Hard" },
  { text: "Three friendly frogs threw tiny green threads.", emoji: "🐸", tip: "Take your time with the /th/ and /fr/ sounds.", level: "Hard" },
];

// ── Picture Naming data ───────────────────────────────────────────────────────
const PICTURES: { word: string; emoji: string; hint: string; category: string }[] = [
  { word: "elephant", emoji: "🐘", hint: "A big grey animal with a long trunk", category: "Animals" },
  { word: "butterfly", emoji: "🦋", hint: "A colourful insect with beautiful wings", category: "Animals" },
  { word: "strawberry", emoji: "🍓", hint: "A small red fruit with tiny seeds", category: "Food" },
  { word: "helicopter", emoji: "🚁", hint: "A flying machine with spinning blades", category: "Transport" },
  { word: "rainbow", emoji: "🌈", hint: "Colourful arc in the sky after rain", category: "Nature" },
  { word: "umbrella", emoji: "☂️", hint: "You open this when it rains", category: "Clothes" },
  { word: "caterpillar", emoji: "🐛", hint: "A wriggly creature that becomes a butterfly", category: "Animals" },
  { word: "watermelon", emoji: "🍉", hint: "A big green fruit that's red inside", category: "Food" },
  { word: "ambulance", emoji: "🚑", hint: "A vehicle that helps sick people fast", category: "Transport" },
  { word: "astronaut", emoji: "👨‍🚀", hint: "A person who travels to outer space", category: "People" },
  { word: "thermometer", emoji: "🌡️", hint: "A tool that measures temperature", category: "School" },
  { word: "trampoline", emoji: "🤸", hint: "A bouncy thing you jump on for fun", category: "Toys" },
  { word: "giraffe", emoji: "🦒", hint: "A tall animal with a very long neck", category: "Animals" },
  { word: "penguin", emoji: "🐧", hint: "A black and white bird that likes cold places", category: "Animals" },
  { word: "broccoli", emoji: "🥦", hint: "A small green vegetable that looks like a tree", category: "Food" },
  { word: "avocado", emoji: "🥑", hint: "A green fruit with a big round stone", category: "Food" },
  { word: "fire engine", emoji: "🚒", hint: "A big red vehicle that helps put out fires", category: "Transport" },
  { word: "sailboat", emoji: "⛵", hint: "A boat that uses wind in a tall sail", category: "Transport" },
  { word: "volcano", emoji: "🌋", hint: "A mountain that can burst with hot lava", category: "Nature" },
  { word: "snowflake", emoji: "❄️", hint: "A tiny icy shape that falls in winter", category: "Nature" },
  { word: "refrigerator", emoji: "🧊", hint: "A cold kitchen machine that keeps food fresh", category: "Home" },
  { word: "backpack", emoji: "🎒", hint: "A bag you carry on your back for school", category: "School" },
  { word: "binoculars", emoji: "🔭", hint: "A tool that helps you see far away", category: "Toys" },
  { word: "shoulder", emoji: "🧍", hint: "The body part between your neck and arm", category: "Body Parts" },
];

// ── Sub-exercise components ───────────────────────────────────────────────────

function RhymingExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = RHYMING_ROUNDS[roundIdx]!;
  const correctCount = round.choices.filter((c) => c.correct).length;

  const handleSelect = (i: number) => {
    if (submitted) return;
    setSelected((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  };

  const handleSubmit = () => {
    if (selected.length === 0) return;
    setSubmitted(true);
    const correct = selected.filter((i) => round.choices[i]!.correct).length;
    const wrong = selected.filter((i) => !round.choices[i]!.correct).length;
    setScore((s) => s + Math.max(0, correct - wrong));
  };

  const handleNext = () => {
    if (roundIdx + 1 >= RHYMING_ROUNDS.length) {
      onComplete();
      setFinished(true);
    } else {
      setRoundIdx((i) => i + 1);
      setSelected([]);
      setSubmitted(false);
    }
  };

  if (finished) {
    return (
      <div className="text-center py-10 space-y-4">
        <p className="text-6xl">🏆</p>
        <h2 className="text-2xl font-black text-gray-800">All done!</h2>
        <p className="text-gray-500">You scored <span className="font-black text-purple-600">{score}</span> points across {RHYMING_ROUNDS.length} rounds.</p>
        <button onClick={() => { setRoundIdx(0); setSelected([]); setSubmitted(false); setScore(0); setFinished(false); }}
          className="bg-purple-600 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
          Play Again 🔄
        </button>
        <button onClick={onBack} className="block mx-auto text-purple-500 text-sm font-bold mt-2">← Back to Exercises</button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-purple-500 font-bold text-sm">← Back</button>
        <span className="text-sm font-bold text-gray-500">Round {roundIdx + 1}/{RHYMING_ROUNDS.length}</span>
      </div>
      <div className="bg-white rounded-3xl shadow-md border border-purple-100 p-6 text-center">
        <p className="text-xs font-bold text-purple-500 uppercase tracking-widest mb-2">Which words rhyme with…</p>
        <p className="text-6xl mb-2">{round.emoji}</p>
        <p className="text-4xl font-black text-gray-800">{round.word}</p>
        <p className="text-xs text-gray-400 mt-1">Select all words that rhyme!</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {round.choices.map((c, i) => {
          const isSelected = selected.includes(i);
          const isCorrect = c.correct;
          let cls = "bg-white border-gray-200 text-gray-700";
          if (submitted) {
            cls = isCorrect
              ? "bg-green-50 border-green-400 text-green-800"
              : isSelected
              ? "bg-red-50 border-red-400 text-red-700"
              : "bg-white border-gray-200 text-gray-400 opacity-60";
          } else if (isSelected) {
            cls = "bg-purple-50 border-purple-400 text-purple-800";
          }
          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-4 font-black transition-all active:scale-95 ${cls}`}
            >
              <span className="text-3xl">{c.emoji}</span>
              <span className="text-base">{c.word}</span>
              {submitted && isCorrect && <span className="text-xs">✅ rhymes!</span>}
              {submitted && isSelected && !isCorrect && <span className="text-xs">❌ nope</span>}
            </button>
          );
        })}
      </div>
      {!submitted ? (
        <button
          onClick={handleSubmit}
          disabled={selected.length === 0}
          className="w-full bg-purple-600 disabled:bg-gray-300 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all"
        >
          Check Answers ✓
        </button>
      ) : (
        <button onClick={handleNext} className="w-full bg-green-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
          {roundIdx + 1 >= RHYMING_ROUNDS.length ? "See Results 🏆" : "Next Round →"}
        </button>
      )}
    </div>
  );
}

function SentenceExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [levelFilter, setLevelFilter] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const sentences = SENTENCES.filter((s) => s.level === levelFilter);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const current = sentences[idx % sentences.length]!;

  const handleNext = () => {
    onComplete();
    setIdx((i) => (i + 1) % sentences.length);
    setRevealed(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-purple-500 font-bold text-sm">← Back</button>
        <span className="text-sm font-bold text-gray-500">{idx + 1}/{sentences.length}</span>
      </div>
      {/* Level tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1">
        {(["Easy", "Medium", "Hard"] as const).map((lv) => (
          <button key={lv} onClick={() => { setLevelFilter(lv); setIdx(0); setRevealed(false); }}
            className={`flex-1 py-2 text-sm font-black rounded-xl transition-all ${levelFilter === lv ? "bg-purple-600 text-white shadow-sm" : "text-gray-500 hover:bg-gray-50"}`}>
            {lv}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-3xl shadow-md border border-purple-100 p-6 text-center space-y-4">
        <p className="text-xs font-bold text-purple-500 uppercase tracking-widest">Listen, then repeat!</p>
        <p className="text-5xl">{current.emoji}</p>
        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.p key="sentence" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="text-xl font-black text-gray-800 leading-snug">
              "{current.sentence}"
            </motion.p>
          ) : (
            <motion.div key="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="h-14 flex items-center justify-center">
              <p className="text-gray-400 text-sm font-semibold">Tap to reveal the sentence</p>
            </motion.div>
          )}
        </AnimatePresence>
        {!revealed && (
          <button onClick={() => setRevealed(true)}
            className="bg-purple-600 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
            👁️ Reveal Sentence
          </button>
        )}
      </div>
      {revealed && (
        <div className="space-y-3">
          <p className="text-center text-sm text-gray-500 font-semibold">Say it out loud, then move on!</p>
          <button onClick={handleNext}
            className="w-full bg-green-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
            Next Sentence →
          </button>
        </div>
      )}
    </div>
  );
}

function TwisterExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [levelFilter, setLevelFilter] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const twisters = TWISTERS.filter((t) => t.level === levelFilter);
  const [idx, setIdx] = useState(0);
  const [showTip, setShowTip] = useState(false);

  const current = twisters[idx % twisters.length]!;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-purple-500 font-bold text-sm">← Back</button>
        <span className="text-sm font-bold text-gray-500">{idx + 1}/{twisters.length}</span>
      </div>
      {/* Level tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1">
        {(["Easy", "Medium", "Hard"] as const).map((lv) => (
          <button key={lv} onClick={() => { setLevelFilter(lv); setIdx(0); setShowTip(false); }}
            className={`flex-1 py-2 text-sm font-black rounded-xl transition-all ${levelFilter === lv ? "bg-orange-500 text-white shadow-sm" : "text-gray-500 hover:bg-gray-50"}`}>
            {lv}
          </button>
        ))}
      </div>
      <motion.div key={current.text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-md border border-orange-100 p-6 text-center space-y-4">
        <p className="text-xs font-bold text-orange-500 uppercase tracking-widest">🌀 Tongue Twister</p>
        <p className="text-5xl">{current.emoji}</p>
        <p className="text-xl font-black text-gray-800 leading-snug">"{current.text}"</p>
        <p className="text-xs text-gray-400">Say it 3 times fast!</p>
        {showTip ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-3">
            <p className="text-sm text-orange-700 font-semibold">💡 {current.tip}</p>
          </motion.div>
        ) : (
          <button onClick={() => setShowTip(true)}
            className="text-orange-500 text-xs font-bold underline underline-offset-2">
            Show tip
          </button>
        )}
      </motion.div>
      <button onClick={() => { onComplete(); setIdx((i) => (i + 1) % twisters.length); setShowTip(false); }}
        className="w-full bg-orange-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
        Next Twister →
      </button>
    </div>
  );
}

function PictureExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const current = PICTURES[idx]!;

  const handleNext = () => {
    onComplete();
    setIdx((i) => (i + 1) % PICTURES.length);
    setRevealed(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-purple-500 font-bold text-sm">← Back</button>
        <span className="text-sm font-bold text-gray-500">{idx + 1}/{PICTURES.length}</span>
      </div>
      <motion.div key={current.word} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl shadow-md border border-purple-100 p-8 text-center space-y-4">
        <p className="text-xs font-bold text-purple-500 uppercase tracking-widest">What is this?</p>
        <p className="text-8xl">{current.emoji}</p>
        <p className="text-sm text-gray-500 italic">"{current.hint}"</p>
        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.div key="word" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
              <p className="text-3xl font-black text-purple-700">{current.word}</p>
              <span className="inline-block bg-purple-100 text-purple-600 text-xs font-bold px-3 py-1 rounded-full">
                {current.category}
              </span>
            </motion.div>
          ) : (
            <motion.div key="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <button onClick={() => setRevealed(true)}
                className="bg-purple-600 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
                🔍 Reveal Word
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {revealed && (
        <div className="space-y-3">
          <p className="text-center text-sm text-gray-500 font-semibold">Say it out loud, then try the next one!</p>
          <button onClick={handleNext}
            className="w-full bg-green-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
            Next Picture →
          </button>
        </div>
      )}
    </div>
  );
}

// ── Hub card data ─────────────────────────────────────────────────────────────
const EXERCISE_CARDS = [
  {
    id: "rhyming" as ExerciseType,
    title: "Rhyming Pairs",
    emoji: "🎵",
    description: "Tap all the words that rhyme with the target word.",
    color: "from-pink-400 to-rose-500",
    badge: `${RHYMING_ROUNDS.length} rounds`,
  },
  {
    id: "sentences" as ExerciseType,
    title: "Sentence Repetition",
    emoji: "💬",
    description: "Read a sentence out loud and practise saying it clearly.",
    color: "from-blue-400 to-indigo-500",
    badge: `${SENTENCES.length} sentences`,
  },
  {
    id: "twisters" as ExerciseType,
    title: "Tongue Twisters",
    emoji: "🌀",
    description: "Say the tricky phrase 3 times fast without stumbling!",
    color: "from-orange-400 to-amber-500",
    badge: `${TWISTERS.length} twisters`,
  },
  {
    id: "pictures" as ExerciseType,
    title: "Picture Naming",
    emoji: "🖼️",
    description: "Look at the picture, guess the word, then say it aloud.",
    color: "from-green-400 to-teal-500",
    badge: `${PICTURES.length} pictures`,
  },
];

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Exercises() {
  const { isAuthenticated } = useAuth();
  const [activeExercise, setActiveExercise] = useState<ExerciseType>("hub");
  const [guestCompletedKeys, setGuestCompletedKeys] = useState<ExerciseProgressKey[]>([]);
  const progressQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => {
    const requestedCategory = new URLSearchParams(window.location.search).get("category");
    if (requestedCategory && EXERCISE_PROGRESS_KEYS.includes(requestedCategory as ExerciseProgressKey)) {
      setActiveExercise(requestedCategory as ExerciseProgressKey);
    }
  }, []);
  const utils = trpc.useUtils();
  const saveCompletion = trpc.exerciseProgress.complete.useMutation({
    onSuccess: (data) => {
      utils.exerciseProgress.get.setData(undefined, { completedKeys: data.completedKeys });
    },
  });

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[];
      setGuestCompletedKeys(saved.filter((key): key is ExerciseProgressKey => EXERCISE_PROGRESS_KEYS.includes(key as ExerciseProgressKey)));
    } catch {
      setGuestCompletedKeys([]);
    }
  }, [isAuthenticated]);

  const completedKeys = isAuthenticated
    ? (progressQuery.data?.completedKeys ?? [])
    : guestCompletedKeys;
  const completedCount = EXERCISE_PROGRESS_KEYS.filter((key) => completedKeys.includes(key)).length;

  const markComplete = (exerciseKey: ExerciseProgressKey) => {
    if (!completedKeys.includes(exerciseKey)) {
      trackEvent("exercise_section_complete", { exercise_key: exerciseKey, saved_to_account: isAuthenticated });
      if (isAuthenticated) {
        saveCompletion.mutate({ exerciseKey });
      } else {
        setGuestCompletedKeys((current) => {
          const next = current.includes(exerciseKey) ? current : [...current, exerciseKey];
          localStorage.setItem(GUEST_EXERCISE_PROGRESS_KEY, JSON.stringify(next));
          return next;
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-20">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-purple-100 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          {activeExercise === "hub" ? (
            <Link href="/" className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</Link>
          ) : (
            <button onClick={() => setActiveExercise("hub")} className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</button>
          )}
          <div className="flex-1">
            <h1 className="text-lg font-black text-gray-800">🎯 Exercises</h1>
            <p className="text-xs text-gray-500">
              {activeExercise === "hub"
                ? "Choose an exercise type"
                : EXERCISE_CARDS.find((c) => c.id === activeExercise)?.title}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">
        {/* Guest banner */}
        {!isAuthenticated && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
            <span className="text-xl">🌟</span>
            <p className="flex-1 text-xs font-black text-amber-800">Guest Mode — Sign in to save your progress!</p>
            <a href={getLoginUrl()} className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-3 py-1.5 rounded-xl transition-colors">
              Sign In
            </a>
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeExercise === "hub" && (
            <motion.div key="hub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-white rounded-3xl border border-purple-100 shadow-sm p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-gray-800">🌟 Your exercise journey</p>
                    <p className="text-xs text-gray-500 mt-0.5">{completedCount} of {EXERCISE_PROGRESS_KEYS.length} activity types completed</p>
                  </div>
                  <span className="text-sm font-black text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl">{Math.round((completedCount / EXERCISE_PROGRESS_KEYS.length) * 100)}%</span>
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-purple-100 overflow-hidden">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500" animate={{ width: `${(completedCount / EXERCISE_PROGRESS_KEYS.length) * 100}%` }} transition={{ duration: 0.25 }} />
                </div>
              </div>
              <p className="text-center text-gray-500 text-sm font-semibold">Pick an exercise to get started:</p>
              <div className="grid grid-cols-1 gap-4">
                {EXERCISE_CARDS.map((card, i) => (
                  <motion.button
                    key={card.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    onClick={() => setActiveExercise(card.id)}
                    className={`relative overflow-hidden bg-gradient-to-r ${card.color} rounded-3xl p-5 text-left shadow-md active:scale-[0.98] transition-transform`}
                  >
                    <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full" />
                    <div className="relative z-10 flex items-center gap-4">
                      <span className="text-5xl">{card.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-white font-black text-lg leading-tight">{card.title}</p>
                          <span className="bg-white/25 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">{card.badge}</span>
                        </div>
                        <p className="text-white/80 text-sm leading-snug">{card.description}</p>
                        {completedKeys.includes(card.id) && <p className="text-white text-xs font-black mt-1">✓ Completed</p>}
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden">
                            <motion.div className="h-full rounded-full bg-white" animate={{ width: completedKeys.includes(card.id) ? "100%" : "0%" }} transition={{ duration: 0.25 }} />
                          </div>
                          <span className="text-[10px] font-black text-white">{completedKeys.includes(card.id) ? "100%" : "0%"}</span>
                        </div>
                      </div>
                      <span className="text-white/70 text-xl shrink-0">→</span>
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Link to Voice Practice */}
              <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-4 flex items-center gap-3">
                <span className="text-3xl">🎤</span>
                <div className="flex-1">
                  <p className="font-black text-gray-800 text-sm">Voice Practice</p>
                  <p className="text-xs text-gray-500">Record yourself saying words and get AI feedback</p>
                </div>
                <Link href="/voice" className="bg-purple-600 text-white text-xs font-black px-4 py-2 rounded-xl active:scale-95 transition-transform">
                  Go →
                </Link>
              </div>
            </motion.div>
          )}

          {activeExercise === "rhyming" && (
            <motion.div key="rhyming" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <RhymingExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("rhyming")} />
            </motion.div>
          )}

          {activeExercise === "sentences" && (
            <motion.div key="sentences" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <SentenceExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("sentences")} />
            </motion.div>
          )}

          {activeExercise === "twisters" && (
            <motion.div key="twisters" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <TwisterExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("twisters")} />
            </motion.div>
          )}

          {activeExercise === "pictures" && (
            <motion.div key="pictures" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <PictureExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("pictures")} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
