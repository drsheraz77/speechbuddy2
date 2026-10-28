import { Link } from "wouter";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { VoiceRecorder, type RecordingResult } from "@/components/VoiceRecorder";
import { PronunciationButton } from "@/components/PronunciationButton";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { playGentleCelebrationSound, readCelebrationSoundMuted, saveCelebrationSoundMuted } from "@/lib/celebrationSound";
import { trpc } from "@/lib/trpc";
import {
  advancedWordsForTarget,
  applyLevel,
  createChildProfile,
  getActiveChild,
  localPracticeStreak,
  newlyUnlockedAdvancedPack,
  prioritizeFocusWords,
  readLocalPracticeState,
  saveLocalPracticeState,
  saveLocalRecording,
  wordsForTarget,
  type LocalPracticeAttempt,
  type ParentOutcome,
} from "@/lib/localPractice";

type SessionState = "ready" | "record" | "review" | "complete";
type AiWordMatchSessionResult = {
  id: string;
  word: string;
  transcription: string;
  wordMatchStatus: string;
  reviewMessage: string;
  emoji: string;
  phoneme: string;
  position: "initial" | "medial" | "final";
  level: "words" | "phrases" | "sentences";
};

const UNLOCK_CONFETTI = [
  { id: "rose", left: 12, drift: -18, delay: 0.02, color: "bg-pink-400" },
  { id: "gold", left: 26, drift: 12, delay: 0.1, color: "bg-amber-400" },
  { id: "violet", left: 42, drift: -9, delay: 0.06, color: "bg-violet-400" },
  { id: "sky", left: 58, drift: 14, delay: 0.16, color: "bg-sky-400" },
  { id: "mint", left: 74, drift: -13, delay: 0.08, color: "bg-emerald-400" },
  { id: "peach", left: 88, drift: 9, delay: 0.2, color: "bg-orange-400" },
] as const;

function blobFromBase64(base64: string, mimeType: string) {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: mimeType });
}

function unlockAchievementText(unlock: { title: string; unlockAtDays: number }) {
  return `A new optional vocabulary pack is ready in SpeechBuddy: ${unlock.title}! Celebrating ${unlock.unlockAtDays} local practice days.`;
}

