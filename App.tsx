import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import * as Speech from "expo-speech";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { DoneKey, Done, EMPTY_DONE, Level, PICTURE_CARDS, Phrase, Picture, RHYME_ROUNDS, Rhyme, SENTENCES, SESSION_SIZE, TOTAL_ITEMS, TWISTERS, nextSession, phraseId, pictureChoices, pictureId, readDone, rhymeId, shuffle } from "./src/session";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

type Page = "home" | "voice" | "play" | "songs" | "lessons" | "sayit" | "parent";
type PracticeSet = "rhymes" | "sounds" | "everyday" | "stories" | "pictures" | "sentences";
type Progress = { stars: number; practices: number; songs: number; lessons: number; games: number };
type ChoiceExercise = { prompt: string; answer: string; options: string[] };
type Song = { icon: string; title: string; task: string; steps: string[] };
type Lesson = { icon: string; title: string; skill: string; task: string; steps: string[] };

const STORAGE = "babblybloom.guest-progress.v1";
const DONE_STORAGE = "babblybloom.completed-exercises.v1";
const PRIVACY_URL = "https://speechbuddy.org/privacy";
const DELETION_URL = "https://speechbuddy.org/delete-account";

const WORDS = [
  { word: "cat", icon: "🐱", tip: "Start with a tiny /k/ sound." },
  { word: "sun", icon: "☀️", tip: "Let the air hiss for /s/." },
  { word: "ball", icon: "⚽", tip: "Press lips together for /b/." },
  { word: "fish", icon: "🐟", tip: "Show top teeth for /f/." },
  { word: "moon", icon: "🌙", tip: "Hum the first sound." },
  { word: "dog", icon: "🐶", tip: "Open wide for the /o/ sound." },
  { word: "leaf", icon: "🍃", tip: "Let your tongue touch behind your top teeth for /l/." },
  { word: "book", icon: "📚", tip: "Round your lips gently for /b/ and /oo/." },
  { word: "cup", icon: "🥤", tip: "Begin with a quick /k/ sound." },
  { word: "tree", icon: "🌳", tip: "Let the /t/ pop, then stretch /r/." },
  { word: "car", icon: "🚗", tip: "Say a crisp /k/ before the long /ar/." },
  { word: "hat", icon: "🧢", tip: "Let a soft puff of air start /h/." },
  { word: "goat", icon: "🐐", tip: "Start with a gentle /g/ sound." },
  { word: "duck", icon: "🦆", tip: "Tap your tongue for the /d/ sound." },
  { word: "nose", icon: "👃", tip: "Let the /n/ hum softly." },
  { word: "shoe", icon: "👟", tip: "Round your lips for the long /oo/ sound." },
  { word: "train", icon: "🚂", tip: "Let the /t/ pop before the /r/ sound." },
  { word: "green", icon: "🟩", tip: "Start with /g/, then stretch the /r/ sound." },
  { word: "cake", icon: "🎂", tip: "Start and end with a clear /k/ sound." },
  { word: "rain", icon: "🌧️", tip: "Let the /r/ slide into the long /ai/ sound." },
  { word: "bus", icon: "🚌", tip: "Pop the /b/, then let the /s/ hiss." },
  { word: "milk", icon: "🥛", tip: "Hum the /m/ before the rest of the word." },
  { word: "red", icon: "🟥", tip: "Start with a gentle /r/ sound." },
  { word: "bee", icon: "🐝", tip: "Pop the /b/ and smile for the long /ee/." },
];

const SOUND_MATCHES: ChoiceExercise[] = [
  { prompt: "Which word starts with /b/?", answer: "ball", options: ["sun", "ball", "fish"] },
  { prompt: "Which word starts with /m/?", answer: "moon", options: ["cat", "moon", "tree"] },
  { prompt: "Which word starts with /f/?", answer: "fish", options: ["car", "fish", "hat"] },
  { prompt: "Which word starts with /d/?", answer: "dog", options: ["dog", "sun", "leaf"] },
  { prompt: "Which word starts with /l/?", answer: "leaf", options: ["book", "leaf", "cup"] },
  { prompt: "Which word starts with /t/?", answer: "tree", options: ["tree", "ball", "moon"] },
  { prompt: "Which word starts with /s/?", answer: "sun", options: ["sun", "dog", "cup"] },
  { prompt: "Which word starts with /k/?", answer: "cat", options: ["moon", "cat", "fish"] },
  { prompt: "Which word starts with /g/?", answer: "goat", options: ["hat", "goat", "book"] },
  { prompt: "Which word starts with /h/?", answer: "hat", options: ["tree", "hat", "dog"] },
  { prompt: "Which word starts with /r/?", answer: "rain", options: ["rain", "cup", "fish"] },
  { prompt: "Which word starts with /n/?", answer: "nose", options: ["ball", "nose", "moon"] },
];

const EVERYDAY_WORDS: ChoiceExercise[] = [
  { prompt: "Which polite words can you use when you want more?", answer: "More, please", options: ["More, please", "Go away", "No words"] },
  { prompt: "What can you say when you need help?", answer: "Help, please", options: ["Help, please", "Purple ball", "All quiet"] },
  { prompt: "Which words tell someone you are finished?", answer: "All done", options: ["All done", "One fish", "Big tree"] },
  { prompt: "What do we say when we meet someone?", answer: "Hello", options: ["Hello", "Spoon", "Sleep"] },
  { prompt: "Which words can you use to ask for a turn?", answer: "My turn, please", options: ["My turn, please", "No thank you", "Go fast"] },
  { prompt: "What can you say when someone gives you something?", answer: "Thank you", options: ["Thank you", "Big moon", "More rain"] },
  { prompt: "What can you say when you want to join a game?", answer: "Can I play?", options: ["Can I play?", "Blue tree", "Go away"] },
  { prompt: "What can you say when you need a quiet pause?", answer: "I need a break", options: ["I need a break", "Fast fish", "No words"] },
  { prompt: "What can you say after you bump someone?", answer: "Sorry", options: ["Sorry", "Big cup", "All loud"] },
  { prompt: "Which words tell someone how you feel?", answer: "I feel sad", options: ["I feel sad", "Moon book", "Go tree"] },
  { prompt: "What can you say while someone else is talking?", answer: "Please wait", options: ["Please wait", "Red train", "No turn"] },
  { prompt: "What can you say when a friend tries hard?", answer: "Good job!", options: ["Good job!", "Quiet car", "One rain"] },
];

