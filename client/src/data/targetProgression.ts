import type { PracticeLevel, TargetSelection } from "@/lib/localPractice";

export type ProgressionStep = {
  id: string;
  title: string;
  description: string;
  cue: string;
  href: string;
  level?: PracticeLevel;
};

export const TARGET_PROGRESSION: ProgressionStep[] = [
  { id: "establish", title: "Establish the sound", description: "Hear a model and notice the sound together.", cue: "👂", href: "/practice" },
  { id: "syllables", title: "Syllables", description: "Join the sound with a simple vowel pattern.", cue: "🔤", href: "/word-paths" },
  { id: "words", title: "Words", description: "Practise the target in selected word positions.", cue: "🧩", href: "/practice", level: "words" },
  { id: "phrases", title: "Short phrases", description: "Put the target word into a small idea.", cue: "💬", href: "/practice", level: "phrases" },
  { id: "sentences", title: "Sentences", description: "Use the target in a complete sentence.", cue: "📖", href: "/practice", level: "sentences" },
  { id: "stories", title: "Stories", description: "Listen, retell, or talk about a short story.", cue: "🌟", href: "/stories" },
  { id: "conversation", title: "Conversation", description: "Take a turn and share an idea in a natural context.", cue: "🗣️", href: "/communication-supports" },
];

export function progressionLabel(target: TargetSelection) {
  return `/${target.phoneme}/ • ${target.position} position • ${target.level}`;
}

export function isSelectedProgressionStep(step: ProgressionStep, target: TargetSelection) {
  return step.level === target.level || (step.id === "establish" && target.level === "words");
}

export function buildTargetPathHandoff(input: {
  target: TargetSelection;
  context: string;
  observation: string;
  preference: string;
  date: string;
}) {
  return [
    "SpeechBuddy parent-authored home-practice draft",
    "Not an assessment, diagnosis, automated score, or clinician-authored report. Please review and correct before use.",
    `Date: ${input.date || "Not recorded"}`,
    `Selected target: /${input.target.phoneme}/, ${input.target.position} position, parent-selected ${input.target.level} level.`,
    `Context/activity: ${input.context || "Not recorded"}`,
    `Parent observation: ${input.observation || "Not recorded"}`,
    `Child communication preference noticed by parent: ${input.preference || "Not recorded"}`,
  ].join("\n");
}