export default function TargetPractice() {
  const [localState, setLocalState] = useState(readLocalPracticeState);
  const child = getActiveChild(localState);
  const [sessionState, setSessionState] = useState<SessionState>("ready");
  const [sessionId] = useState(() => crypto.randomUUID());
  const [cardIndex, setCardIndex] = useState(0);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingId, setRecordingId] = useState<string | undefined>();
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingPayload, setRecordingPayload] = useState<RecordingResult | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [unlockCelebration, setUnlockCelebration] = useState<{ id: string; title: string; unlockAtDays: number } | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [celebrationSoundMuted, setCelebrationSoundMuted] = useState(readCelebrationSoundMuted);
  const [aiWordMatchSession, setAiWordMatchSession] = useState<AiWordMatchSessionResult[]>([]);
  const [aiGuideOpen, setAiGuideOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const celebrationSoundStopRef = useRef<() => void>(() => {});
  const playedCelebrationPackRef = useRef<string | null>(null);
  const comparisonConsent = trpc.voice.requestComparisonConsent.useMutation();
  const remoteComparison = trpc.voice.comparePronunciation.useMutation();
  const reduceMotion = useReducedMotion();
  const calmPractice = child?.calmPractice === true;
  const reducedCelebrations = child?.reducedCelebrations === true;
  const shouldReduceMotion = reduceMotion || calmPractice;

  const cards = useMemo(() => child ? child.targets.flatMap((target) => {
    const result = wordsForTarget(target);
    const localStreak = localPracticeStreak(localState.attempts.filter((attempt) => attempt.childId === child.id));
    const coreCards = result.entries.map((entry) => ({ ...entry, phoneme: target.phoneme, target, phrase: applyLevel(entry.word, target.level), notice: result.notice, packTitle: null }));
    const optionalCards = advancedWordsForTarget(target, localStreak).map((entry) => ({ ...entry, target, phrase: applyLevel(entry.word, target.level), notice: undefined, packTitle: entry.packTitle }));
    return prioritizeFocusWords([...coreCards, ...optionalCards], child.focusWords ?? []);
  }) : [], [child, localState.attempts]);
  const card = cards[cardIndex % Math.max(cards.length, 1)];
  const sessionAttempts = localState.attempts.filter((attempt) => attempt.childId === child?.id && attempt.sessionId === sessionId);
  const progress = Math.min(1, sessionAttempts.length / Math.max(6, Math.ceil((child?.sessionMinutes ?? 10) / 2)));

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); celebrationSoundStopRef.current(); if (recordingUrl) URL.revokeObjectURL(recordingUrl); }, [recordingUrl]);

  const startSession = () => {
    setAiWordMatchSession([]); remoteComparison.reset(); setSessionStartedAt(Date.now()); setSessionState("record");
    timer.current = setInterval(() => setSessionStartedAt((startedAt) => {
      if (startedAt && child && Date.now() - startedAt >= child.sessionMinutes * 60_000) {
        if (timer.current) clearInterval(timer.current); setSessionState("complete"); return startedAt;
      }
      return startedAt;
    }), 1000);
  };

  const finishSessionNow = () => {
    if (timer.current) clearInterval(timer.current);
    setSessionState("complete");
  };

  const onRecording = async (result: RecordingResult) => {
    const blob = blobFromBase64(result.audioBase64, result.mimeType);
    const id = await saveLocalRecording(blob);
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    remoteComparison.reset(); setRecordingUrl(URL.createObjectURL(blob)); setRecordingId(id); setRecordingPayload(result); setRecordingSeconds(Math.max(1, Math.round(result.durationMs / 1000))); setSessionState("review");
  };

  const saveOutcome = (outcome: ParentOutcome) => {
    if (!child || !card) return;
    const attempt: LocalPracticeAttempt = {
      id: crypto.randomUUID(), childId: child.id, sessionId, createdAt: new Date().toISOString(), phoneme: card.target.phoneme,
      position: card.position, word: card.word, emoji: card.emoji, level: card.target.level, outcome, recordingId,
      durationSeconds: recordingSeconds,
    };
    const childAttempts = localState.attempts.filter((item) => item.childId === child.id);
    const previousStreak = localPracticeStreak(childAttempts);
    const nextStreak = localPracticeStreak([...childAttempts, attempt]);
    const newPack = newlyUnlockedAdvancedPack(previousStreak, nextStreak, child.celebratedAdvancedPackIds);
    const next = {
      ...localState,
      attempts: [...localState.attempts, attempt],
      children: localState.children.map((profile) => profile.id === child.id && newPack
        ? { ...profile, celebratedAdvancedPackIds: [...(profile.celebratedAdvancedPackIds ?? []), newPack.id] }
        : profile),
    };
    setLocalState(next); saveLocalPracticeState(next); setRecordingId(undefined); setRecordingPayload(null); setRecordingSeconds(0);
    if (newPack && !reducedCelebrations) {
      setUnlockCelebration(newPack);
      setShareStatus(null);
      if (!celebrationSoundMuted && playedCelebrationPackRef.current !== newPack.id) {
        playedCelebrationPackRef.current = newPack.id;
        celebrationSoundStopRef.current();
        celebrationSoundStopRef.current = playGentleCelebrationSound();
      }
    }
    if (recordingUrl) URL.revokeObjectURL(recordingUrl); setRecordingUrl(null);
    if (sessionStartedAt && child && Date.now() - sessionStartedAt >= child.sessionMinutes * 60_000) setSessionState("complete");
    else { setCardIndex((index) => (index + 1) % cards.length); setSessionState("record"); }
  };

  if (!child || cards.length === 0) return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6"><div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-6 text-center shadow-sm"><span className="text-5xl">🦉</span><h1 className="mt-3 text-2xl font-black text-gray-800">Set up practice first</h1><p className="mt-2 text-sm text-gray-500">A parent can choose target sounds, word positions, and a practice level before starting.</p><Link href="/parent-practice" className="mt-5 inline-block rounded-2xl bg-purple-600 px-5 py-3 font-black text-white">Open parent setup</Link></div></div>;

  if (sessionState === "complete") {
    const correct = sessionAttempts.filter((attempt) => attempt.outcome === "correct").length;
    return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6"><div className="mx-auto mt-12 max-w-md rounded-3xl bg-white p-7 text-center shadow-md"><span className="text-6xl">🎉</span><h1 className="mt-4 text-3xl font-black text-gray-800">Practice complete!</h1><p className="mt-2 text-gray-500">You reached today’s clear stopping point.</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-purple-50 p-4"><p className="text-2xl font-black text-purple-700">{sessionAttempts.length}</p><p className="text-xs font-bold text-purple-600">attempts marked</p></div><div className="rounded-2xl bg-green-50 p-4"><p className="text-2xl font-black text-green-700">{correct}</p><p className="text-xs font-bold text-green-600">parent-marked correct</p></div></div><p className="mt-5 text-sm font-semibold text-gray-600">Great job showing up and practising!</p><div className="mt-6 grid gap-3"><Link href="/practice-progress" className="rounded-2xl bg-blue-500 px-4 py-3 font-black text-white">View parent progress</Link><Link href="/" className="rounded-2xl border border-purple-200 px-4 py-3 font-black text-purple-700">Finish for today</Link></div></div></div>;
  }

  const requestRemoteComparison = async () => {
    if (!recordingPayload || !child.remoteSimilarityOptIn) return;
    try {
      const consent = await comparisonConsent.mutateAsync({ targetWord: card.word, parentConsent: true });
      remoteComparison.mutate({ targetWord: card.word, audioBase64: recordingPayload.audioBase64, mimeType: recordingPayload.mimeType as "audio/webm" | "audio/wav" | "audio/ogg" | "audio/mp4" | "audio/mpeg", parentConsent: true, consentToken: consent.token }, {
        onSuccess: (data) => setAiWordMatchSession((current) => [...current, {
          id: crypto.randomUUID(), word: card.word, transcription: data.transcription, wordMatchStatus: data.wordMatchStatus, reviewMessage: data.reviewMessage, emoji: card.emoji, phoneme: card.target.phoneme, position: card.position, level: card.target.level,
        }]),
      });
    } catch {
      // The mutation error is shown by the existing comparison error state.
    }
  };

  const toggleFocusWord = (result: AiWordMatchSessionResult) => {
    if (!child) return;
    const existing = child.focusWords ?? [];
    const match = existing.find((focus) => focus.word === result.word && focus.phoneme === result.phoneme && focus.position === result.position);
    const focusWords = match ? existing.filter((focus) => focus.id !== match.id) : [...existing, { id: crypto.randomUUID(), word: result.word, emoji: result.emoji, phoneme: result.phoneme, position: result.position, level: result.level, flaggedAt: new Date().toISOString() }];
    const next = { ...localState, children: localState.children.map((profile) => profile.id === child.id ? { ...profile, focusWords } : profile) };
    setLocalState(next); saveLocalPracticeState(next);
  };

  const shareUnlock = async () => {
    if (!unlockCelebration) return;
    const url = window.location.origin;
    const text = `${unlockAchievementText(unlockCelebration)} ${url}`;
    try {
      if (navigator.share) { await navigator.share({ title: "SpeechBuddy vocabulary unlock", text, url }); setShareStatus("Share sheet opened."); return; }
      await navigator.clipboard.writeText(text);
      setShareStatus("Achievement text copied. You can paste it into a social post.");
    } catch {
      setShareStatus("Sharing was cancelled. Nothing was posted.");
    }
  };

  const shareUnlockToPlatform = (platform: "x" | "facebook") => {
    if (!unlockCelebration) return;
    const url = window.location.origin;
    const text = unlockAchievementText(unlockCelebration);
    const shareUrl = platform === "x"
      ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
      : `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
    setShareStatus(platform === "x" ? "X/Twitter share window opened." : "Facebook share window opened.");
  };

  const closeUnlockCelebration = () => {
    celebrationSoundStopRef.current();
    setUnlockCelebration(null);
  };

  const toggleCelebrationSound = () => {
    const nextMuted = !celebrationSoundMuted;
    setCelebrationSoundMuted(nextMuted);
    saveCelebrationSoundMuted(nextMuted);
    if (nextMuted) celebrationSoundStopRef.current();
  };

  return <div className={`min-h-screen pb-12 ${calmPractice ? "bg-slate-50" : "bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50"}`}>
    <Dialog open={Boolean(unlockCelebration)} onOpenChange={(open) => { if (!open) closeUnlockCelebration(); }}>
      <DialogContent showCloseButton className="relative max-w-md overflow-hidden rounded-3xl border-0 bg-white p-7 text-center shadow-2xl sm:max-w-md">
        {unlockCelebration && <>
          {!shouldReduceMotion && <div aria-hidden="true" data-testid="advanced-unlock-confetti" className="pointer-events-none absolute inset-x-0 top-0 h-36 overflow-hidden">{UNLOCK_CONFETTI.map((piece) => <motion.span key={piece.id} className={`absolute h-2 w-1 rounded-full ${piece.color}`} style={{ left: `${piece.left}%` }} initial={{ opacity: 0, y: -12, x: 0, rotate: 0 }} animate={{ opacity: [0, 0.8, 0], y: [0, 105], x: [0, piece.drift], rotate: [0, 160] }} transition={{ duration: 1.05, delay: piece.delay, ease: "easeOut" }} />)}</div>}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex justify-around py-4 text-2xl">✨ 🎉 ⭐ 🏅 ✨</div>
          <div className="pt-8"><p className="text-5xl" aria-hidden="true">🏅</p><p className="mt-4 text-xs font-black uppercase tracking-widest text-orange-600">Optional vocabulary ready</p><DialogTitle className="mt-2 text-3xl font-black text-gray-800">{unlockCelebration.title}</DialogTitle><DialogDescription className="mt-3 text-sm leading-6 text-gray-600">A new optional practice pack is ready after {unlockCelebration.unlockAtDays} local practice days. Core target words were available all along.</DialogDescription><button type="button" onClick={toggleCelebrationSound} aria-pressed={!celebrationSoundMuted} aria-label={`Celebration sound is ${celebrationSoundMuted ? "off" : "on"}. Activate to turn it ${celebrationSoundMuted ? "on" : "off"}.`} className="mt-5 w-full rounded-2xl border-2 border-purple-200 bg-purple-50 px-4 py-3 text-sm font-black text-purple-900 transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600">{celebrationSoundMuted ? "🔇 Celebration sound: Off" : "🔔 Celebration sound: On"}</button><p className="mt-2 text-xs leading-5 text-gray-500">A gentle sound is created on your device and is never uploaded. This setting is saved for future unlocks.</p><div className="mt-5 grid grid-cols-[1fr_auto_auto] gap-2"><button type="button" onClick={shareUnlock} aria-label="Share this parent achievement" className="rounded-2xl bg-gradient-to-r from-orange-500 to-pink-500 px-4 py-3 text-sm font-black text-white">Share Achievement</button><button type="button" onClick={() => shareUnlockToPlatform("x")} aria-label="Share this parent achievement on X or Twitter" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-2xl bg-slate-950 px-3 py-3 font-black text-white transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"><span aria-hidden="true" className="text-lg">𝕏</span><span className="sr-only">X/Twitter</span></button><button type="button" onClick={() => shareUnlockToPlatform("facebook")} aria-label="Share this parent achievement on Facebook" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-2xl bg-blue-600 px-3 py-3 font-black text-white transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"><span aria-hidden="true" className="text-xl">f</span><span className="sr-only">Facebook</span></button></div><p className="mt-2 text-xs leading-5 text-gray-500">Shares only the pack and practice milestone—never a child’s name, recording, or score. Take your time to celebrate or share.</p>{shareStatus && <p role="status" className="mt-3 rounded-xl bg-purple-50 p-3 text-xs font-bold text-purple-800">{shareStatus}</p>}<DialogClose asChild><button type="button" className="mt-4 text-sm font-black text-purple-700 underline">Keep practising</button></DialogClose></div>
        </>}
      </DialogContent>
    </Dialog>
    <header className={`sticky top-0 z-10 border-b px-4 py-3 ${calmPractice ? "border-slate-200 bg-white" : "border-purple-100 bg-white/85 backdrop-blur"}`}><div className="mx-auto flex max-w-lg items-center gap-3"><Link href="/" className="text-xl text-purple-600">←</Link><div className="flex-1"><h1 className="font-black text-gray-800">{calmPractice ? "Target Sound Practice" : "🎤 Target Sound Practice"}</h1><p className="text-xs font-semibold text-purple-600">{child.firstName} • /{card.target.phoneme}/ • {card.position}</p></div><Link href="/parent-practice" className="text-xs font-black text-purple-700 underline">Parent settings</Link></div></header>
    <main className="mx-auto max-w-lg space-y-5 px-4 pt-5">
      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-black text-purple-700">Practice path</p><p className="text-xs font-bold text-gray-500">{sessionAttempts.length} moments</p></div><div className="mt-2 h-4 overflow-hidden rounded-full bg-purple-100" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Session progress"><div className={`h-full rounded-full ${calmPractice ? "bg-teal-600" : "bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 transition-all"}`} style={{ width: `${Math.max(6, progress * 100)}%` }} /></div><div className="mt-2 flex items-center justify-between gap-3"><p className="text-xs text-gray-500">{calmPractice ? "Calm practice mode is on. Take your time and pause whenever needed." : "The path fills as you practise. There is no countdown clock."}</p>{sessionState === "record" && <button type="button" onClick={finishSessionNow} className="shrink-0 text-xs font-black text-purple-700 underline underline-offset-2">Finish session</button>}</div></section>
      {sessionState === "ready" ? <section className="rounded-3xl bg-white p-6 text-center shadow-sm"><span className="text-6xl">{card.emoji}</span><h2 className="mt-3 text-2xl font-black text-gray-800">Ready to practise?</h2><p className="mt-2 text-sm text-gray-500">A parent will listen back and choose a private note after each try.</p><button onClick={startSession} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white">Start {child.sessionMinutes}-minute practice</button></section> : <>
        <section className="rounded-3xl border border-purple-100 bg-white p-6 text-center shadow-md"><p className="text-7xl">{card.emoji}</p><p className="mt-3 text-xs font-black uppercase tracking-widest text-purple-500">{card.target.level === "words" ? "Say this word" : card.target.level === "phrases" ? "Say this short phrase" : "Say this sentence"}</p><p className="mt-2 text-3xl font-black text-gray-800">{card.phrase}</p>{card.packTitle && <p className="mx-auto mt-2 w-fit rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-800">Optional vocabulary · {card.packTitle}</p>}<div className="mt-4 grid grid-cols-2 gap-3 text-left"><div className="rounded-2xl bg-purple-50 p-3"><p className="text-xs font-black uppercase tracking-wide text-purple-700">1. Hear model</p><PronunciationButton word={card.word} className="mt-1" /></div><a href="#record-my-try" className="flex min-h-12 flex-col justify-center rounded-2xl border-2 border-pink-200 bg-pink-50 p-3 text-center font-black text-pink-800 transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600" aria-label={`Record your pronunciation of ${card.word}`}><span aria-hidden="true" className="text-xl">🎤</span><span className="mt-1 text-xs">2. Record my try</span></a></div>{card.notice && <p className="mt-3 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">{card.notice}</p>}</section>
        {sessionState === "record" && <section id="record-my-try" className="rounded-3xl border border-purple-100 bg-white px-4 py-2 shadow-sm"><p className="pt-3 text-center text-sm font-bold text-gray-600">After hearing the model, tap the microphone, say the word, then tap stop.</p><VoiceRecorder onResult={onRecording} onCancel={() => setSessionState("ready")} maxDurationMs={12_000} /></section>}
        {sessionState === "review" && child.remoteSimilarityOptIn && <section className="space-y-3 rounded-3xl border border-blue-200 bg-blue-50 p-4" aria-labelledby="ai-word-match-session-title"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-wide text-blue-700">Parent-only AI word-match</p><h2 id="ai-word-match-session-title" className="text-lg font-black text-blue-950">This practice session</h2></div><button type="button" onClick={() => setAiGuideOpen(true)} className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-black text-blue-800">How to interpret this</button></div>{remoteComparison.isPending && <div role="status" aria-live="polite" className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm font-bold text-blue-950"><motion.span aria-hidden="true" animate={shouldReduceMotion ? {} : { scale: [1, 1.16, 1], opacity: [0.72, 1, 0.72] }} transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }} className="grid h-10 w-10 place-items-center rounded-full bg-blue-600 text-xl text-white">🎤</motion.span><span>AI is processing this one-time word-match cue. The recording is not retained after the response.</span></div>}{aiWordMatchSession.length === 0 && !remoteComparison.isPending ? <p className="rounded-2xl bg-white/80 p-3 text-sm text-blue-900">No AI word-match cues yet in this session. If you use one, it will appear here for the parent only and will disappear when a new session starts.</p> : <ul className="space-y-2">{aiWordMatchSession.map((result) => <li key={result.id} className="rounded-2xl bg-white p-3 text-sm text-blue-950"><p className="font-black">Expected word: {result.word}</p><p className="mt-1">AI transcribed: “{result.transcription || "No clear word detected"}”</p><p className="mt-1 text-xs leading-5 text-blue-800">{result.reviewMessage}</p></li>)}</ul>}<p className="text-xs leading-5 text-blue-800">Session history is held only in this screen while practice is open. It is not saved to the practice record, and it does not include audio.</p><Dialog open={aiGuideOpen} onOpenChange={setAiGuideOpen}><DialogContent className="max-w-md rounded-3xl"><DialogTitle>How to interpret the AI word-match cue</DialogTitle><DialogDescription className="mt-3 space-y-3 text-sm leading-6 text-slate-700"><p>The cue shows whether AI transcribed the expected word. A match is <strong>not</strong> proof that the target sound was accurate or undistorted. A different or unclear transcription does not identify which sound changed or prove that the child produced it incorrectly.</p><p>Use local playback and your own observation first. If you are unsure what the target should sound like, stop repeated drill practice and ask a qualified speech-language professional to listen, model the target, and guide the next step.</p><p>Audio and transcripts are not kept after the one-time response. This session list is temporary and contains only the expected word, AI transcription, and limitation message.</p></DialogDescription><DialogClose asChild><button type="button" className="mt-5 w-full rounded-2xl bg-blue-700 px-4 py-3 font-black text-white">I understand</button></DialogClose></DialogContent></Dialog></section>}
        {sessionState === "review" && <section className="space-y-4 rounded-3xl border border-purple-100 bg-white p-5 shadow-sm"><h2 className="text-center text-lg font-black text-gray-800">Compare together</h2><p className="text-center text-sm text-gray-500">Play the local model and your recording. A parent then chooses a private mark; SpeechBuddy does not score the child.</p><div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-950"><p className="font-black">Accuracy check for parents</p><p className="mt-1">SpeechBuddy cannot confirm whether this sound is accurate. If you are unsure what the target should sound like, do not repeat it as a drill. Pause and ask a speech-language professional to listen and model it.</p><Link href="/parent-practice" className="mt-2 inline-block font-black text-rose-800 underline">Prepare a clinician review note in Parent settings →</Link></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-purple-50 p-4 text-center"><p className="text-xs font-black uppercase tracking-wide text-purple-700">Model pronunciation</p><PronunciationButton word={card.word} className="mt-1" /></div><div className="rounded-2xl bg-pink-50 p-4"><p className="mb-2 text-center text-xs font-black uppercase tracking-wide text-pink-700">My recording</p>{recordingUrl && <audio controls src={recordingUrl} className="w-full" aria-label="Play this local recording" />}</div></div>{child.remoteSimilarityOptIn ? <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4"><p className="text-sm font-black text-blue-950">Optional AI-assisted word-match cue</p><p className="mt-1 text-xs leading-5 text-blue-900">Send this recording one time so AI can transcribe it and compare the transcribed word with the expected word. This does not judge articulation accuracy or replace a trained listener.</p><button onClick={requestRemoteComparison} disabled={remoteComparison.isPending || !recordingPayload} className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60">{remoteComparison.isPending ? "Comparing…" : "Run one-time AI word-match cue"}</button>{remoteComparison.data && <div role="status" className="mt-3 rounded-xl bg-white p-3 text-sm text-blue-950"><p className="font-black">{remoteComparison.data.label}</p><p className="mt-1">{remoteComparison.data.reviewMessage}</p><p className="mt-2">AI transcribed: “{remoteComparison.data.transcription || "No clear word detected"}”</p><div className="mt-3 rounded-xl bg-blue-50 p-3"><p className="text-xs font-black uppercase tracking-wide text-blue-800">Parent-guided syllable cues</p><div className="mt-2 flex flex-wrap gap-2">{remoteComparison.data.syllableCues.map((cue) => <span key={`${cue.order}-${cue.syllable}`} className={`rounded-full px-3 py-1 text-xs font-black ${cue.status === "heard" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>{cue.syllable}</span>)}</div><p className="mt-2 text-xs leading-5 text-blue-800">{remoteComparison.data.syllableCues.find((cue) => cue.status === "review")?.prompt ?? "Repeat the word slowly together."}</p><button onClick={() => { remoteComparison.reset(); setSessionState("record"); }} className="mt-3 rounded-lg bg-blue-700 px-3 py-2 text-xs font-black text-white">Try this word again</button></div><p className="mt-2 text-xs leading-5 text-blue-800">{remoteComparison.data.limitation}</p><Link href="/parent-practice" className="mt-3 inline-block text-xs font-black text-blue-800 underline">Copy a clinician review note →</Link></div>}{remoteComparison.error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{remoteComparison.error.message}</p>}</div> : <p className="rounded-2xl bg-gray-50 p-3 text-center text-xs text-gray-600">AI word-match cue is off for this profile. A parent can enable it in Parent settings.</p>}<div className="grid gap-3"><button onClick={() => saveOutcome("correct")} className="min-h-14 rounded-2xl bg-green-500 px-4 py-3 text-left font-black text-white"><span className="mr-2">✓</span> Parent mark: sounds right to me</button><button onClick={() => saveOutcome("approximate")} className="min-h-14 rounded-2xl bg-amber-400 px-4 py-3 text-left font-black text-amber-950"><span className="mr-2">≈</span> Parent mark: close</button><button onClick={() => saveOutcome("not_produced")} className="min-h-14 rounded-2xl bg-purple-600 px-4 py-3 text-left font-black text-white"><span className="mr-2">↻</span> Parent mark: try again</button><button onClick={() => saveOutcome("skipped")} className="py-2 text-sm font-bold text-gray-500 underline">Skip this one</button></div><p className="rounded-2xl bg-purple-50 p-3 text-center text-sm font-bold text-purple-800">Thanks for practising, {child.firstName}! 🌟</p></section>}
      </>}
        {sessionState === "review" && child.remoteSimilarityOptIn && aiWordMatchSession.length > 0 && <section className="rounded-3xl border border-amber-200 bg-amber-50 p-4" aria-labelledby="focus-session-title"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-wide text-amber-700">Parent-controlled next step</p><h2 id="focus-session-title" className="text-lg font-black text-amber-950">Star words for future practice</h2></div><Link href="/parent-practice" className="text-xs font-black text-amber-900 underline">Manage starred words</Link></div><p className="mt-1 text-sm leading-6 text-amber-900">Star a word to show it first next time. This is a parent preference, not an AI accuracy finding.</p><div className="mt-3 space-y-2">{aiWordMatchSession.map((result) => { const starred = (child.focusWords ?? []).some((focus) => focus.word === result.word && focus.phoneme === result.phoneme && focus.position === result.position); return <div key={result.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3"><div><p className="font-black text-gray-800">{result.emoji} {result.word}</p><p className="text-xs text-gray-600">AI transcription is not saved with the star.</p></div><button type="button" onClick={() => toggleFocusWord(result)} aria-pressed={starred} className={`rounded-xl px-3 py-2 text-xs font-black ${starred ? "bg-amber-500 text-white" : "border border-amber-300 text-amber-900"}`}>{starred ? "★ Starred" : "☆ Star for next time"}</button></div>; })}</div><p className="mt-3 text-xs leading-5 text-amber-900">No audio, transcription, or AI verdict is stored when a word is starred.</p></section>}
      </main>
  </div>;
}
