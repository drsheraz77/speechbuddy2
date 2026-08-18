export type LessonStep = {
  prompt: string;
  say: string;
  hint: string;
  options?: string[];
  answer?: string;
};

export type Lesson = {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  color: string;
  skill: string;
  steps: LessonStep[];
};

export const LESSONS: Lesson[] = [
  { id: "bright-beginnings", title: "Bright Beginnings", subtitle: "Warm up with cheerful everyday words.", emoji: "☀️", color: "from-amber-400 to-orange-500", skill: "Vocabulary", steps: [{ prompt: "Say the word with a smile.", say: "Hello!", hint: "Stretch the hello sound gently." }, { prompt: "Point and say the happy word.", say: "Sun", hint: "Let the /s/ sound hiss softly." }, { prompt: "Which word is a greeting?", say: "Hello", hint: "Think about what we say when we meet someone.", options: ["Hello", "Spoon", "Sleep"], answer: "Hello" }] },
  { id: "sound-detectives", title: "Sound Detectives", subtitle: "Listen for the first sound in a word.", emoji: "🔎", color: "from-cyan-400 to-blue-500", skill: "Listening", steps: [{ prompt: "Say this bouncy word.", say: "Ball", hint: "Press your lips together for /b/." }, { prompt: "Which word starts with /m/?", say: "Moon", hint: "Try humming the first sound.", options: ["Cat", "Moon", "Fish"], answer: "Moon" }, { prompt: "Which word starts with /f/?", say: "Fish", hint: "Put your top teeth lightly on your bottom lip.", options: ["Fish", "Dog", "Sun"], answer: "Fish" }] },
  { id: "little-routines", title: "Little Routines", subtitle: "Practise useful words for every day.", emoji: "🧼", color: "from-emerald-400 to-teal-500", skill: "Functional language", steps: [{ prompt: "Ask politely for more.", say: "More, please", hint: "Use a calm voice and pause between the words." }, { prompt: "Tell someone when you are finished.", say: "All done", hint: "Make the /d/ sound pop at the end." }, { prompt: "Which phrase is a polite request?", say: "More, please", hint: "We add please when we ask kindly.", options: ["More, please", "Go away", "No words"], answer: "More, please" }] },
  { id: "feelings-faces", title: "Feelings & Faces", subtitle: "Name a feeling and show it on your face.", emoji: "😊", color: "from-pink-400 to-rose-500", skill: "Expressive language", steps: [{ prompt: "Make a happy face and say it.", say: "I feel happy", hint: "Lift the corners of your mouth." }, { prompt: "Use a quiet voice for this feeling.", say: "I feel sleepy", hint: "Say the first word slowly." }, { prompt: "Which word names a feeling?", say: "Happy", hint: "Feelings tell us how our body and heart feel.", options: ["Happy", "Table", "Purple"], answer: "Happy" }] },
  { id: "rhyme-parade", title: "Rhyme Parade", subtitle: "Match words that end with the same sound.", emoji: "🎵", color: "from-violet-400 to-purple-600", skill: "Rhyming", steps: [{ prompt: "Say these rhyming words.", say: "Cat, hat", hint: "Listen for the /at/ sound at the end." }, { prompt: "What rhymes with bee?", say: "Tree", hint: "Say both words slowly and listen at the end.", options: ["Tree", "Ball", "Sun"], answer: "Tree" }, { prompt: "What rhymes with star?", say: "Car", hint: "Both words finish with /ar/.", options: ["Fish", "Car", "Moon"], answer: "Car" }] },
  { id: "story-steps", title: "Story Steps", subtitle: "Put simple actions into a clear order.", emoji: "📚", color: "from-indigo-400 to-blue-600", skill: "Sequencing", steps: [{ prompt: "Start the tiny story.", say: "First, I wash my hands", hint: "Use first to tell what happens at the beginning." }, { prompt: "Tell what happens next.", say: "Next, I dry my hands", hint: "Next comes after first." }, { prompt: "Which word tells us a story is finished?", say: "Last", hint: "We use last for the final step.", options: ["Last", "Blue", "Loud"], answer: "Last" }] },
];