const STORY_STEPS: ChoiceExercise[] = [
  { prompt: "First, we wash our hands. What happens next?", answer: "Dry hands", options: ["Dry hands", "Put on shoes", "Go to sleep"] },
  { prompt: "First, we put on socks. What happens next?", answer: "Put on shoes", options: ["Put on shoes", "Brush teeth", "Eat lunch"] },
  { prompt: "First, we pick up a book. What happens next?", answer: "Open the book", options: ["Open the book", "Close eyes", "Wash hands"] },
  { prompt: "Which word tells the last part of a story?", answer: "Last", options: ["Last", "Blue", "Loud"] },
  { prompt: "Which word tells the middle part of a story?", answer: "Next", options: ["Next", "Moon", "Small"] },
  { prompt: "Which word starts a little story?", answer: "First", options: ["First", "Fish", "Fast"] },
  { prompt: "First, we get out paint. What happens next?", answer: "Paint a picture", options: ["Paint a picture", "Go to sleep", "Put on socks"] },
  { prompt: "First, we plant a seed. What happens next?", answer: "Water it", options: ["Water it", "Read a book", "Eat lunch"] },
  { prompt: "First, food goes on the plate. What happens next?", answer: "Eat lunch", options: ["Eat lunch", "Brush hair", "Close the book"] },
  { prompt: "First, I take off my coat. What happens next?", answer: "Hang it up", options: ["Hang it up", "Put on shoes", "Wash a cup"] },
  { prompt: "First, we pack a backpack. What happens next?", answer: "Zip it closed", options: ["Zip it closed", "Take a bath", "Turn off the sun"] },
  { prompt: "First, we mix the batter. What happens next?", answer: "Bake the cake", options: ["Bake the cake", "Ride a bus", "Read a map"] },
];

const SENTENCE_BUILDERS: ChoiceExercise[] = [
  { prompt: "Which sentence asks for a snack?", answer: "I want a snack, please.", options: ["I want a snack, please.", "The moon is blue.", "Go fast, tree."] },
  { prompt: "Which sentence tells how you feel?", answer: "I feel happy.", options: ["I feel happy.", "Book the dog.", "Fast moon."] },
  { prompt: "Which sentence asks for help?", answer: "Can you help me, please?", options: ["Can you help me, please?", "Fish on tree.", "I purple car."] },
  { prompt: "Which sentence tells what you see?", answer: "I see a big dog.", options: ["I see a big dog.", "Spoon please run.", "Blue the cat."] },
  { prompt: "Which sentence says you are finished?", answer: "I am all done.", options: ["I am all done.", "Cat a sun.", "More tree fast."] },
  { prompt: "Which sentence is a kind greeting?", answer: "Hello, friend!", options: ["Hello, friend!", "Hat go moon.", "No book blue."] },
  { prompt: "Which sentence asks for a drink?", answer: "Can I have water, please?", options: ["Can I have water, please?", "Blue cup fast.", "Tree is go."] },
  { prompt: "Which sentence tells what you like?", answer: "I like to play outside.", options: ["I like to play outside.", "Moon dog red.", "All cup tree."] },
  { prompt: "Which sentence tells what happened?", answer: "The train went by.", options: ["The train went by.", "Fish blue go.", "Hat is fast."] },
  { prompt: "Which sentence is a kind thank-you?", answer: "Thank you for helping me.", options: ["Thank you for helping me.", "Car moon tree.", "No red fish."] },
  { prompt: "Which sentence tells how you feel?", answer: "I feel proud today.", options: ["I feel proud today.", "Book cup sun.", "Go blue hat."] },
  { prompt: "Which sentence asks for a turn?", answer: "May I have a turn?", options: ["May I have a turn?", "Rain moon book.", "Fast dog green."] },
];

const SONGS: Song[] = [
  { icon: "🐄", title: "Animal Echo", task: "Make an animal sound, then say its name.", steps: ["Choose an animal sound.", "Make the sound slowly.", "Say the animal name clearly."] },
  { icon: "👏", title: "Action Beat", task: "Clap twice, tap twice, then say: I can do it!", steps: ["Clap two times.", "Tap two times.", "Use your strong voice for the sentence."] },
  { icon: "🔢", title: "Counting Fun", task: "Count five bright stars slowly and clearly.", steps: ["Point to five pretend stars.", "Count from one to five.", "Give yourself a smile."] },
  { icon: "🌈", title: "Rainbow Hello", task: "Wave hello and stretch the word hello.", steps: ["Wave to your rainbow.", "Say heeelloooo slowly.", "Try it once more with a happy face."] },
  { icon: "🦁", title: "Big Lion Voice", task: "Roar softly, then say: I am brave.", steps: ["Take a gentle breath.", "Make a tiny lion roar.", "Say the brave sentence clearly."] },
  { icon: "🌦️", title: "Weather Words", task: "Say sun, rain, and wind with actions.", steps: ["Reach up for sun.", "Wiggle fingers for rain.", "Blow softly for wind."] },
  { icon: "🚂", title: "Train Talk", task: "Choo choo, then say: The train goes fast.", steps: ["Make a quiet choo choo.", "Pretend your arms are train wheels.", "Say the train sentence."] },
  { icon: "🌙", title: "Gentle Goodnight", task: "Whisper: Goodnight, moon.", steps: ["Point to a pretend moon.", "Take a soft breath.", "Whisper the goodnight words."] },
];

const LESSONS: Lesson[] = [
  { icon: "☀️", title: "Bright Beginnings", skill: "Vocabulary", task: "Say hello, sun, and smile with a happy voice.", steps: ["Say hello slowly.", "Point up and say sun.", "Smile and say: Hello, sun!"] },
  { icon: "🔎", title: "Sound Detectives", skill: "Listening", task: "Listen for the first sound in ball, moon, and fish.", steps: ["Say ball and pop the /b/.", "Hum the first sound in moon.", "Let the /f/ sound flow in fish."] },
  { icon: "🧼", title: "Little Routines", skill: "Everyday words", task: "Practise kind words for daily routines.", steps: ["Say: More, please.", "Say: All done.", "Say: Help, please."] },
  { icon: "😊", title: "Feelings & Faces", skill: "Expressive language", task: "Name a feeling and show it on your face.", steps: ["Make a happy face and say: I feel happy.", "Use a quiet voice: I feel sleepy.", "Take a breath and say: I feel calm."] },
  { icon: "🎵", title: "Rhyme Parade", skill: "Rhyming", task: "Say pairs that end with the same sound.", steps: ["Say: cat, hat.", "Say: bee, tree.", "Say: star, car."] },
  { icon: "📚", title: "Story Steps", skill: "Sequencing", task: "Use first, next, and last to tell a tiny story.", steps: ["Say: First, I wash my hands.", "Say: Next, I dry my hands.", "Say: Last, I am all done."] },
];

