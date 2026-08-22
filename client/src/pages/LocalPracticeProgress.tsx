import { Link } from "wouter";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMemo, useState } from "react";
import { accuracyForAttempts, dateKey, gentleSupportNeeded, getActiveChild, lastNDays, practiceMinutesForAttempt, readLocalPracticeState, saveLocalPracticeState } from "@/lib/localPractice";

export default function LocalPracticeProgress() {
  const [state, setState] = useState(readLocalPracticeState);
  const child = getActiveChild(state);
  const attempts = useMemo(() => state.attempts.filter((attempt) => attempt.childId === child?.id), [state, child]);
  const days = lastNDays(14);
  const targetNames = child?.targets.map((target) => target.phoneme) ?? [];
  const trendData = days.map((day) => {
    const attemptsForDay = attempts.filter((attempt) => dateKey(attempt.createdAt) === day);
    return { day: new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }), accuracy: accuracyForAttempts(attemptsForDay) ?? 0 };
  });
  const minutesData = days.map((day) => ({ day: new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: "narrow" }), minutes: attempts.filter((attempt) => dateKey(attempt.createdAt) === day).reduce((sum, attempt) => sum + practiceMinutesForAttempt(attempt), 0) }));
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 6);
  const weekAttempts = attempts.filter((attempt) => new Date(attempt.createdAt) >= weekStart);
  const targetData = targetNames.map((phoneme) => {
    const targetAttempts = weekAttempts.filter((attempt) => attempt.phoneme === phoneme);
    return { target: `/${phoneme}/`, attempted: targetAttempts.length, produced: targetAttempts.filter((attempt) => attempt.outcome === "correct").length, accuracy: accuracyForAttempts(targetAttempts) };
  });
  const totalMinutes = weekAttempts.reduce((sum, attempt) => sum + practiceMinutesForAttempt(attempt), 0);
  const allAccuracy = accuracyForAttempts(weekAttempts);

  const changeChild = (childId: string) => { const next = { ...state, activeChildId: childId }; setState(next); saveLocalPracticeState(next); };

  if (!child) return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6"><div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-6 text-center shadow-sm"><span className="text-5xl">📊</span><h1 className="mt-3 text-2xl font-black text-gray-800">Set up a child profile first</h1><p className="mt-2 text-sm text-gray-500">Practice progress stays on this device and needs a parent-created profile.</p><Link href="/parent-practice" className="mt-5 inline-block rounded-2xl bg-purple-600 px-5 py-3 font-black text-white">Open parent setup</Link></div></div>;

  const supportTargets = targetNames.filter((phoneme) => gentleSupportNeeded(attempts, phoneme));
  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-12">
    <header className="bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-5 text-white"><div className="mx-auto flex max-w-xl items-center gap-3"><Link href="/" className="text-2xl">←</Link><div className="flex-1"><h1 className="text-2xl font-black">Parent Practice Progress</h1><p className="text-sm text-purple-100">Local notes, simple trends, no automatic scoring</p></div><Link href="/parent-practice" className="rounded-xl bg-white/15 px-3 py-2 text-xs font-black">Settings</Link></div></header>
    <main className="mx-auto max-w-xl space-y-5 px-4 py-5">
      {state.children.length > 1 && <div className="rounded-2xl bg-white p-3 shadow-sm"><label className="text-xs font-black uppercase tracking-wide text-gray-500">Viewing child<select value={child.id} onChange={(event) => changeChild(event.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-3 font-bold text-gray-700">{state.children.map((profile) => <option key={profile.id} value={profile.id}>{profile.firstName}</option>)}</select></label></div>}
      <section className="rounded-3xl bg-gradient-to-br from-purple-600 to-pink-500 p-5 text-white shadow-md"><p className="text-xs font-black uppercase tracking-widest text-purple-100">This week • {new Date(weekStart).toLocaleDateString(undefined, { month: "short", day: "numeric" })}–{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p><h2 className="mt-2 text-2xl font-black">{child.firstName}'s practice snapshot</h2><div className="mt-4 grid grid-cols-3 gap-3"><Stat value={`${allAccuracy ?? "—"}%`} label="parent-marked accuracy"/><Stat value={weekAttempts.length} label="words attempted"/><Stat value={`${totalMinutes}m`} label="practice minutes"/></div><p className="mt-4 rounded-2xl bg-white/15 p-3 text-sm font-semibold">Targets worked: {targetNames.length ? targetNames.map((phoneme) => `/${phoneme}/`).join(", ") : "None selected yet"}</p></section>
      <section className="rounded-3xl bg-white p-5 shadow-sm"><h2 className="text-lg font-black text-gray-800">Accuracy over time</h2><p className="mt-1 text-sm text-gray-500">Based only on parent marks. This is a practice record, not a diagnosis.</p><div className="mt-3 h-52"><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData}><CartesianGrid strokeDasharray="3 3" stroke="#f1f0f7"/><XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [`${value}%`, "Accuracy"]}/><Line type="monotone" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></section>
      <section className="rounded-3xl bg-white p-5 shadow-sm"><h2 className="text-lg font-black text-gray-800">This week's words</h2><p className="mt-1 text-sm text-gray-500">Attempted compared with parent-marked produced.</p><div className="mt-3 h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={targetData}><CartesianGrid strokeDasharray="3 3" stroke="#f1f0f7"/><XAxis dataKey="target" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="attempted" fill="#c4b5fd" radius={[5, 5, 0, 0]} /><Bar dataKey="produced" fill="#22c55e" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      <section className="rounded-3xl bg-white p-5 shadow-sm"><h2 className="text-lg font-black text-gray-800">Practice minutes • last 14 days</h2><div className="mt-3 h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={minutesData}><CartesianGrid strokeDasharray="3 3" stroke="#f1f0f7"/><XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [`${value} minutes`, "Practice"]}/><Bar dataKey="minutes" fill="#f59e0b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      {supportTargets.length > 0 && <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-black text-amber-900">A gentle next step</h2><p className="mt-1 text-sm text-amber-800">Several recent /{supportTargets[0]}/ practice attempts were marked “try again.” It may help to pause the drills and read the parent guidance.</p><Link href="/when-to-seek-help" className="mt-3 inline-block rounded-xl bg-amber-500 px-4 py-2 text-sm font-black text-white">Read professional-help guidance</Link></section>}
      <section className="rounded-3xl border border-purple-200 bg-white p-5 text-center"><h2 className="font-black text-purple-800">SpeechBuddy is practice support</h2><p className="mt-1 text-sm text-gray-600">It does not assess, diagnose, or treat speech and does not replace a speech-language pathologist.</p><Link href="/when-to-seek-help" className="mt-3 inline-block text-sm font-black text-purple-700 underline">When to seek professional help →</Link></section>
    </main>
  </div>;
}

function Stat({ value, label }: { value: string | number; label: string }) { return <div className="rounded-2xl bg-white/15 p-3 text-center"><p className="text-xl font-black">{value}</p><p className="mt-1 text-[10px] font-bold text-purple-100">{label}</p></div>; }
