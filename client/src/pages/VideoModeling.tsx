/**
 * VideoModeling page (/video-modeling)
 *
 * Peer-video modeling feature inspired by Speech Blubs:
 *  - Child watches a nursery-rhyme video of a peer singing/speaking
 *  - Animated overlays (musical notes, microphone) keep it engaging
 *  - Confetti celebration fires at the end of each video
 *  - Works for guests and logged-in users alike
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { VoiceRecorder, type RecordingResult } from "@/components/VoiceRecorder";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getActiveChild, readLocalPracticeState, saveLocalPracticeState } from "@/lib/localPractice";
import { trpc } from "@/lib/trpc";

// ── Playlist ──────────────────────────────────────────────────────────────────
// Using YouTube nocookie embeds so no tracking cookies are set.
type SongCategory = "Nursery Rhymes" | "Animal Sounds" | "Action Songs" | "Counting Songs";

const PLAYLIST: {
  id: string;
  title: string;
  emoji: string;
  youtubeId: string;
  color: string;
  tip: string;
  category: SongCategory;
}[] = [
  // ── Nursery Rhymes ────────────────────────────────────────────────────────
  {
    id: "wheels",
    title: "Wheels on the Bus",
    emoji: "🚌",
    youtubeId: "e_04ZrNroTo",
    color: "from-yellow-400 to-orange-500",
    tip: "Move your arms like the wipers going swish-swish-swish!",
    category: "Nursery Rhymes",
  },
  {
    id: "twinkle",
    title: "Twinkle Twinkle Little Star",
    emoji: "⭐",
    youtubeId: "yCjJyiqpAuU",
    color: "from-indigo-400 to-purple-600",
    tip: "Open and close your fingers like a twinkling star!",
    category: "Nursery Rhymes",
  },
  {
    id: "baa",
    title: "Baa Baa Black Sheep",
    emoji: "🐑",
    youtubeId: "VmFNjQJEBTQ",
    color: "from-green-400 to-teal-500",
    tip: "Can you say 'baa baa' like a sheep?",
    category: "Nursery Rhymes",
  },
  {
    id: "itsy",
    title: "Itsy Bitsy Spider",
    emoji: "🕷️",
    youtubeId: "l4WNrvVjiTw",
    color: "from-pink-400 to-rose-500",
    tip: "Walk your fingers up your arm like a climbing spider!",
    category: "Nursery Rhymes",
  },
  {
    id: "abc",
    title: "ABC Song",
    emoji: "🔤",
    youtubeId: "75p-N9YKqNo",
    color: "from-blue-400 to-cyan-500",
    tip: "Point to each letter as you sing along!",
    category: "Nursery Rhymes",
  },
  {
    id: "jackjill",
    title: "Jack and Jill",
    emoji: "⛰️",
    youtubeId: "J4SM8RJxoRo",
    color: "from-sky-400 to-blue-500",
    tip: "Try to say 'Jack and Jill went up the hill' clearly!",
    category: "Nursery Rhymes",
  },
  {
    id: "humpty",
    title: "Humpty Dumpty",
    emoji: "🥚",
    youtubeId: "1TXs-qHNHkI",
    color: "from-orange-400 to-red-500",
    tip: "Say 'Humpty Dumpty' — can you feel the 'ty' sound at the end?",
    category: "Nursery Rhymes",
  },

  // ── Animal Sounds ─────────────────────────────────────────────────────────
  {
    id: "oldmacdonald",
    title: "Old MacDonald Had a Farm",
    emoji: "🐄",
    youtubeId: "5HbElEqm1TQ",
    color: "from-amber-400 to-yellow-600",
    tip: "Make the animal sounds as loud as you can!",
    category: "Animal Sounds",
  },
  {
    id: "fivelittleducks",
    title: "Five Little Ducks",
    emoji: "🦆",
    youtubeId: "pnBMRFGMbfE",
    color: "from-yellow-300 to-green-400",
    tip: "Quack quack! Make a duck beak with your hand!",
    category: "Animal Sounds",
  },
  {
    id: "babyshark",
    title: "Baby Shark",
    emoji: "🦈",
    youtubeId: "XqZsoesa55w",
    color: "from-blue-400 to-indigo-600",
    tip: "Open and close your arms like a shark's jaws — doo doo doo!",
    category: "Animal Sounds",
  },
  {
    id: "brownbear",
    title: "Brown Bear, What Do You See?",
    emoji: "🐻",
    youtubeId: "WSgSHBDzMeI",
    color: "from-amber-600 to-brown-500",
    tip: "Say each animal name clearly as it appears!",
    category: "Animal Sounds",
  },

  // ── Action Songs ──────────────────────────────────────────────────────────
  {
    id: "headshoulder",
    title: "Head Shoulders Knees and Toes",
    emoji: "🙆",
    youtubeId: "ZanHgPprl-0",
    color: "from-purple-400 to-pink-500",
    tip: "Touch each body part as you sing — go faster each round!",
    category: "Action Songs",
  },
  {
    id: "happyclap",
    title: "If You're Happy and You Know It",
    emoji: "👏",
    youtubeId: "71hqRT9U0wg",
    color: "from-rose-400 to-orange-500",
    tip: "Clap your hands, stomp your feet, and shout hooray!",
    category: "Action Songs",
  },
  {
    id: "hokey",
    title: "Hokey Pokey",
    emoji: "💃",
    youtubeId: "iZinb6rGCvk",
    color: "from-fuchsia-400 to-purple-600",
    tip: "Put your right hand in and shake it all about!",
    category: "Action Songs",
  },
  {
    id: "jumpingjack",
    title: "Jump Jump Jump",
    emoji: "🐸",
    youtubeId: "sCNrK-n68CM",
    color: "from-green-400 to-emerald-600",
    tip: "Jump along every time you hear the word 'jump'!",
    category: "Action Songs",
  },

  // ── Counting Songs ────────────────────────────────────────────────────────
  {
    id: "fivemonkeys",
    title: "Five Little Monkeys",
    emoji: "🐒",
    youtubeId: "aIXgSFyBHCo",
    color: "from-orange-400 to-amber-500",
    tip: "Hold up 5 fingers and put one down for each monkey!",
    category: "Counting Songs",
  },
  {
    id: "teninbed",
    title: "Ten in the Bed",
    emoji: "🛏️",
    youtubeId: "FHnFCh-KrPo",
    color: "from-blue-300 to-indigo-500",
    tip: "Count backwards from 10 — hold up your fingers!",
    category: "Counting Songs",
  },
  {
    id: "onetwothree",
    title: "One Two Three Four Five",
    emoji: "🐟",
    youtubeId: "TE0LGIqFyGk",
    color: "from-cyan-400 to-teal-600",
    tip: "Count on your fingers — once I caught a fish alive!",
    category: "Counting Songs",
  },
  {
    id: "tengreen",
    title: "Ten Green Bottles",
    emoji: "🍾",
    youtubeId: "aBKDgQEkMlI",
    color: "from-green-500 to-emerald-700",
    tip: "Count down from 10 — how low can you go?",
    category: "Counting Songs",
  },
];

// ── Floating note animation ───────────────────────────────────────────────────
const NOTE_EMOJIS = ["🎵", "🎶", "🎼", "🎤", "🎸"];

function FloatingNote({ emoji, x, delay }: { emoji: string; x: number; delay: number }) {
  return (
    <motion.div
      className="absolute pointer-events-none select-none text-2xl z-20"
      style={{ left: `${x}%`, bottom: "10%" }}
      initial={{ opacity: 0, y: 0, scale: 0.5 }}
      animate={{ opacity: [0, 1, 1, 0], y: -180, scale: [0.5, 1, 1, 0.5] }}
      transition={{ duration: 2.5, delay, ease: "easeOut" }}
    >
      {emoji}
    </motion.div>
  );
}

// ── Confetti helper ───────────────────────────────────────────────────────────
function fireConfetti() {
  const end = Date.now() + 2500;
  const colors = ["#a855f7", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

  (function frame() {
    confetti({
      particleCount: 6,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors,
    });
    confetti({
      particleCount: 6,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

// ── Animated singing waveform (5 bouncing bars) ─────────────────────────────
function SingingWaveform() {
  return (
    <div className="flex items-end justify-center gap-1 h-8">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          className="w-2 rounded-full bg-gradient-to-t from-purple-500 to-pink-400"
          style={{ minHeight: 4 }}
          animate={{ height: [6, 20 + i * 4, 8, 28 - i * 3, 6] }}
          transition={{
            duration: 0.8 + i * 0.15,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.12,
          }}
        />
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
type PageState = "playlist" | "watching" | "celebrate";
// Typical nursery rhyme video duration used for simulated progress (seconds)
const SIMULATED_DURATION_S = 150;

function songCueWord(title: string) {
  return title.replace(/[^A-Za-z ]/g, "").trim().split(/\s+/)[0] || "song";
}

export default function VideoModeling() {
  const { isAuthenticated } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [pageState, setPageState] = useState<PageState>("playlist");
  const [activeIdx, setActiveIdx] = useState(0);
  const [noteKey, setNoteKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState<"All" | SongCategory>("All");
  // Elapsed seconds for simulated progress bar
  const [elapsed, setElapsed] = useState(0);
  // Set of PLAYLIST indices the user has watched
  const [watchedIds, setWatchedIds] = useState<Set<number>>(new Set());
  const [singAlongRecording, setSingAlongRecording] = useState<RecordingResult | null>(null);
  const [parentApprovedLyricCue, setParentApprovedLyricCue] = useState(false);
  const [lyricGuideOpen, setLyricGuideOpen] = useState(false);
  const [songWordCelebration, setSongWordCelebration] = useState(false);
  const [songNoteMessage, setSongNoteMessage] = useState<string | null>(null);
  const [songNoteSaved, setSongNoteSaved] = useState(false);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const songWordCelebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localSongAudioRef = useRef<HTMLAudioElement>(null);
  const lyricConsent = trpc.voice.requestComparisonConsent.useMutation();
  const lyricMatch = trpc.voice.comparePronunciation.useMutation();

  const CATEGORIES: ("All" | SongCategory)[] = ["All", "Nursery Rhymes", "Animal Sounds", "Action Songs", "Counting Songs"];
  const CATEGORY_EMOJIS: Record<string, string> = {
    "All": "🎵",
    "Nursery Rhymes": "👶",
    "Animal Sounds": "🐾",
    "Action Songs": "💃",
    "Counting Songs": "🔢",
  };
  const filteredPlaylist = activeCategory === "All"
    ? PLAYLIST
    : PLAYLIST.filter((v) => v.category === activeCategory);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const celebrateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedVideoIdRef = useRef<string | null>(null);

  const activeVideo = PLAYLIST[activeIdx]!;
  const activeCueWord = songCueWord(activeVideo.title);

  const handleVideoEnd = useCallback(() => {
    if (completedVideoIdRef.current === activeVideo.id) return;
    completedVideoIdRef.current = activeVideo.id;
    setWatchedIds((prev) => new Set(Array.from(prev).concat(activeIdx)));
    setPageState("celebrate");
    fireConfetti();
    celebrateTimerRef.current = setTimeout(() => {
      setActiveIdx((i) => (i + 1) % PLAYLIST.length);
      setPageState("playlist");
    }, 4000);
  }, [activeIdx, activeVideo.id]);

  // Listen for YouTube iframe API messages to detect video end
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== "https://www.youtube-nocookie.com" && e.origin !== "https://www.youtube.com") return;
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        // YouTube sends {event:"onStateChange", info: 0} when video ends
        if (data?.event === "onStateChange" && data?.info === 0) {
          handleVideoEnd();
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleVideoEnd]);

  // Spawn floating notes every 3 seconds while watching
  useEffect(() => {
    if (pageState !== "watching") return;
    const interval = setInterval(() => {
      setNoteKey((k) => k + 1);
    }, 3000);
    return () => clearInterval(interval);
  }, [pageState]);

  // Simulated elapsed-time progress bar while watching
  useEffect(() => {
    if (pageState !== "watching") {
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
      return;
    }
    setElapsed(0);
    elapsedTimerRef.current = setInterval(() => {
      setElapsed((s) => Math.min(s + 1, SIMULATED_DURATION_S));
    }, 1000);
    return () => { if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current); };
  }, [pageState, activeIdx]);

  // Clean up timers on unmount
  useEffect(() => () => {
    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    if (songWordCelebrationTimerRef.current) clearTimeout(songWordCelebrationTimerRef.current);
  }, []);

  const handlePickVideo = (idx: number) => {
    completedVideoIdRef.current = null;
    lyricMatch.reset();
    setSingAlongRecording(null);
    setParentApprovedLyricCue(false);
    setSongWordCelebration(false);
    setSongNoteMessage(null);
    setSongNoteSaved(false);
    setActiveIdx(idx);
    setPageState("watching");
    setNoteKey((k) => k + 1);
  };

  const handleBackToPlaylist = () => {
    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
    lyricMatch.reset();
    setSingAlongRecording(null);
    setParentApprovedLyricCue(false);
    setSongWordCelebration(false);
    setSongNoteMessage(null);
    setSongNoteSaved(false);
    setPageState("playlist");
  };

  const requestLyricMatch = async () => {
    if (!singAlongRecording || !parentApprovedLyricCue) return;
    setSongNoteMessage(null);
    setSongNoteSaved(false);
    try {
      const consent = await lyricConsent.mutateAsync({ targetWord: activeCueWord, parentConsent: true });
      lyricMatch.mutate({ targetWord: activeCueWord, audioBase64: singAlongRecording.audioBase64, mimeType: singAlongRecording.mimeType as "audio/webm" | "audio/wav" | "audio/ogg" | "audio/mp4" | "audio/mpeg", parentConsent: true, consentToken: consent.token }, {
        onSuccess: (data) => {
          if (data.wordMatchStatus !== "expected_word_transcribed") return;
          setSongWordCelebration(true);
          if (!prefersReducedMotion) fireConfetti();
          if (songWordCelebrationTimerRef.current) clearTimeout(songWordCelebrationTimerRef.current);
          songWordCelebrationTimerRef.current = setTimeout(() => setSongWordCelebration(false), 2800);
        },
      });
    } catch {
      // Consent errors are surfaced by the mutation state without sending audio.
    }
  };

  const saveSongWordMatchNote = () => {
    if (!lyricMatch.data || songNoteSaved) return;
    const state = readLocalPracticeState();
    const child = getActiveChild(state);
    if (!child) { setSongNoteMessage("Set up a parent profile first to save a local song-word note."); return; }
    const note = { id: crypto.randomUUID(), songId: activeVideo.id, songTitle: activeVideo.title, songEmoji: activeVideo.emoji, expectedWord: activeCueWord, transcribedWord: lyricMatch.data.transcription, wordMatchStatus: lyricMatch.data.wordMatchStatus as "expected_word_transcribed" | "different_or_unclear_word_transcribed" | "no_clear_word_transcribed", savedAt: new Date().toISOString() };
    const existing = child.songWordMatchNotes ?? [];
    const next = { ...state, children: state.children.map((profile) => profile.id === child.id ? { ...profile, songWordMatchNotes: [...existing, note].slice(-20) } : profile) };
    saveLocalPracticeState(next);
    setSongNoteSaved(true);
    setSongNoteMessage("Saved this limited song-word note locally for parent review. Audio was not saved.");
  };

  // YouTube embed URL with autoplay + JS API enabled
  const embedUrl = `https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-20">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-purple-100 sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          {pageState === "playlist" ? (
            <Link href="/" className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</Link>
          ) : (
            <button onClick={handleBackToPlaylist} className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</button>
          )}
          <div className="flex-1">
            <h1 className="text-lg font-black text-gray-800">🎬 Sing-Along Videos</h1>
            <p className="text-xs text-gray-500">
              {pageState === "playlist" ? "Watch and sing along!" : activeVideo.title}
            </p>
          </div>
          {pageState === "watching" && (
            <span className="text-sm font-bold text-purple-600 bg-purple-100 rounded-full px-3 py-1">
              {activeIdx + 1}/{PLAYLIST.length}
            </span>
          )}
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">

        {/* Guest banner */}
        {!isAuthenticated && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
            <span className="text-xl">🌟</span>
            <p className="flex-1 text-xs font-black text-amber-800">Sign in to save your progress and earn stars!</p>
            <a href={getLoginUrl()} className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-3 py-1.5 rounded-xl transition-colors">
              Sign In
            </a>
          </div>
        )}

        <AnimatePresence mode="wait">

          {/* ── PLAYLIST ── */}
          {pageState === "playlist" && (
            <motion.div key="playlist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Category filter tabs */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {CATEGORIES.map((cat) => {
                  const count = cat === "All" ? PLAYLIST.length : PLAYLIST.filter((v) => v.category === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-2xl text-sm font-black transition-all ${
                        activeCategory === cat
                          ? "bg-purple-600 text-white shadow-md scale-105"
                          : "bg-white text-gray-600 border border-gray-200 hover:border-purple-300"
                      }`}
                    >
                      <span>{CATEGORY_EMOJIS[cat]}</span>
                      <span className="hidden sm:inline">{cat}</span>
                      <span className="sm:hidden">{cat === "All" ? "All" : cat.split(" ").slice(0, 2).join(" ")}</span>
                      <span className={`text-xs rounded-full px-1.5 py-0.5 ${
                        activeCategory === cat ? "bg-white/25 text-white" : "bg-gray-100 text-gray-500"
                      }`}>{count}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-center text-gray-500 text-sm font-semibold">
                Pick a song to watch and sing along! 🎤
              </p>
              {filteredPlaylist.map((video, i) => {
                const realIdx = PLAYLIST.indexOf(video);
                return (
                  <motion.button
                    key={video.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    onClick={() => handlePickVideo(realIdx)}
                    className={`w-full relative overflow-hidden bg-gradient-to-r ${video.color} rounded-3xl p-5 text-left shadow-md active:scale-[0.98] transition-transform`}
                  >
                    {/* Decorative blob */}
                    <div className="absolute -top-6 -right-6 w-28 h-28 bg-white/10 rounded-full" />
                    <div className="relative z-10 flex items-center gap-4">
                      <span className="text-5xl">{video.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-black text-lg leading-tight">{video.title}</p>
                        <p className="text-white/75 text-xs mt-0.5 leading-snug">{video.tip}</p>
                      </div>
                      <div className="shrink-0 w-12 h-12 bg-white/25 rounded-full flex items-center justify-center">
                        <span className="text-white text-xl ml-0.5">▶</span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          )}

          {/* ── WATCHING ── */}
          {pageState === "watching" && (
            <motion.div
              key={`watching-${activeVideo.id}`}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* ── "Now Singing" animated label ── */}
              <motion.div
                className="flex items-center justify-center gap-3 bg-purple-100 rounded-2xl py-2 px-4"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <SingingWaveform />
                <span className="text-purple-700 font-black text-sm">🎤 Now Singing</span>
                <SingingWaveform />
              </motion.div>

              {/* Video player with pulsing ring */}
              <div className="relative">
                {/* Pulsing ring */}
                <motion.div
                  className="absolute -inset-1.5 rounded-[28px] bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 opacity-70"
                  animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.01, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                />
              <div className="relative bg-black rounded-3xl overflow-hidden shadow-xl aspect-video">
                <iframe
                  ref={iframeRef}
                  src={embedUrl}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
                {/* Floating musical notes overlay */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {[0, 1, 2, 3].map((offset) => (
                    <FloatingNote
                      key={`${noteKey}-${offset}`}
                      emoji={NOTE_EMOJIS[(noteKey + offset) % NOTE_EMOJIS.length]!}
                      x={15 + offset * 20}
                      delay={offset * 0.5}
                    />
                  ))}
                  {/* Persistent microphone badge */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5, type: "spring", stiffness: 300 }}
                    className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-1.5"
                  >
                    <span className="text-lg">🎤</span>
                    <span className="text-white text-xs font-black">Sing along!</span>
                  </motion.div>
                </div>
              </div>
              </div>{/* end pulsing-ring wrapper */}

              {/* ── Simulated progress bar ── */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-500 px-1">
                  <span className="font-semibold text-purple-600">
                    {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
                  </span>
                  <span className="text-gray-400">
                    {Math.floor(SIMULATED_DURATION_S / 60)}:{String(SIMULATED_DURATION_S % 60).padStart(2, "0")}
                  </span>
                </div>
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400"
                    animate={{ width: `${(elapsed / SIMULATED_DURATION_S) * 100}%` }}
                    transition={{ duration: 0.8, ease: "linear" }}
                  />
                </div>
                {/* Song completion dots — all songs */}
                <div className="flex items-center justify-center gap-1.5 pt-1 flex-wrap">
                  {PLAYLIST.map((v, i) => (
                    <motion.div
                      key={v.id}
                      title={v.title}
                      className={`rounded-full transition-all ${
                        i === activeIdx
                          ? "w-4 h-4 bg-purple-600 ring-2 ring-purple-300"
                          : watchedIds.has(i)
                          ? "w-3 h-3 bg-green-400"
                          : "w-2.5 h-2.5 bg-gray-300"
                      }`}
                      animate={i === activeIdx ? { scale: [1, 1.3, 1] } : {}}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  ))}
                </div>
              </div>

              {/* Tip card */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className={`bg-gradient-to-r ${activeVideo.color} rounded-2xl p-4 flex items-center gap-3 shadow-sm`}
              >
                <span className="text-3xl">{activeVideo.emoji}</span>
                <p className="text-white font-black text-sm leading-snug flex-1">{activeVideo.tip}</p>
              </motion.div>

              <section className="rounded-3xl border border-blue-200 bg-blue-50 p-4" aria-labelledby="sing-along-cue-title">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-wide text-blue-700">Optional parent control</p>
                    <h2 id="sing-along-cue-title" className="text-lg font-black text-blue-950">Record one song word</h2>
                    <p className="mt-1 text-sm leading-6 text-blue-900">After singing, a parent can record a short try of “{activeCueWord}”. AI can report whether it transcribed that song word. It does not grade singing, pitch, rhythm, pronunciation, effort, or ability.</p>
                  </div>
                  <button type="button" onClick={() => setLyricGuideOpen(true)} className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-black text-blue-800">How to use this</button>
                </div>

                {!singAlongRecording ? <VoiceRecorder onResult={(result) => { lyricMatch.reset(); setSongNoteMessage(null); setSongNoteSaved(false); setSingAlongRecording(result); }} onCancel={() => setSingAlongRecording(null)} maxDurationMs={8_000} /> : <div className="mt-4 space-y-3 rounded-2xl bg-white p-3">
                  <p className="font-black text-blue-950">Local song-word recording ready</p>
                  <audio ref={localSongAudioRef} controls src={`data:${singAlongRecording.mimeType};base64,${singAlongRecording.audioBase64}`} className="w-full" aria-label="Play local sing-along recording" />
                  <button type="button" onClick={() => { void localSongAudioRef.current?.play(); }} className="w-full rounded-xl border border-blue-300 px-4 py-3 text-sm font-black text-blue-800">▶ Play recording before AI submission</button>
                  <label className="flex items-start gap-3 text-sm leading-5 text-blue-950"><input type="checkbox" checked={parentApprovedLyricCue} onChange={(event) => setParentApprovedLyricCue(event.target.checked)} className="mt-1 h-5 w-5 accent-blue-700"/><span>I am a parent or guardian. I choose to send this one recording for a one-time AI song-word transcription cue. I understand it is not a singing or pronunciation grade and the recording/transcript are not retained after the response.</span></label>
                  <div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={requestLyricMatch} disabled={!parentApprovedLyricCue || lyricMatch.isPending} className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-black text-white disabled:opacity-50">{lyricMatch.isPending ? "Checking song word…" : "Run one-time AI word-match"}</button><button type="button" onClick={() => { lyricMatch.reset(); setSongNoteMessage(null); setSongNoteSaved(false); setSingAlongRecording(null); setParentApprovedLyricCue(false); }} className="rounded-xl border border-blue-300 px-4 py-3 text-sm font-black text-blue-800">Record again</button></div>
                </div>}
                {lyricMatch.isPending && <div role="status" aria-live="polite" className="mt-3 flex items-center gap-3 rounded-2xl bg-white p-3 text-sm font-bold text-blue-950"><motion.span aria-hidden="true" animate={prefersReducedMotion ? {} : { scale: [1, 1.16, 1], opacity: [0.72, 1, 0.72] }} transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }} className="grid h-10 w-10 place-items-center rounded-full bg-blue-600 text-xl text-white">🎤</motion.span><span>AI is checking one song word. This is not a singing grade.</span></div>}
                {lyricMatch.data && <div role="status" className="mt-3 rounded-2xl bg-white p-3 text-sm text-blue-950"><p className="font-black">{lyricMatch.data.label}</p><p className="mt-1">Expected song word: “{activeCueWord}”</p><p className="mt-1">AI transcribed: “{lyricMatch.data.transcription || "No clear word detected"}”</p><p className="mt-2 text-xs leading-5 text-blue-800">{lyricMatch.data.reviewMessage}</p><p className="mt-2 text-xs leading-5 text-blue-800">{lyricMatch.data.limitation}</p><button type="button" onClick={saveSongWordMatchNote} disabled={songNoteSaved} className="mt-3 w-full rounded-xl border border-blue-300 px-4 py-3 text-sm font-black text-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{songNoteSaved ? "Limited note saved for parent review" : "Save limited note for parent review"}</button>{songNoteMessage && <p role="status" className="mt-2 rounded-xl bg-sky-50 p-3 text-xs font-bold text-sky-900">{songNoteMessage}</p>}<Link href="/parent-practice" className="mt-3 inline-block text-xs font-black text-blue-800 underline">Prepare a clinician review note if a trained listener is needed →</Link></div>}
                <AnimatePresence>{songWordCelebration && <motion.div data-testid="song-word-match-celebration" role="status" aria-live="polite" initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.25 }} className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-emerald-950"><p aria-hidden="true" className="text-4xl">🎉 🐻 🎵</p><p className="mt-1 font-black">The AI transcribed the expected song word!</p><p className="mt-1 text-xs leading-5">Celebrate taking part. This does not rate singing quality or confirm sound accuracy.</p></motion.div>}</AnimatePresence>
                {lyricMatch.error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{lyricMatch.error.message}</p>}
                <p className="mt-3 text-xs leading-5 text-blue-800">This recording stays in this page until you leave or record again. It is not added to song progress or saved in practice history.</p>
                <Dialog open={lyricGuideOpen} onOpenChange={setLyricGuideOpen}><DialogContent className="max-w-md rounded-3xl"><DialogTitle>How to use the AI song-word cue</DialogTitle><DialogDescription className="mt-3 space-y-3 text-sm leading-6 text-slate-700"><p>This optional tool checks whether AI transcribed one expected song word. It does not assess singing quality, pitch, rhythm, effort, a child’s communication ability, or whether a sound is clinically accurate.</p><p>Celebrate participation regardless of the cue. If you are unsure about a target sound, pause repeated drill practice and ask a qualified speech-language professional to listen and model it.</p><p>The recording and transcript are used only for the one-time response and are not retained by SpeechBuddy.</p></DialogDescription><DialogClose asChild><button type="button" className="mt-5 w-full rounded-2xl bg-blue-700 px-4 py-3 font-black text-white">I understand</button></DialogClose></DialogContent></Dialog>
              </section>

              {/* Manual "I'm done!" button */}
              <button
                onClick={handleVideoEnd}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-black py-4 rounded-2xl text-lg active:scale-95 transition-all shadow-md"
              >
                🎉 I sang along! I'm done!
              </button>
            </motion.div>
          )}

          {/* ── CELEBRATE ── */}
          {pageState === "celebrate" && (
            <motion.div
              key="celebrate"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="text-center py-10 space-y-5"
            >
              <motion.div
                animate={{ rotate: [0, -10, 10, -10, 10, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-8xl"
              >
                🏆
              </motion.div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-gray-800">Amazing job! 🎉</h2>
                <p className="text-gray-500 font-semibold">You sang along to</p>
                <p className="text-2xl font-black text-purple-600">{activeVideo.emoji} {activeVideo.title}</p>
              </div>

              {/* Star burst */}
              <div className="flex justify-center gap-2">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0, rotate: -30 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ delay: 0.3 + i * 0.15, type: "spring", stiffness: 400 }}
                    className="text-4xl"
                  >
                    ⭐
                  </motion.span>
                ))}
              </div>

              <p className="text-sm text-gray-400">Next video starts in a moment…</p>

              <div className="flex gap-3 justify-center pt-2">
                <button
                  onClick={() => {
                    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
                    handlePickVideo(activeIdx);
                  }}
                  className="bg-white border-2 border-purple-300 text-purple-700 font-black px-5 py-3 rounded-2xl active:scale-95 transition-transform"
                >
                  🔁 Watch Again
                </button>
                <button
                  onClick={() => {
                    if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
                    const next = (activeIdx + 1) % PLAYLIST.length;
                    handlePickVideo(next);
                  }}
                  className="bg-purple-600 text-white font-black px-5 py-3 rounded-2xl active:scale-95 transition-transform shadow-md"
                >
                  Next Song →
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