function Button({ label, onPress, soft = false, danger = false, disabled = false }: { label: string; onPress: () => void; soft?: boolean; danger?: boolean; disabled?: boolean }) {
  const backgroundColor = danger ? "#D52F57" : soft ? "#F0E4FF" : "#7028C5";
  const color = soft ? "#5B218E" : "#FFFFFF";

  return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor }, pressed && !disabled && styles.pressed, disabled && styles.disabled]}><Text style={[styles.buttonText, { color }]}>{label}</Text></Pressable>;
}

function BottomNav({ page, onChange, tablet }: { page: Page; onChange: (page: Page) => void; tablet: boolean }) {
  const { bottom } = useSafeAreaInsets();
  const items: Array<[Page, string, string]> = [["home", "🏠", "Home"], ["voice", "🎤", "Voice"], ["play", "🧩", "Play"], ["songs", "🎵", "Songs"], ["parent", "🔒", "Parent"]];

  return <View style={[styles.nav, { paddingBottom: Math.max(bottom, 9) }, tablet && styles.tabletNav]}>{items.map(([target, icon, label]) => <Pressable key={target} onPress={() => onChange(target)} style={[styles.navItem, tablet && styles.tabletNavItem, page === target && styles.navActive]}><Text style={[styles.navIcon, tablet && styles.tabletNavIcon]}>{icon}</Text><Text style={[styles.navLabel, tablet && styles.tabletNavLabel, page === target && styles.navLabelActive]}>{label}</Text></Pressable>)}</View>;
}

function Home({ progress, exercisesDone, go, tablet }: { progress: Progress; exercisesDone: number; go: (page: Page) => void; tablet: boolean }) {
  return <ScrollView contentContainerStyle={contentStyle(tablet)} showsVerticalScrollIndicator={false}>
    <View style={[styles.hero, tablet && styles.tabletHero]}><Text style={styles.eyebrow}>HELLO, LITTLE TALKER</Text><Text style={styles.heroTitle}>Speech Friend</Text><Text style={styles.heroBody}>Grow brave words, one happy practice at a time.</Text><Text style={styles.heroFlower}>🌸</Text></View>
    <View style={[styles.stats, tablet && styles.tabletStats]}><Stat label="Stars" value={`⭐ ${progress.stars}`} /><Stat label="Practices" value={`🎤 ${progress.practices}`} /><Stat label="Lessons" value={`📘 ${progress.lessons}`} /></View>
    <View style={styles.daily}><View style={{ flex: 1 }}><Text style={styles.kicker}>TODAY’S LITTLE WIN</Text><Text style={styles.dailyTitle}>Say one word with a big smile.</Text><Text style={styles.copy}>Guest progress stays on this device until a parent decides otherwise.</Text></View><Text style={styles.dailyStar}>🌟</Text></View>
    <ProgressBar label="Exercises finished" value={exercisesDone} total={TOTAL_ITEMS} />
    <Text style={styles.sectionTitle}>Choose your adventure</Text>
    <View style={[styles.grid, tablet && styles.tabletGrid]}><Adventure tablet={tablet} color="#E8D9FF" icon="🎤" title="Voice Practice" body="Twenty-four words to explore." onPress={() => go("voice")} /><Adventure tablet={tablet} color="#CFF6E9" icon="🧩" title="Word Games" body="Rhymes, pictures and more." onPress={() => go("play")} /><Adventure tablet={tablet} color="#FFE2D1" icon="💬" title="Say It Aloud" body="Sentences and tongue twisters." onPress={() => go("sayit")} /><Adventure tablet={tablet} color="#FFD9EC" icon="🎵" title="Sing & Move" body="Eight guided routines." onPress={() => go("songs")} /><Adventure tablet={tablet} color="#D9EBFF" icon="📘" title="New Lessons" body="Six guided speaking adventures." onPress={() => go("lessons")} /><Adventure tablet={tablet} color="#FCE7B2" icon="🛡️" title="For Parents" body="Privacy and settings." onPress={() => go("parent")} /></View>
  </ScrollView>;
}

