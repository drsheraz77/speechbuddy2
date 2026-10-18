export type StoryStepType = "listen" | "picture" | "repeat" | "comprehension";

export type StoryStep = {
  type: StoryStepType;
  prompt: string;
  say: string;
  hint: string;
  emoji: string;
  options?: string[];
  answer?: string;
};

export type Story = {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  color: string;
  targetWords: string[];
  steps: StoryStep[];
};

export const STORIES: Story[] = [
  {
    id: "lost-red-ball",
    title: "The Lost Red Ball",
    subtitle: "Help Mia find her favourite ball at the park.",
    emoji: "🔴",
    color: "from-rose-400 to-orange-500",
    targetWords: ["ball", "park", "tree", "found"],
    steps: [
      { type: "listen", prompt: "Listen to the beginning of the story.", say: "Mia takes her red ball to the park.", hint: "Listen for the words red ball and park.", emoji: "🌳" },
      { type: "picture", prompt: "What did Mia take to the park?", say: "Mia took a red ball.", hint: "Look for the round red picture.", emoji: "🔴", options: ["🔴 Ball", "🧸 Teddy", "🧢 Hat"], answer: "🔴 Ball" },
      { type: "repeat", prompt: "Say the important sentence together.", say: "My red ball is under the tree.", hint: "Try the sentence slowly, one part at a time.", emoji: "🌲" },
      { type: "picture", prompt: "Where did Mia find the ball?", say: "She found it under the tree.", hint: "The tree has tall branches and green leaves.", emoji: "🌲", options: ["🏠 House", "🌲 Tree", "🚗 Car"], answer: "🌲 Tree" },
      { type: "comprehension", prompt: "How does Mia feel at the end?", say: "Mia is happy because she found her ball.", hint: "Think about how you feel when you find something lost.", emoji: "😊", options: ["Happy", "Sleepy", "Hungry"], answer: "Happy" },
    ],
  },
  {
    id: "puddle-boots",
    title: "Sam and the Puddle",
    subtitle: "A rainy-day story about boots, splashes, and sharing.",
    emoji: "🌧️",
    color: "from-cyan-400 to-blue-600",
    targetWords: ["rain", "boots", "puddle", "share"],
    steps: [
      { type: "listen", prompt: "Listen to the beginning of the story.", say: "Rain falls down, so Sam puts on yellow boots.", hint: "Listen for rain and yellow boots.", emoji: "🌧️" },
      { type: "picture", prompt: "What does Sam put on?", say: "Sam puts on yellow boots.", hint: "Boots keep feet dry in the rain.", emoji: "🥾", options: ["🥾 Boots", "🩴 Sandals", "🧦 Socks"], answer: "🥾 Boots" },
      { type: "repeat", prompt: "Say what Sam sees outside.", say: "I see a big puddle.", hint: "Make the word puddle nice and clear.", emoji: "💧" },
      { type: "picture", prompt: "What does Sam and Noor do with the puddle?", say: "They jump over the puddle together.", hint: "They play together, not alone.", emoji: "🧒", options: ["Share the play", "Hide inside", "Go to sleep"], answer: "Share the play" },
      { type: "comprehension", prompt: "What keeps their feet dry?", say: "Their boots keep their feet dry.", hint: "Think about what they put on before going outside.", emoji: "🥾", options: ["Their boots", "A pillow", "A spoon"], answer: "Their boots" },
    ],
  },
  {
    id: "tiny-garden",
    title: "The Tiny Garden",
    subtitle: "Follow Leo as he plants a seed and watches it grow.",
    emoji: "🌱",
    color: "from-emerald-400 to-teal-600",
    targetWords: ["seed", "soil", "water", "grow"],
    steps: [
      { type: "listen", prompt: "Listen to the beginning of the story.", say: "Leo plants a tiny seed in soft soil.", hint: "Listen for seed and soil.", emoji: "🌱" },
      { type: "picture", prompt: "What does Leo plant?", say: "Leo plants a tiny seed.", hint: "A seed can grow into a plant.", emoji: "🌰", options: ["🌰 Seed", "🍎 Apple", "🪨 Rock"], answer: "🌰 Seed" },
      { type: "repeat", prompt: "Say what the seed needs.", say: "The seed needs water and sun.", hint: "Use and to join the two ideas.", emoji: "☀️" },
      { type: "picture", prompt: "What does Leo use to water the seed?", say: "Leo uses a watering can.", hint: "Look for the container with a long spout.", emoji: "🚿", options: ["🚿 Watering can", "🧹 Broom", "🎒 Backpack"], answer: "🚿 Watering can" },
      { type: "comprehension", prompt: "What happens after a few days?", say: "A little green plant begins to grow.", hint: "A seed changes into something green.", emoji: "🌿", options: ["A plant grows", "The seed sings", "The soil flies"], answer: "A plant grows" },
    ],
  },
];
