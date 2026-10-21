import { Link } from "wouter";
import { useEffect, useMemo, useState } from "react";
import {
  ADVANCED_VOCABULARY_PACKS,
  TARGET_SOUNDS,
  advancedVocabularyUnlockProgress,
  buildClinicianReviewNote,
  createChildProfile,
  deleteAllLocalRecordings,
  getActiveChild,
  localPracticeStreak,
  applyAccessibilityPreferences,
  purgeExpiredLocalRecordings,
  readLocalPracticeState,
  saveLocalPracticeState,
  type LocalChildProfile,
  type ParentFocusWord,
  type ParentSongWordMatchNote,
  type PracticeLevel,
  type TargetSelection,
  type WordPosition,
} from "@/lib/localPractice";
import { readCelebrationSoundMuted, saveCelebrationSoundMuted } from "@/lib/celebrationSound";

const AGE_BANDS = [
  ["under-3", "Under 3"], ["3-4", "3–4"], ["5-6", "5–6"], ["7-8", "7–8"], ["9-plus", "9+"],
] as const;

export default function ParentPracticeSetup() {
  const [state, setState] = useState(readLocalPracticeState);
  const active = getActiveChild(state);
  const [editingId, setEditingId] = useState<string | null>(active?.id ?? null);
  const [firstName, setFirstName] = useState(active?.firstName ?? "");
  const [ageBand, setAgeBand] = useState<LocalChildProfile["ageBand"]>(active?.ageBand ?? "5-6");
  const [sessionMinutes, setSessionMinutes] = useState<5 | 10 | 15>(active?.sessionMinutes ?? 10);
  const [targets, setTargets] = useState<TargetSelection[]>(active?.targets ?? []);
  const [remoteSimilarityOptIn, setRemoteSimilarityOptIn] = useState(active?.remoteSimilarityOptIn ?? false);
  const [calmPractice, setCalmPractice] = useState(active?.calmPractice ?? false);
  const [reducedCelebrations, setReducedCelebrations] = useState(active?.reducedCelebrations ?? false);
  const [largeText, setLargeText] = useState(active?.largeText ?? false);
  const [highContrast, setHighContrast] = useState(active?.highContrast ?? false);
  const [simpleLanguage, setSimpleLanguage] = useState(active?.simpleLanguage ?? false);
  const [focusWords, setFocusWords] = useState<ParentFocusWord[]>(active?.focusWords ?? []);
  const [songWordMatchNotes, setSongWordMatchNotes] = useState<ParentSongWordMatchNote[]>(active?.songWordMatchNotes ?? []);
  const [celebrationSoundMuted, setCelebrationSoundMuted] = useState(readCelebrationSoundMuted);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { void purgeExpiredLocalRecordings(); }, []);

  const targetSet = useMemo(() => new Set(targets.map((target) => target.phoneme)), [targets]);
  const editingChild = state.children.find((child) => child.id === editingId);
  const editingChildStreak = localPracticeStreak(state.attempts.filter((attempt) => attempt.childId === editingChild?.id));
  const vocabularyUnlockProgress = advancedVocabularyUnlockProgress(editingChildStreak);
  const save = () => {
    if (!firstName.trim() || targets.length === 0) {
      setNotice("Add a first name or nickname and choose at least one target sound.");
      return;
    }
    const profile = editingId
      ? { id: editingId, firstName: firstName.trim(), ageBand, sessionMinutes, targets, remoteSimilarityOptIn, calmPractice, reducedCelebrations, largeText, highContrast, simpleLanguage, focusWords, songWordMatchNotes, createdAt: state.children.find((child) => child.id === editingId)?.createdAt ?? new Date().toISOString() }
      : createChildProfile({ firstName: firstName.trim(), ageBand, sessionMinutes, targets, remoteSimilarityOptIn, calmPractice, reducedCelebrations, largeText, highContrast, simpleLanguage, focusWords, songWordMatchNotes });
    const next = {
      ...state,
      activeChildId: profile.id,
      children: editingId ? state.children.map((child) => child.id === editingId ? profile : child) : [...state.children, profile],
    };
    setState(next); saveLocalPracticeState(next); applyAccessibilityPreferences(next); setEditingId(profile.id); setNotice("Saved on this device. You can edit targets any time.");
  };

  const toggleSound = (phoneme: string) => setTargets((current) => current.some((target) => target.phoneme === phoneme)
    ? current.filter((target) => target.phoneme !== phoneme)
    : [...current, { phoneme, position: "initial", level: "words" }]);

  const updateTarget = (phoneme: string, key: "position" | "level", value: WordPosition | PracticeLevel) =>
    setTargets((current) => current.map((target) => target.phoneme === phoneme ? { ...target, [key]: value } : target));

  const selectChild = (child: LocalChildProfile) => {
    setEditingId(child.id); setFirstName(child.firstName); setAgeBand(child.ageBand); setSessionMinutes(child.sessionMinutes); setTargets(child.targets); setRemoteSimilarityOptIn(child.remoteSimilarityOptIn ?? false); setCalmPractice(child.calmPractice ?? false); setReducedCelebrations(child.reducedCelebrations ?? false); setLargeText(child.largeText ?? false); setHighContrast(child.highContrast ?? false); setSimpleLanguage(child.simpleLanguage ?? false); setFocusWords(child.focusWords ?? []); setSongWordMatchNotes(child.songWordMatchNotes ?? []);
    const next = { ...state, activeChildId: child.id }; setState(next); saveLocalPracticeState(next); setNotice(null);
  };

  const createAnother = () => { setEditingId(null); setFirstName(""); setAgeBand("5-6"); setSessionMinutes(10); setTargets([]); setRemoteSimilarityOptIn(false); setCalmPractice(false); setReducedCelebrations(false); setLargeText(false); setHighContrast(false); setSimpleLanguage(false); setFocusWords([]); setSongWordMatchNotes([]); setNotice(null); };

  const removeFocusWord = (focusId: string) => setFocusWords((current) => current.filter((focus) => focus.id !== focusId));
  const removeSongWordMatchNote = (noteId: string) => setSongWordMatchNotes((current) => current.filter((note) => note.id !== noteId));

  const copyClinicianReviewNote = async () => {
    const profile = editingChild ?? active;
    if (!profile) { setNotice("Save a child profile first so you can prepare a clinician review note."); return; }
    const note = buildClinicianReviewNote(profile.targets, state.attempts.filter((attempt) => attempt.childId === profile.id));
    try {
      await navigator.clipboard.writeText(note);
      setNotice("Clinician review note copied. No recording was shared. Bring this device to the clinician to play any local recording only if you choose.");
    } catch {
      setNotice("Your browser could not copy the note. You can still bring this device to a speech-language professional to review local recordings together.");
    }
  };

  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-12">
    <header className="bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-5 text-white">
      <div className="mx-auto max-w-xl flex items-center gap-3"><Link href="/" className="text-2xl" aria-label="Back to home">←</Link><div><h1 className="text-2xl font-black">Parent Practice Setup</h1><p className="text-sm text-purple-100">Choose practice targets. Everything stays on this device.</p></div></div>
    </header>
    <main className="mx-auto max-w-xl space-y-5 px-4 py-5">
      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-800">Child profile</h2>
        <p className="mt-1 text-sm text-gray-500">Use a first name or nickname only. No date of birth is collected.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-bold text-gray-700">First name or nickname<input value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={32} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-3 outline-none focus:border-purple-500" placeholder="For example, Sam" /></label>
          <label className="text-sm font-bold text-gray-700">Age band<select value={ageBand} onChange={(event) => setAgeBand(event.target.value as LocalChildProfile["ageBand"])} className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 outline-none focus:border-purple-500">{AGE_BANDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        {state.children.length > 0 && <div className="mt-4"><p className="text-xs font-black uppercase tracking-wide text-gray-400">Profiles on this device</p><div className="mt-2 flex flex-wrap gap-2">{state.children.map((child) => <button key={child.id} onClick={() => selectChild(child)} className={`rounded-full px-3 py-2 text-sm font-bold ${child.id === editingId ? "bg-purple-600 text-white" : "bg-purple-50 text-purple-700"}`}>{child.firstName}</button>)}<button onClick={createAnother} className="rounded-full border border-purple-200 px-3 py-2 text-sm font-bold text-purple-700">+ Add child</button></div></div>}
      </section>

      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-800">Target sounds</h2><p className="mt-1 text-sm text-gray-500">Pick one or more sounds to practise. A parent can change this any time.</p>
        <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-7">{TARGET_SOUNDS.map((phoneme) => <button key={phoneme} onClick={() => toggleSound(phoneme)} aria-pressed={targetSet.has(phoneme)} className={`min-h-12 rounded-xl border text-base font-black transition-transform active:scale-95 ${targetSet.has(phoneme) ? "border-purple-600 bg-purple-600 text-white" : "border-gray-200 bg-gray-50 text-gray-700"}`}>/{phoneme}/</button>)}</div>
        {targets.length > 0 && <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">{targets.map((target) => <div key={target.phoneme} className="rounded-2xl bg-purple-50 p-3"><div className="flex items-center justify-between"><p className="font-black text-purple-800">/{target.phoneme}/</p><button onClick={() => toggleSound(target.phoneme)} className="text-xs font-bold text-purple-700 underline">Remove</button></div><div className="mt-2 grid grid-cols-2 gap-2"><label className="text-xs font-bold text-gray-600">Word position<select value={target.position} onChange={(event) => updateTarget(target.phoneme, "position", event.target.value as WordPosition)} className="mt-1 w-full rounded-lg border border-purple-100 bg-white px-2 py-2 text-sm"><option value="initial">Initial</option><option value="medial">Medial</option><option value="final">Final</option><option value="all">All positions</option></select></label><label className="text-xs font-bold text-gray-600">Practice level<select value={target.level} onChange={(event) => updateTarget(target.phoneme, "level", event.target.value as PracticeLevel)} className="mt-1 w-full rounded-lg border border-purple-100 bg-white px-2 py-2 text-sm"><option value="words">Single words</option><option value="phrases">Short phrases</option><option value="sentences">Sentences</option></select></label></div></div>)}</div>}
      </section>

      {focusWords.length > 0 && <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-sm" aria-labelledby="focus-words-title"><h2 id="focus-words-title" className="text-lg font-black text-amber-950">Starred focus words</h2><p className="mt-1 text-sm leading-6 text-amber-900">These parent-starred words appear first in future local practice. A star means “focus here next,” not that AI found an error.</p><div className="mt-4 space-y-2">{focusWords.map((focus) => <div key={focus.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3"><p className="font-black text-gray-800">⭐ {focus.emoji} {focus.word} <span className="text-xs font-semibold text-gray-500">/{focus.phoneme}/ · {focus.position}</span></p><button type="button" onClick={() => removeFocusWord(focus.id)} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-black text-amber-900">Remove</button></div>)}</div><p className="mt-3 text-xs leading-5 text-amber-900">Stars are saved only in this local profile. They do not retain audio, AI transcription, or an accuracy judgment.</p></section>}

      {songWordMatchNotes.length > 0 && <section className="rounded-3xl border border-sky-200 bg-sky-50 p-5 shadow-sm" aria-labelledby="song-word-notes-title"><h2 id="song-word-notes-title" className="text-lg font-black text-sky-950">Saved song-word notes</h2><p className="mt-1 text-sm leading-6 text-sky-900">These are parent-saved AI transcription notes for later review. They do not rate singing or pronunciation and do not contain audio.</p><div className="mt-4 space-y-2">{songWordMatchNotes.slice().reverse().map((note) => <div key={note.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3"><div><p className="font-black text-gray-800">{note.songEmoji} {note.songTitle}</p><p className="text-xs text-gray-600">Expected “{note.expectedWord}” · AI transcribed “{note.transcribedWord || "No clear word"}”</p></div><button type="button" onClick={() => removeSongWordMatchNote(note.id)} className="rounded-lg border border-sky-300 px-3 py-2 text-xs font-black text-sky-900">Remove</button></div>)}</div><p className="mt-3 text-xs leading-5 text-sky-900">Save parent settings after removing a note. SpeechBuddy stores up to 20 notes per local profile and never stores the song audio.</p></section>}

      <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-800">Session length</h2><p className="mt-1 text-sm text-gray-500">A clear stopping point helps practice stay manageable.</p><div className="mt-4 grid grid-cols-3 gap-3">{([5, 10, 15] as const).map((minutes) => <button key={minutes} onClick={() => setSessionMinutes(minutes)} className={`rounded-2xl py-4 font-black ${sessionMinutes === minutes ? "bg-gradient-to-br from-purple-600 to-pink-500 text-white" : "bg-purple-50 text-purple-700"}`}>{minutes} min</button>)}</div>
        <Link href="/daily-practice" className="mt-4 block rounded-2xl bg-purple-50 px-4 py-3 text-center text-sm font-black text-purple-700">Preview this guided routine →</Link>
      </section>

      <section className="rounded-3xl border border-orange-200 bg-orange-50 p-5 shadow-sm">
        <h2 className="text-lg font-black text-orange-950">Optional advanced vocabulary</h2><p className="mt-1 text-sm leading-6 text-orange-900">Core target words are always available. These extra packs are a gentle celebration of local practice days, not a requirement or a measure of speech ability.</p>
        <div className="mt-4 rounded-2xl border border-orange-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-orange-700">Next optional pack</p><p className="mt-1 font-black text-gray-800">{vocabularyUnlockProgress.nextPack ? vocabularyUnlockProgress.nextPack.title : "All listed packs are ready"}</p></div><p className="text-right text-xs font-bold text-orange-900">{vocabularyUnlockProgress.nextPack ? `${vocabularyUnlockProgress.daysRemaining} practice day${vocabularyUnlockProgress.daysRemaining === 1 ? "" : "s"} to go` : "Keep practising at your own pace"}</p></div><div className="mt-3 h-3 overflow-hidden rounded-full bg-orange-100" role="progressbar" aria-label="Advanced vocabulary unlock progress" aria-valuenow={vocabularyUnlockProgress.progressPercent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-pink-500 transition-all" style={{ width: `${Math.max(4, vocabularyUnlockProgress.progressPercent)}%` }} /></div><p className="mt-2 text-xs font-semibold text-gray-600">{editingChildStreak} local practice day{editingChildStreak === 1 ? "" : "s"} · {vocabularyUnlockProgress.progressPercent}% of the way to the next optional list</p></div>
        <div className="mt-4 space-y-3">{ADVANCED_VOCABULARY_PACKS.map((pack) => { const unlocked = editingChildStreak >= pack.unlockAtDays; return <div key={pack.id} className={`rounded-2xl border p-4 ${unlocked ? "border-orange-200 bg-white" : "border-orange-100 bg-white/60"}`}><div className="flex items-start justify-between gap-3"><div><p className="font-black text-gray-800">{unlocked ? "🏅" : "🔒"} {pack.title}</p><p className="mt-1 text-sm text-gray-600">{pack.description}</p></div><span className={`rounded-full px-3 py-1 text-xs font-black ${unlocked ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-900"}`}>{unlocked ? "Ready to explore" : `${pack.unlockAtDays} days`}</span></div></div>; })}</div>
      </section>

      <section className="rounded-3xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
        <h2 className="text-lg font-black text-blue-950">Optional AI-assisted word-match cue</h2><p className="mt-1 text-sm leading-6 text-blue-900">By default, recordings stay only on this device. If you enable this optional parent setting, you can choose to send one recording at a time so AI can transcribe it and report whether the expected word was transcribed. SpeechBuddy does not save the audio or transcript after the response. This cannot judge whether a sound is accurate, distorted, or ready for more drill practice.</p>
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-blue-200 bg-white p-4 text-sm font-semibold text-blue-950"><input type="checkbox" checked={remoteSimilarityOptIn} onChange={(event) => setRemoteSimilarityOptIn(event.target.checked)} className="mt-1 h-5 w-5 accent-blue-600" /><span>I am a parent or guardian and I choose to enable this one-time AI word-match cue. I understand it is not an articulation-accuracy judgment and I will seek a qualified speech-language professional’s input when accuracy is uncertain.</span></label>
      </section>

      <section className="rounded-3xl border border-rose-200 bg-rose-50 p-5 shadow-sm" aria-labelledby="sound-accuracy-title">
        <h2 id="sound-accuracy-title" className="text-lg font-black text-rose-950">Check sound accuracy with a trained listener</h2>
        <p className="mt-1 text-sm leading-6 text-rose-950">SpeechBuddy can model a word, save a local recording, and let a parent add a private mark. It does not verify whether a sound such as /r/ is accurate, distorted, or ready for more drill practice.</p>
        <p className="mt-3 rounded-2xl border border-rose-200 bg-white p-3 text-sm font-semibold leading-6 text-rose-950">If you are not confident that you can hear the intended sound, pause repeated drill practice and ask a qualified speech-language professional to listen, model the target, and guide the next steps.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><button type="button" onClick={copyClinicianReviewNote} className="rounded-2xl bg-rose-700 px-4 py-3 text-sm font-black text-white">Copy clinician review note</button><Link href="/when-to-seek-help" className="rounded-2xl border border-rose-300 bg-white px-4 py-3 text-center text-sm font-black text-rose-800">Professional support guidance</Link></div>
        <p className="mt-3 text-xs leading-5 text-rose-900">The copied note contains target settings and parent marks only. It does not upload or attach audio. A parent can choose to play local recordings directly from this device during an in-person or clinician-approved review.</p>
      </section>

      <section className="rounded-3xl border border-teal-200 bg-teal-50 p-5 shadow-sm" aria-labelledby="accessibility-modes-title">
        <h2 id="accessibility-modes-title" className="text-lg font-black text-teal-950">Accessibility modes</h2>
        <p className="mt-1 text-sm leading-6 text-teal-900">{simpleLanguage ? "Choose the settings that make practice easier. Saved on this device." : "Parent controls for a calmer, lower-sensory practice experience. They are saved only on this device and never limit core target-word practice."}</p>
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={calmPractice} onChange={(event) => setCalmPractice(event.target.checked)} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">Calm practice mode</span><span className="mt-1 block leading-5">Uses calmer surfaces and reduces non-essential motion during target-sound practice. Model playback, recording, and parent marks remain available.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={celebrationSoundMuted} onChange={(event) => { const muted = event.target.checked; setCelebrationSoundMuted(muted); saveCelebrationSoundMuted(muted); }} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">Mute celebration sounds</span><span className="mt-1 block leading-5">Keeps the brief local unlock sound off. This browser-only preference applies to every local profile on this device.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={reducedCelebrations} onChange={(event) => setReducedCelebrations(event.target.checked)} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">Reduce celebration displays</span><span className="mt-1 block leading-5">Skips optional vocabulary popups and confetti. Newly available packs remain visible in these parent settings.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={largeText} onChange={(event) => setLargeText(event.target.checked)} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">Large text mode</span><span className="mt-1 block leading-5">Increases readable text and control spacing across the app for easier scanning.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={highContrast} onChange={(event) => setHighContrast(event.target.checked)} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">High contrast mode</span><span className="mt-1 block leading-5">Uses stronger borders, darker text, and clearer focus indicators.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-200 bg-white p-4 text-sm text-teal-950"><input type="checkbox" checked={simpleLanguage} onChange={(event) => setSimpleLanguage(event.target.checked)} className="mt-1 h-5 w-5 accent-teal-700" /><span><span className="font-black">Simple language mode</span><span className="mt-1 block leading-5">Shows shorter parent-facing labels and hides extra explanatory detail where supported.</span></span></label>
        </div>
      </section>

      {notice && <p role="status" className="rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">{notice}</p>}
      <button onClick={save} className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-black text-white shadow-md active:scale-[0.98]">Save parent settings</button>
      <div className="grid grid-cols-2 gap-3"><Link href="/practice" className="rounded-2xl bg-teal-500 px-4 py-3 text-center font-black text-white">Start practice</Link><Link href="/practice-progress" className="rounded-2xl bg-blue-500 px-4 py-3 text-center font-black text-white">View progress</Link></div>
      <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-black text-amber-900">Local recordings</h2><p className="mt-1 text-sm text-amber-800">Recordings stay only in this browser and auto-delete after 7 days. They are never uploaded by default. When the optional remote comparison is enabled, only the individual recording a parent chooses is sent once for that comparison; SpeechBuddy does not save the audio or transcript after the response.</p><button onClick={async () => { await deleteAllLocalRecordings(); setNotice("All local recordings were deleted."); }} className="mt-3 rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-black text-amber-900">Delete all recordings</button></section>
      <Link href="/when-to-seek-help" className="block rounded-2xl border border-purple-200 bg-white p-4 text-center text-sm font-black text-purple-700">When to seek professional help →</Link>
    </main>
  </div>;
}