function Stat({ label, value }: { label: string; value: string }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
function Adventure({ color, icon, title, body, onPress, tablet }: { color: string; icon: string; title: string; body: string; onPress: () => void; tablet: boolean }) { return <Pressable onPress={onPress} style={({ pressed }) => [styles.adventure, tablet && styles.tabletAdventure, { backgroundColor: color }, pressed && styles.pressed]}><Text style={styles.adventureIcon}>{icon}</Text><Text style={styles.adventureTitle}>{title}</Text><Text style={styles.adventureBody}>{body}</Text></Pressable>; }

function Voice({ completed, tablet }: { completed: () => void; tablet: boolean }) {
  const [selected, setSelected] = useState(WORDS[0]);
  const [recording, setRecording] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const play = () => { Speech.stop(); Speech.speak(selected.word, { rate: 0.72, pitch: 1.12 }); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const toggle = async () => {
    try {
      if (recording) {
        await recorder.stop();
        const temporaryRecordingUri = recorder.uri;
        if (temporaryRecordingUri) await FileSystem.deleteAsync(temporaryRecordingUri, { idempotent: true }).catch(() => undefined);
        setRecording(false);
        completed();
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Beautiful practice!", `You practised “${selected.word}”. A star was saved on this device.`);
        return;
      }
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) { Alert.alert("Microphone permission", "Speech Friend uses the microphone only after a child taps to practise. You can allow it in Android Settings."); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch { setRecording(false); Alert.alert("Try again", "We could not start the microphone. Please check permission and try once more."); }
  };

  return <ScrollView contentContainerStyle={contentStyle(tablet)} showsVerticalScrollIndicator={false}>
    <Text style={styles.pageTitle}>Voice Practice</Text><Text style={styles.pageSubtitle}>First listen. Then say the word in your own bright voice.</Text>
    <View style={styles.spotlight}><Text style={styles.bigEmoji}>{selected.icon}</Text><Text style={styles.bigWord}>{selected.word}</Text><Text style={styles.tip}>Tip: {selected.tip}</Text><View style={styles.stack}><Button label="🔊 Hear the word" soft onPress={play} /><Button label={recording ? "⏹ Finish my word" : "🎙️ Start my voice"} danger={recording} onPress={toggle} /></View>{recording && <View style={styles.recording}><View style={styles.dot} /><Text style={styles.recordingText}>Listening gently… say “{selected.word}”</Text></View>}</View>
    <Text style={styles.sectionTitle}>Pick another word</Text><View style={[styles.wordGrid, tablet && styles.tabletWordGrid]}>{WORDS.map((item) => <Pressable key={item.word} onPress={() => { if (!recording) setSelected(item); }} style={[styles.word, tablet && styles.tabletWord, selected.word === item.word && styles.wordActive]}><Text style={styles.wordEmoji}>{item.icon}</Text><Text style={[styles.wordLabel, selected.word === item.word && styles.wordLabelActive]}>{item.word}</Text></Pressable>)}</View>
    <Note title="Parent note" text="Recording begins only after the child taps the native record button and Android grants microphone access. Guest recordings are removed after practice." />
  </ScrollView>;
}

const say = (text: string) => { void Speech.stop(); Speech.speak(text, { rate: 0.72, pitch: 1.12 }); };

function ProgressBar({ label, value, total }: { label: string; value: number; total: number }) {
  const percent = Math.min(100, Math.round((value / total) * 100));
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={`${label}: ${value} of ${total} finished`} style={styles.barBox}><View style={styles.barRow}><Text style={styles.barLabel}>{label}</Text><Text style={styles.barLabel}>{value} of {total}</Text></View><View style={styles.barTrack}><View style={[styles.barFill, { width: `${percent}%` }]} /></View></View>;
}

function SetFinished({ onAgain }: { onAgain: () => void }) {
  return <View style={styles.complete}><Text style={styles.gateIcon}>🎉</Text><Text style={styles.completeTitle}>You finished {SESSION_SIZE}!</Text><Text style={styles.completeBody}>Great work. This is a good time for a break, or you can play five more.</Text><Button label="Play five more" onPress={onAgain} /></View>;
}

type GameProps = { done: Done; finish: (key: DoneKey, id: string) => void };

function RhymeGame({ done, finish }: GameProps) {
  const [queue, setQueue] = useState<Rhyme[]>(() => nextSession(RHYME_ROUNDS, rhymeId, done.rhymes));
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const item: Rhyme | undefined = queue[index];
  const choices = useMemo(() => (item ? shuffle([...item.answers, ...item.others]) : []), [item]);
  if (!item) return <SetFinished onAgain={() => { setQueue(nextSession(RHYME_ROUNDS, rhymeId, done.rhymes)); setIndex(0); setFound([]); setWrong(null); }} />;
  const solved = found.length === item.answers.length;
  const pick = (word: string) => {
    if (solved || found.includes(word)) return;
    say(word);
    if (!item.answers.includes(word)) { setWrong(word); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); return; }
    const next = [...found, word];
    setFound(next);
    setWrong(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (next.length === item.answers.length) finish("rhymes", rhymeId(item));
  };
  return <View style={styles.game}><Text style={styles.kicker}>RHYME TIME · {index + 1} OF {queue.length}</Text><Text style={styles.bigEmojiCenter}>{item.emoji}</Text><Text style={styles.rhymeWord}>{item.word}</Text><Text style={styles.gameHelp}>Tap the {item.answers.length} words that rhyme with {item.word}.</Text>
    <View style={styles.stack}><Button label={`🔊 Hear “${item.word}”`} soft onPress={() => say(item.word)} />{choices.map((word) => <Button key={word} label={found.includes(word) ? `✓ ${word}` : word} soft={!found.includes(word)} onPress={() => pick(word)} />)}</View>
    {solved ? <View style={styles.message}><Text style={styles.messageText}>🌟 {[item.word, ...item.answers].join(", ")}. They all rhyme!</Text><Button label={index + 1 === queue.length ? "Finish →" : "Next →"} onPress={() => { setIndex(index + 1); setFound([]); setWrong(null); }} /></View> : wrong ? <Text style={styles.try}>Almost! “{item.word}” and “{wrong}” end with different sounds. Listen and try another.</Text> : null}
  </View>;
}

function PictureGame({ done, finish }: GameProps) {
  const [queue, setQueue] = useState<Picture[]>(() => nextSession(PICTURE_CARDS, pictureId, done.pictures));
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [missed, setMissed] = useState(false);
  const item: Picture | undefined = queue[index];
  const choices = useMemo(() => (item ? pictureChoices(item) : []), [item]);
  const reset = () => { setSolved(false); setMissed(false); };
  if (!item) return <SetFinished onAgain={() => { setQueue(nextSession(PICTURE_CARDS, pictureId, done.pictures)); setIndex(0); reset(); }} />;
  const pick = (word: string) => {
    if (solved) return;
    say(word);
    if (word === item.word) { setSolved(true); finish("pictures", pictureId(item)); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
    else { setMissed(true); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); }
  };
  return <View style={styles.game}><Text style={styles.kicker}>PICTURE NAMES · {index + 1} OF {queue.length}</Text><Text style={styles.pictureEmoji}>{item.emoji}</Text><Text style={styles.gameHelp}>What is this?</Text>
    <View style={styles.stack}>{choices.map((word) => <Button key={word} label={solved && word === item.word ? `✓ ${word}` : word} soft={!(solved && word === item.word)} onPress={() => pick(word)} />)}</View>
    {solved ? <View style={styles.message}><Text style={styles.messageText}>🌟 Yes, {item.word}! Now say it out loud.</Text><Button label={index + 1 === queue.length ? "Finish →" : "Next →"} onPress={() => { setIndex(index + 1); reset(); }} /></View> : missed ? <Text style={styles.try}>Almost! Here is a clue: {item.hint}.</Text> : null}
  </View>;
}

function ChoiceGame({ title, exercises, completed }: { title: string; exercises: ChoiceExercise[]; completed: () => void }) {
  const [round, setRound] = useState(0);
  const [solved, setSolved] = useState(false);
  const [missed, setMissed] = useState(false);
  const puzzle = exercises[round];
  const options = useMemo(() => shuffle(puzzle.options), [puzzle]);
  const answer = (value: string) => {
    if (solved) return;
    const correct = value === puzzle.answer;
    if (correct) { setSolved(true); completed(); } else setMissed(true);
    void Haptics.notificationAsync(correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  };
  return <View style={styles.game}><Text style={styles.kicker}>{title.toUpperCase()} · ROUND {round + 1} OF {exercises.length}</Text><Text style={styles.rhyme}>{puzzle.prompt}</Text><View style={styles.stack}>{options.map((value) => <Button key={value} label={solved && value === puzzle.answer ? `✓ ${value}` : value} soft={!(solved && value === puzzle.answer)} onPress={() => answer(value)} />)}</View>
    {solved ? <View style={styles.message}><Text style={styles.messageText}>🌟 Great listening! You found it.</Text><Button label="Next round →" onPress={() => { setRound((round + 1) % exercises.length); setSolved(false); setMissed(false); }} /></View> : missed ? <Text style={styles.try}>Almost! Say each choice slowly and try again.</Text> : null}
  </View>;
}

const PLAY_TABS: Array<[PracticeSet, string]> = [["rhymes", "🎵 Rhyme Time"], ["pictures", "🖼️ Picture Names"], ["sounds", "🔤 First Sounds"], ["everyday", "🗣️ Everyday Words"], ["stories", "📚 Story Steps"], ["sentences", "💬 Sentences"]];

function Tabs<T extends string>({ items, value, onChange }: { items: Array<[T, string]>; value: T; onChange: (next: T) => void }) {
  return <View style={styles.activityTabs}>{items.map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: value === key }} onPress={() => onChange(key)} style={[styles.activityTab, value === key && styles.activityTabActive]}><Text style={[styles.activityTabText, value === key && styles.activityTabTextActive]}>{label}</Text></Pressable>)}</View>;
}

function Play({ completed, tablet, done, finish }: { completed: () => void; tablet: boolean } & GameProps) {
  const [set, setSet] = useState<PracticeSet>("rhymes");
  useEffect(() => () => { void Speech.stop(); }, []);

  return <ScrollView contentContainerStyle={contentStyle(tablet)}><Text style={styles.pageTitle}>Word Games</Text><Text style={styles.pageSubtitle}>Choose a game and listen carefully to sounds, helpful words, and story order.</Text>
    <Tabs items={PLAY_TABS} value={set} onChange={setSet} />
    {set === "rhymes" && <><ProgressBar label="Rhyme Time" value={done.rhymes.length} total={RHYME_ROUNDS.length} /><RhymeGame done={done} finish={finish} /></>}
    {set === "pictures" && <><ProgressBar label="Picture Names" value={done.pictures.length} total={PICTURE_CARDS.length} /><PictureGame done={done} finish={finish} /></>}
    {set === "sounds" && <ChoiceGame key="sounds" title="First Sounds" exercises={SOUND_MATCHES} completed={completed} />}
    {set === "everyday" && <ChoiceGame key="everyday" title="Everyday Words" exercises={EVERYDAY_WORDS} completed={completed} />}
    {set === "stories" && <ChoiceGame key="stories" title="Story Steps" exercises={STORY_STEPS} completed={completed} />}
    {set === "sentences" && <ChoiceGame key="sentences" title="Sentence Builders" exercises={SENTENCE_BUILDERS} completed={completed} />}
    <Note title="Short sets work best" text="Rhyme Time and Picture Names come in sets of five and bring new ones first. Finished exercises are remembered on this device." /></ScrollView>;
}

type SayKey = "sentences" | "twisters";
type LevelChoice = "All" | Level;

function PhraseGame({ kind, level, done, finish }: { kind: SayKey; level: LevelChoice } & GameProps) {
  const pool = useMemo(() => (kind === "sentences" ? SENTENCES : TWISTERS).filter((item) => level === "All" || item.level === level), [kind, level]);
  const [queue, setQueue] = useState<Phrase[]>(() => nextSession(pool, phraseId, done[kind]));
  const [index, setIndex] = useState(0);
  const item: Phrase | undefined = queue[index];
  if (!item) return <SetFinished onAgain={() => { setQueue(nextSession(pool, phraseId, done[kind])); setIndex(0); }} />;
  const next = () => { void Speech.stop(); setIndex(index + 1); };
  return <View style={styles.game}><Text style={styles.kicker}>{item.level.toUpperCase()} · {index + 1} OF {queue.length}</Text><Text style={styles.bigEmojiCenter}>{item.emoji}</Text><Text style={styles.phrase}>{item.text}</Text>{!!item.tip && <Text style={styles.gameHelp}>Tip: {item.tip}</Text>}
    <View style={styles.stack}><Button label="🔊 Hear it slowly" soft onPress={() => say(item.text)} /><Button label="I said it! ⭐" onPress={() => { finish(kind, phraseId(item)); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); next(); }} /><Button label="Skip this one" soft onPress={next} /></View>
  </View>;
}

