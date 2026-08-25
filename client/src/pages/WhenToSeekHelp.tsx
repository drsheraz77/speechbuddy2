import { Link } from "wouter";

const SIGNS = [
  "No babbling by 12 months.",
  "No words by 16 months.",
  "No two-word phrases by 24 months.",
  "Loss of words or skills that were previously used, at any age.",
  "No response to sound or a concern about hearing.",
];

export default function WhenToSeekHelp() {
  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-4 pb-12"><main className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-sm"><Link href="/parent-practice" className="text-sm font-black text-purple-700">← Back to parent setup</Link><span className="mt-5 block text-5xl">🤝</span><h1 className="mt-3 text-2xl font-black text-gray-800">When to seek professional help</h1><p className="mt-2 text-sm text-gray-600">SpeechBuddy is practice support. It does not assess, diagnose, or treat, and it does not replace a speech-language pathologist.</p><section className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-950"><h2 className="font-black">When you are unsure about a target sound</h2><p className="mt-1">Do not rely on repeated home drill practice if you cannot confidently hear whether the intended sound is present. A qualified speech-language professional can listen, demonstrate the target, and advise whether to continue, pause, or change the practice approach.</p></section><p className="mt-4 text-sm font-bold text-gray-700">Consider speaking with a qualified speech-language professional or your child’s healthcare provider if you notice:</p><ul className="mt-3 space-y-3">{SIGNS.map((sign) => <li key={sign} className="flex gap-3 rounded-2xl bg-purple-50 p-3 text-sm font-semibold text-gray-700"><span aria-hidden="true">•</span><span>{sign}</span></li>)}</ul><p className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">If you are worried about hearing or a loss of previously used skills, contact an appropriate healthcare professional promptly.</p><Link href="/practice" className="mt-5 block rounded-2xl bg-purple-600 px-4 py-3 text-center font-black text-white">Return to practice</Link></main></div>;
}
