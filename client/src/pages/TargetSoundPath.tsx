import { Link } from "wouter";
import { useMemo, useState } from "react";
import { OfflineStatus } from "@/components/OfflineStatus";
import { getActiveChild, readLocalPracticeState } from "@/lib/localPractice";
import { buildTargetPathHandoff, isSelectedProgressionStep, progressionLabel, TARGET_PROGRESSION } from "@/data/targetProgression";

export default function TargetSoundPath() {
  const state = readLocalPracticeState();
  const child = getActiveChild(state);
  const [targetIndex, setTargetIndex] = useState(0);
  const [context, setContext] = useState("Target Sound Path");
  const [observation, setObservation] = useState("");
  const [preference, setPreference] = useState("");
  const [handoffStatus, setHandoffStatus] = useState("");
  const target = child?.targets[targetIndex] ?? child?.targets[0];
  const path = useMemo(() => TARGET_PROGRESSION, []);

  const copyHandoff = async () => {
    if (!target) return;
    const note = buildTargetPathHandoff({ target, context, observation, preference, date: new Date().toLocaleDateString() });
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(note);
      setHandoffStatus("Draft copied. Please review it with a qualified professional before sharing.");
    } catch {
      setHandoffStatus("Copy is not available in this browser. The draft stays on this device.");
    }
  };

  if (!child || !target) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-5">
        <div className="mx-auto mt-12 max-w-lg rounded-3xl bg-white p-7 text-center shadow-md">
          <p className="text-5xl" aria-hidden="true">🧭</p>
          <h1 className="mt-4 text-2xl font-black text-gray-900">Set up a target sound first</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">A parent can choose a sound, position, and starting level. SpeechBuddy will not decide when a child is ready to move up.</p>
          <Link href="/parent-practice" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-purple-600 px-5 py-3 font-black text-white">Open parent setup</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-12">
      <header className="sticky top-0 z-10 border-b border-purple-100 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <Link href="/" aria-label="Back to home" className="text-xl font-black text-purple-700">←</Link>
          <div className="flex-1"><h1 className="font-black text-gray-900">🧭 Target Sound Path</h1><p className="text-xs font-semibold text-purple-700">Parent-controlled practice, not a readiness test</p></div>
          <Link href="/parent-practice" className="text-xs font-black text-purple-700 underline">Parent settings</Link>
        </div>
      </header>
      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        <OfflineStatus surface="Target Sound Path" />
        <section className="rounded-3xl bg-gradient-to-r from-purple-700 to-pink-500 p-6 text-white shadow-md">
          <p className="text-xs font-black uppercase tracking-widest text-purple-100">{child.firstName}'s path</p>
          <h2 className="mt-2 text-3xl font-black">Build from sound to conversation</h2>
          <p className="mt-3 text-sm leading-6 text-purple-50">Choose a comfortable step, practise together, and move up, stay, or step back whenever the parent or clinician thinks it is useful.</p>
        </section>
        {child.targets.length > 1 && <section className="rounded-3xl border border-purple-100 bg-white p-4 shadow-sm"><p className="text-sm font-black text-gray-800">Choose a target</p><div className="mt-3 flex flex-wrap gap-2">{child.targets.map((item, index) => <button key={`${item.phoneme}-${item.position}-${index}`} type="button" onClick={() => setTargetIndex(index)} aria-pressed={target === item} className={`rounded-full px-4 py-2 text-sm font-black transition-transform active:scale-95 ${target === item ? "bg-purple-600 text-white" : "border border-purple-200 bg-purple-50 text-purple-800"}`}>/{item.phoneme}/ · {item.position}</button>)}</div></section>}
        <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-sm" aria-labelledby="progression-heading">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-purple-600">Selected target</p><h2 id="progression-heading" className="mt-1 text-2xl font-black text-gray-900">/{target.phoneme}/ practice</h2><p className="mt-1 text-sm text-gray-600">{progressionLabel(target)}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-900">Parent chooses the step</span></div>
          <ol className="mt-6 space-y-3">{path.map((step, index) => { const selected = isSelectedProgressionStep(step, target); return <li key={step.id} className={`rounded-2xl border p-4 ${selected ? "border-purple-400 bg-purple-50" : "border-gray-100 bg-gray-50"}`}><div className="flex items-start gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${selected ? "bg-purple-600 text-white" : "bg-white"}`} aria-hidden="true">{step.cue}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-black text-gray-900">{index + 1}. {step.title}</p>{selected && <span className="rounded-full bg-purple-200 px-2 py-0.5 text-[11px] font-black text-purple-900">Parent selected</span>}</div><p className="mt-1 text-sm leading-5 text-gray-600">{step.description}</p><Link href={step.href} className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-white px-3 py-2 text-xs font-black text-purple-800 shadow-sm ring-1 ring-purple-200">Open this practice →</Link></div></div></li>; })}</ol>
        </section>
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"><p className="font-black">A gentle reminder for adults</p><p className="mt-1">The path shows practice contexts, not developmental milestones. Completion, badges, and moving between steps do not measure speech accuracy or diagnose a communication difference. Ask an SLP for individualized target selection and feedback.</p></section>
        <section className="rounded-3xl border border-blue-200 bg-blue-50 p-5 shadow-sm" aria-labelledby="handoff-title"><p className="text-xs font-black uppercase tracking-widest text-blue-700">Parent-authored draft</p><h2 id="handoff-title" className="mt-1 text-xl font-black text-blue-950">Prepare a clinician handoff</h2><p className="mt-2 text-sm leading-6 text-blue-900">Add what happened at home, what activity you used, and how your child preferred to communicate. This is a draft for professional review, not an assessment.</p><div className="mt-4 grid gap-3"><label className="text-sm font-black text-blue-950">Activity or context<input value={context} onChange={(event) => setContext(event.target.value)} maxLength={120} className="mt-1 min-h-11 w-full rounded-xl border border-blue-200 bg-white px-3 font-normal" /></label><label className="text-sm font-black text-blue-950">Parent observation<textarea value={observation} onChange={(event) => setObservation(event.target.value)} maxLength={500} rows={3} placeholder="For example: chose the car card and pointed before the adult model." className="mt-1 w-full rounded-xl border border-blue-200 bg-white p-3 font-normal" /></label><label className="text-sm font-black text-blue-950">Communication preference noticed<textarea value={preference} onChange={(event) => setPreference(event.target.value)} maxLength={300} rows={2} placeholder="Pointing, gesture, picture, device, sound, words, or something else." className="mt-1 w-full rounded-xl border border-blue-200 bg-white p-3 font-normal" /></label></div><button type="button" onClick={copyHandoff} className="mt-4 min-h-12 rounded-2xl bg-blue-700 px-4 py-3 text-sm font-black text-white transition-transform active:scale-95">Copy parent draft</button>{handoffStatus && <p role="status" className="mt-3 rounded-xl bg-white p-3 text-xs font-bold text-blue-950">{handoffStatus}</p>}<p className="mt-3 text-xs leading-5 text-blue-900">The draft contains the selected target, date, context, parent observation, and communication preference only. It does not include audio, transcripts, scores, diagnosis, or a child name.</p></section>
        <div className="flex flex-wrap gap-3"><Link href="/practice" className="rounded-2xl bg-pink-500 px-4 py-3 font-black text-white">Start target practice</Link><Link href="/dashboard" className="rounded-2xl border border-purple-200 bg-white px-4 py-3 font-black text-purple-800">View dashboard</Link></div>
      </div>
    </main>
  );
}
