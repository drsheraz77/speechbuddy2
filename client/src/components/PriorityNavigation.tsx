type NavigationItem = { href: string; icon: string; label: string; description?: string };

type NavigationGroup = { label: string; icon: string; items: NavigationItem[] };

const GROUPS: NavigationGroup[] = [
  {
    label: "Start",
    icon: "🚀",
    items: [
      { href: "/voice", icon: "🎤", label: "Set Up Local Practice", description: "Choose targets and begin" },
      { href: "/daily-practice", icon: "🗓️", label: "Daily Guided Practice", description: "Follow a short routine" },
    ],
  },
  {
    label: "Practice",
    icon: "🎯",
    items: [
      { href: "/exercises", icon: "🎯", label: "Exercises", description: "Short practice activities" },
      { href: "/practice", icon: "🗣️", label: "Target Sound Practice", description: "Practise selected sounds" },
      { href: "/target-sound-path", icon: "🧭", label: "Target Sound Path", description: "Move from sounds to conversation" },
      { href: "/video-modeling", icon: "🎬", label: "Sing-Along Videos", description: "Watch and join in" },
      { href: "/communication-supports", icon: "🧩", label: "Communication Supports", description: "Pictures, choices, and routines" },
    ],
  },
  {
    label: "Learn",
    icon: "📚",
    items: [
      { href: "/lessons", icon: "📘", label: "Lesson Library", description: "Twelve guided lessons" },
      { href: "/stories", icon: "📚", label: "Story Mode", description: "Listen, talk, and think" },
      { href: "/word-paths", icon: "🧩", label: "Word Path", description: "Build words into sentences" },
    ],
  },
  {
    label: "Progress",
    icon: "📈",
    items: [
      { href: "/dashboard", icon: "📈", label: "My Dashboard", description: "See activity at a glance" },
      { href: "/progress", icon: "📊", label: "Progress & Shop", description: "View rewards and progress" },
      { href: "/achievements", icon: "🏆", label: "Achievements", description: "See collected badges" },
      { href: "/practice-progress", icon: "👨‍👩‍👧", label: "Parent Practice View", description: "Review local parent notes" },
    ],
  },
  {
    label: "Parent & Help",
    icon: "🤝",
    items: [
      { href: "/parent-practice", icon: "⚙️", label: "Parent Practice Setup", description: "Targets, privacy, and settings" },
      { href: "/when-to-seek-help", icon: "🤝", label: "Professional Support", description: "When to ask for help" },
      { href: "/about", icon: "👋", label: "About SpeechBuddy", description: "Our purpose and approach" },
      { href: "/ai-disclaimer", icon: "⚠️", label: "AI Disclaimer", description: "Limits and parent guidance" },
      { href: "/contact", icon: "✉️", label: "Contact Us", description: "Questions and feedback" },
      { href: "/privacy", icon: "🔒", label: "Privacy Policy", description: "How information is handled" },
    ],
  },
];

export default function PriorityNavigation() {
  return <nav aria-label="Main navigation" className="space-y-3 pb-3">
    <p className="px-1 text-xs font-black uppercase tracking-widest text-purple-500">Choose what you need</p>
    {GROUPS.map((group, index) => <details key={group.label} open={index === 0} className="group overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-black text-gray-800 outline-none transition hover:bg-purple-50 focus-visible:ring-2 focus-visible:ring-purple-600 [&::-webkit-details-marker]:hidden">
        <span className="text-2xl" aria-hidden="true">{group.icon}</span><span className="flex-1">{group.label}</span><span className="text-xl text-purple-500 transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <div className="grid gap-2 border-t border-purple-50 bg-purple-50/40 p-3 sm:grid-cols-2">
        {group.items.map((item) => <a key={item.href} href={item.href} className="flex min-h-16 items-center gap-3 rounded-xl bg-white px-3 py-3 text-left shadow-sm outline-none transition hover:bg-purple-50 focus-visible:ring-2 focus-visible:ring-purple-600 active:scale-[0.98]">
          <span className="text-2xl" aria-hidden="true">{item.icon}</span><span className="min-w-0"><span className="block text-sm font-black text-gray-800">{item.label}</span>{item.description && <span className="mt-0.5 block text-xs font-semibold text-gray-500">{item.description}</span>}</span>
        </a>)}
      </div>
    </details>)}
  </nav>;
}

export { GROUPS };