function SayIt({ tablet, done, finish }: { tablet: boolean } & GameProps) {
  const [kind, setKind] = useState<SayKey>("sentences");
  const [level, setLevel] = useState<LevelChoice>("Easy");
  useEffect(() => () => { void Speech.stop(); }, []);

  return <ScrollView contentContainerStyle={contentStyle(tablet)}><Text style={styles.pageTitle}>Say It Aloud</Text><Text style={styles.pageSubtitle}>Listen first. Then say it in your own time.</Text>
    <Tabs items={[["sentences", "💬 Sentences"], ["twisters", "🌀 Tongue Twisters"]]} value={kind} onChange={setKind} />
    <View style={styles.levels}>{(["Easy", "Medium", "Hard", "All"] as LevelChoice[]).map((choice) => <Pressable key={choice} accessibilityRole="button" accessibilityState={{ selected: level === choice }} onPress={() => setLevel(choice)} style={[styles.level, level === choice && styles.levelActive]}><Text style={[styles.levelText, level === choice && styles.levelTextActive]}>{choice}</Text></Pressable>)}</View>
    <ProgressBar label={kind === "sentences" ? "Sentences" : "Tongue Twisters"} value={done[kind].length} total={kind === "sentences" ? SENTENCES.length : TWISTERS.length} />
    <PhraseGame key={`${kind}-${level}`} kind={kind} level={level} done={done} finish={finish} />
    <Note title="Parent note" text="Nothing is recorded here. A grown-up can listen and help decide when to tap “I said it!”. Slow and clear is better than fast." />
  </ScrollView>;
}

function Songs({ completed, tablet }: { completed: () => void; tablet: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const [finished, setFinished] = useState<number[]>([]);
  const song = active === null ? null : SONGS[active];
  const finish = () => {
    if (active === null) return;
    const firstCompletion = !finished.includes(active);
    if (firstCompletion) {
      setFinished((current) => [...current, active]);
      completed();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Alert.alert(firstCompletion ? "Song star earned!" : "Lovely practice!", firstCompletion ? "A star was saved on this device. Choose another Sing & Move routine whenever you are ready." : "You can enjoy this routine again anytime.");
    setActive(null);
  };

  return <ScrollView contentContainerStyle={contentStyle(tablet)}><Text style={styles.pageTitle}>Sing & Move</Text><Text style={styles.pageSubtitle}>Choose a guided routine. Follow the steps, then tap finished to save a song star.</Text><View style={styles.songProgress}><Text style={styles.songProgressText}>🎵 {finished.length} of {SONGS.length} routines completed</Text></View>
    <View style={[styles.songGrid, tablet && styles.tabletSongGrid]}>{SONGS.map((item, index) => <Pressable key={item.title} onPress={() => setActive(index)} style={[styles.song, tablet && styles.tabletSong, active === index && styles.songActive, finished.includes(index) && styles.songFinished]}><Text style={styles.songIcon}>{item.icon}</Text><View style={{ flex: 1 }}><Text style={styles.songTitle}>{item.title}</Text><Text style={styles.songBody}>{item.task}</Text>{finished.includes(index) && <Text style={styles.doneLabel}>✓ Star saved</Text>}</View><Text style={styles.arrow}>›</Text></Pressable>)}</View>
    {song && <View style={styles.complete}><Text style={styles.completeKicker}>NOW TRYING</Text><Text style={styles.completeTitle}>{song.icon} {song.title}</Text><Text style={styles.completeBody}>{song.task}</Text><View style={styles.steps}>{song.steps.map((step, index) => <View style={styles.step} key={step}><Text style={styles.stepNumber}>{index + 1}</Text><Text style={styles.stepText}>{step}</Text></View>)}</View><Button label={finished.includes(active ?? -1) ? "Practise this again" : "I finished this routine ⭐"} onPress={finish} /></View>}
    <Note title="How Sing & Move works" text="Each routine is an original, on-device speaking and movement prompt. A star is saved only when the child finishes the selected routine." />
  </ScrollView>;
}

function Lessons({ completed, tablet }: { completed: () => void; tablet: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const [finished, setFinished] = useState<number[]>([]);
  const lesson = active === null ? null : LESSONS[active];
  const finish = () => {
    if (active === null) return;
    const firstCompletion = !finished.includes(active);
    if (firstCompletion) {
      setFinished((items) => [...items, active]);
      completed();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Alert.alert(firstCompletion ? "Lesson star earned!" : "Lovely learning!", firstCompletion ? "A lesson star was saved on this device. Pick another adventure whenever you are ready." : "You can enjoy this lesson again anytime.");
    setActive(null);
  };

  return (
    <ScrollView contentContainerStyle={contentStyle(tablet)}>
      <Text style={styles.pageTitle}>New Lessons</Text>
      <Text style={styles.pageSubtitle}>Six small learning adventures for brave, growing voices.</Text>
      <View style={styles.songProgress}>
        <Text style={styles.songProgressText}>📘 {finished.length} of {LESSONS.length} lessons completed</Text>
      </View>
      <View style={[styles.songGrid, tablet && styles.tabletSongGrid]}>
        {LESSONS.map((item, index) => (
          <Pressable key={item.title} onPress={() => setActive(index)} style={[styles.song, tablet && styles.tabletSong, active === index && styles.songActive, finished.includes(index) && styles.songFinished]}>
            <Text style={styles.songIcon}>{item.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.songTitle}>{item.title}</Text>
              <Text style={styles.songBody}>{item.skill} · {item.task}</Text>
              {finished.includes(index) && <Text style={styles.doneLabel}>✓ Lesson star saved</Text>}
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}
      </View>
      {lesson && (
        <View style={styles.complete}>
          <Text style={styles.completeKicker}>{lesson.skill.toUpperCase()}</Text>
          <Text style={styles.completeTitle}>{lesson.icon} {lesson.title}</Text>
          <Text style={styles.completeBody}>{lesson.task}</Text>
          <View style={styles.steps}>
            {lesson.steps.map((item, index) => (
              <View style={styles.step} key={item}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
                <Text style={styles.stepText}>{item}</Text>
              </View>
            ))}
          </View>
          <Button label={finished.includes(active ?? -1) ? "Practise this lesson again" : "I finished this lesson ⭐"} onPress={finish} />
        </View>
      )}
      <Note title="How lessons work" text="Each lesson is an original on-device speaking and listening adventure. A lesson star is saved only after a child finishes the selected lesson." />
    </ScrollView>
  );
}

function Parent({ progress, reset, tablet }: { progress: Progress; reset: () => void; tablet: boolean }) {
  const [open, setOpen] = useState(false);
  const [wrong, setWrong] = useState(false);
  if (!open) return <ScrollView contentContainerStyle={contentStyle(tablet)}><Text style={styles.pageTitle}>For Parents</Text><Text style={styles.pageSubtitle}>A small grown-up check keeps settings away from little hands.</Text><View style={styles.gate}><Text style={styles.gateIcon}>🔐</Text><Text style={styles.gateTitle}>Grown-up check</Text><Text style={styles.gateBody}>What is 3 + 4?</Text><View style={styles.stack}>{[6, 7, 8].map((value) => <Button key={value} label={String(value)} soft onPress={() => { if (value === 7) { setOpen(true); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } else { setWrong(true); } }} />)}</View>{wrong && <Text style={styles.try}>That’s not it. Please try again.</Text>}</View></ScrollView>;
  return <ScrollView contentContainerStyle={contentStyle(tablet)}><Text style={styles.pageTitle}>Parent space</Text><Text style={styles.pageSubtitle}>Guest practice is stored locally on this device.</Text><View style={styles.summary}><Text style={styles.summaryTitle}>Guest progress</Text><Text style={styles.summaryText}>⭐ {progress.stars} stars · 🎤 {progress.practices} speaking practices · 🧩 {progress.games} game wins · 🎵 {progress.songs} sing-alongs · 📘 {progress.lessons} lessons</Text></View><View style={styles.stack}><Button label="Read Privacy Policy" soft onPress={() => void Linking.openURL(PRIVACY_URL)} /><Button label="Request account deletion" soft onPress={() => void Linking.openURL(DELETION_URL)} /><Button label="Clear this device’s guest progress" danger onPress={() => Alert.alert("Clear guest progress?", "This removes the stars, activity counts and finished exercises saved on this device.", [{ text: "Cancel", style: "cancel" }, { text: "Clear", style: "destructive", onPress: reset }])} /></View><Note title="Subscription note" text="Any future digital subscription in the Android app must use Google Play Billing. Stripe Checkout and donations are not shown in child-facing native screens." /></ScrollView>;
}

function Note({ title, text }: { title: string; text: string }) { return <View style={styles.note}><Text style={styles.noteTitle}>{title}</Text><Text style={styles.noteText}>{text}</Text></View>; }
function contentStyle(tablet: boolean) { return [styles.content, tablet && styles.tabletContent]; }

function AppShell() {
  const { width } = useWindowDimensions();
  const tablet = width >= 700;
  const [page, setPage] = useState<Page>("home");
  const [progress, setProgress] = useState<Progress>({ stars: 0, practices: 0, songs: 0, lessons: 0, games: 0 });
  useEffect(() => { void AsyncStorage.getItem(STORAGE).then((stored) => { if (stored) { const parsed = JSON.parse(stored) as Partial<Progress>; setProgress({ stars: parsed.stars ?? 0, practices: parsed.practices ?? 0, songs: parsed.songs ?? 0, lessons: parsed.lessons ?? 0, games: parsed.games ?? 0 }); } }); }, []);
  const [done, setDone] = useState<Done>(EMPTY_DONE);
  const [ready, setReady] = useState(false);
  useEffect(() => { void AsyncStorage.getItem(DONE_STORAGE).catch(() => null).then((stored) => { setDone(readDone(stored)); setReady(true); }); }, []);
  const saveDone = (next: Done) => { setDone(next); void AsyncStorage.setItem(DONE_STORAGE, JSON.stringify(next)); };
  const update = (fn: (current: Progress) => Progress) => setProgress((current) => { const next = fn(current); void AsyncStorage.setItem(STORAGE, JSON.stringify(next)); return next; });
  const body = useMemo(() => {
    const songCompleted = () => update((p) => ({ ...p, stars: p.stars + 1, songs: p.songs + 1 }));
    const finish = (key: DoneKey, id: string) => {
      if (!done[key].includes(id)) saveDone({ ...done, [key]: [...done[key], id] });
      update((p) => (key === "rhymes" || key === "pictures" ? { ...p, stars: p.stars + 1, games: p.games + 1 } : { ...p, stars: p.stars + 1, practices: p.practices + 1 }));
    };
    if (!ready) return null;
    if (page === "home") return <Home progress={progress} exercisesDone={done.rhymes.length + done.pictures.length + done.sentences.length + done.twisters.length} go={setPage} tablet={tablet} />;
    if (page === "voice") return <Voice tablet={tablet} completed={() => update((p) => ({ ...p, stars: p.stars + 1, practices: p.practices + 1 }))} />;
    if (page === "play") return <Play done={done} finish={finish} tablet={tablet} completed={() => update((p) => ({ ...p, stars: p.stars + 1, games: p.games + 1 }))} />;
    if (page === "sayit") return <SayIt tablet={tablet} done={done} finish={finish} />;
    if (page === "songs") return <Songs tablet={tablet} completed={songCompleted} />;
    if (page === "lessons") return <Lessons tablet={tablet} completed={() => update((p) => ({ ...p, stars: p.stars + 1, lessons: p.lessons + 1 }))} />;
    return <Parent tablet={tablet} progress={progress} reset={() => { saveDone(EMPTY_DONE); update(() => ({ stars: 0, practices: 0, songs: 0, lessons: 0, games: 0 })); }} />;
  }, [page, progress, tablet, done, ready]);

  return <SafeAreaView style={styles.app} edges={["top", "left", "right"]}><StatusBar style="dark" /><View style={[styles.body, tablet && styles.tabletBody]}>{body}</View><BottomNav page={page} onChange={setPage} tablet={tablet} /></SafeAreaView>;
}

export default function App() { return <SafeAreaProvider><AppShell /></SafeAreaProvider>; }

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#FFF9FD" }, body: { flex: 1, width: "100%" }, tabletBody: { alignSelf: "center", maxWidth: 980 }, content: { padding: 20, paddingBottom: 112, gap: 16, width: "100%" }, tabletContent: { alignSelf: "center", maxWidth: 900, paddingHorizontal: 32, paddingTop: 28, paddingBottom: 132 },
  hero: { borderRadius: 28, padding: 24, minHeight: 185, backgroundColor: "#7028C5", overflow: "hidden" }, tabletHero: { minHeight: 220, padding: 32 }, eyebrow: { color: "#F6D8FF", fontSize: 11, fontWeight: "800", letterSpacing: 1.1 }, heroTitle: { color: "#FFFFFF", fontSize: 36, fontWeight: "900", marginTop: 4 }, heroBody: { color: "#F5E8FF", fontSize: 15, lineHeight: 22, maxWidth: 280, marginTop: 5 }, heroFlower: { position: "absolute", right: 18, bottom: 12, fontSize: 52 },
  stats: { flexDirection: "row", gap: 9 }, tabletStats: { gap: 16 }, stat: { flex: 1, borderRadius: 16, padding: 12, backgroundColor: "#FFFFFF", elevation: 2 }, statValue: { color: "#442260", fontWeight: "900", fontSize: 14 }, statLabel: { color: "#806D8C", fontWeight: "700", fontSize: 11, marginTop: 4 },
  daily: { flexDirection: "row", alignItems: "center", borderRadius: 22, padding: 18, backgroundColor: "#FFF0B5", borderWidth: 1, borderColor: "#FFE18A" }, kicker: { color: "#956400", fontWeight: "900", fontSize: 10, letterSpacing: 1 }, dailyTitle: { color: "#422952", fontWeight: "900", fontSize: 18, marginTop: 4 }, copy: { color: "#6D5B76", fontSize: 12, lineHeight: 18, marginTop: 4 }, dailyStar: { fontSize: 37, marginLeft: 12 }, sectionTitle: { color: "#402052", fontSize: 21, fontWeight: "900", marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 11 }, tabletGrid: { gap: 16 }, adventure: { width: "48%", minHeight: 137, padding: 15, borderRadius: 21, justifyContent: "space-between" }, tabletAdventure: { width: "31%", minHeight: 180, padding: 18 }, adventureIcon: { fontSize: 31 }, adventureTitle: { color: "#3E2651", fontWeight: "900", fontSize: 16 }, adventureBody: { color: "#6C5B77", fontSize: 12, fontWeight: "600" },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 }, nav: { flexDirection: "row", paddingHorizontal: 7, paddingTop: 8, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: "#F0E4F4", width: "100%" }, tabletNav: { alignSelf: "center", maxWidth: 980, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderLeftWidth: 1, borderRightWidth: 1, borderColor: "#F0E4F4" }, navItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 6, minHeight: 48, borderRadius: 13 }, tabletNavItem: { minHeight: 56 }, navActive: { backgroundColor: "#F2E8FF" }, navIcon: { fontSize: 20 }, tabletNavIcon: { fontSize: 23 }, navLabel: { color: "#806D8C", fontSize: 10, fontWeight: "800", marginTop: 2 }, tabletNavLabel: { fontSize: 11 }, navLabelActive: { color: "#6626B1" },
  pageTitle: { color: "#402052", fontSize: 31, fontWeight: "900" }, pageSubtitle: { color: "#6D5B76", fontSize: 15, lineHeight: 21, marginTop: -8 }, spotlight: { alignItems: "center", borderRadius: 28, padding: 23, backgroundColor: "#FFFFFF", elevation: 3 }, bigEmoji: { fontSize: 67 }, bigWord: { color: "#492064", fontSize: 38, fontWeight: "900", marginTop: 8 }, tip: { color: "#775F82", fontSize: 14, textAlign: "center", marginTop: 6 }, stack: { alignSelf: "stretch", gap: 10, marginTop: 20 }, button: { alignItems: "center", borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18 }, buttonText: { fontSize: 15, fontWeight: "900" }, disabled: { opacity: 0.4 }, recording: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, padding: 11, backgroundColor: "#FFF0F3", borderRadius: 13 }, dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#D53157" }, recordingText: { color: "#9D2949", fontWeight: "800", fontSize: 12 },
  wordGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 }, tabletWordGrid: { gap: 14 }, word: { width: "31%", minHeight: 79, borderWidth: 1, borderColor: "#EDE0F2", borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" }, tabletWord: { width: "15%", minHeight: 100 }, wordActive: { backgroundColor: "#F1E5FF", borderColor: "#8B4ADD" }, wordEmoji: { fontSize: 27 }, wordLabel: { color: "#715A7A", fontWeight: "800", marginTop: 4 }, wordLabelActive: { color: "#6020A1" },
  note: { backgroundColor: "#EFF7FF", borderRadius: 18, padding: 15, borderWidth: 1, borderColor: "#D6EAFB" }, noteTitle: { color: "#255C86", fontWeight: "900", fontSize: 13 }, noteText: { color: "#4A6E88", fontSize: 12, lineHeight: 18, marginTop: 4 },
  activityTabs: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, activityTab: { width: "48%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8DDF0", borderRadius: 16, alignItems: "center", justifyContent: "center", padding: 13, minHeight: 52 }, activityTabActive: { backgroundColor: "#7028C5", borderColor: "#7028C5" }, activityTabText: { color: "#725C7A", fontWeight: "900", fontSize: 13, textAlign: "center" }, activityTabTextActive: { color: "#FFFFFF" }, game: { borderRadius: 27, padding: 23, backgroundColor: "#FFFFFF", elevation: 3 }, rhyme: { color: "#48205D", fontSize: 24, fontWeight: "900", textAlign: "center", marginVertical: 27 }, message: { backgroundColor: "#DDF9EB", padding: 16, borderRadius: 17, marginTop: 17, gap: 9 }, messageText: { color: "#187444", fontWeight: "900", textAlign: "center" },
  songProgress: { backgroundColor: "#F0E4FF", borderRadius: 15, padding: 13, alignItems: "center" }, songProgressText: { color: "#5B218E", fontWeight: "900" }, songGrid: { gap: 11 }, tabletSongGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14 }, song: { flexDirection: "row", alignItems: "center", gap: 14, padding: 17, backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#F0E4F4" }, tabletSong: { width: "48%", minHeight: 120 }, songActive: { borderColor: "#7028C5", backgroundColor: "#F7F0FF" }, songFinished: { borderColor: "#71BE91" }, songIcon: { fontSize: 35 }, songTitle: { color: "#4A285C", fontWeight: "900", fontSize: 17 }, songBody: { color: "#705D78", lineHeight: 18, fontSize: 12, marginTop: 3 }, doneLabel: { color: "#218A4B", fontWeight: "900", fontSize: 11, marginTop: 5 }, arrow: { color: "#7A35C2", fontSize: 31 }, complete: { alignItems: "center", backgroundColor: "#FFF0B5", borderRadius: 23, padding: 21, gap: 9 }, completeKicker: { color: "#956400", fontWeight: "900", fontSize: 10, letterSpacing: 1 }, completeTitle: { color: "#764700", fontSize: 21, fontWeight: "900", textAlign: "center" }, completeBody: { color: "#8B630A", textAlign: "center", fontSize: 13, lineHeight: 18 }, steps: { alignSelf: "stretch", gap: 8, marginVertical: 7 }, step: { flexDirection: "row", alignItems: "center", gap: 9, padding: 9, backgroundColor: "#FFF9D8", borderRadius: 12 }, stepNumber: { color: "#FFFFFF", backgroundColor: "#B77700", width: 22, height: 22, borderRadius: 11, textAlign: "center", paddingTop: 2, fontWeight: "900" }, stepText: { color: "#795111", flex: 1, fontWeight: "700", fontSize: 12 },
  barBox: { gap: 7 }, barRow: { flexDirection: "row", justifyContent: "space-between" }, barLabel: { color: "#5B218E", fontWeight: "800", fontSize: 13 }, barTrack: { height: 10, borderRadius: 5, backgroundColor: "#EADDF6", overflow: "hidden" }, barFill: { height: 10, borderRadius: 5, backgroundColor: "#2FA36B" },
  bigEmojiCenter: { fontSize: 58, textAlign: "center", marginTop: 12 }, pictureEmoji: { fontSize: 96, textAlign: "center", marginTop: 10 }, rhymeWord: { color: "#48205D", fontSize: 32, fontWeight: "900", textAlign: "center", marginTop: 4 }, gameHelp: { color: "#6D5B76", fontSize: 15, lineHeight: 21, textAlign: "center", marginTop: 8 }, phrase: { color: "#48205D", fontSize: 25, lineHeight: 34, fontWeight: "900", textAlign: "center", marginTop: 10 },
  levels: { flexDirection: "row", gap: 8 }, level: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8DDF0" }, levelActive: { backgroundColor: "#F0E4FF", borderColor: "#7028C5" }, levelText: { color: "#725C7A", fontWeight: "800", fontSize: 14 }, levelTextActive: { color: "#5B218E" },
  gate: { backgroundColor: "#FFFFFF", padding: 28, borderRadius: 27, alignItems: "center", gap: 10, elevation: 2 }, gateIcon: { fontSize: 47 }, gateTitle: { color: "#48205D", fontSize: 22, fontWeight: "900" }, gateBody: { color: "#715C79", fontSize: 16 }, try: { color: "#8B5D02", fontWeight: "700", textAlign: "center", fontSize: 14, lineHeight: 20, marginTop: 14 }, summary: { borderRadius: 20, backgroundColor: "#E9D8FF", padding: 18 }, summaryTitle: { color: "#512079", fontWeight: "900", fontSize: 17 }, summaryText: { color: "#684D77", fontSize: 13, lineHeight: 19, marginTop: 5 },
});
