/**
 * Exercises hub page (/exercises)
 * Shows four exercise types: Rhyming Pairs, Sentence Repetition, Tongue Twisters, Picture Naming.
 * Each exercise type is fully self-contained in this file.
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { PronunciationButton } from "@/components/PronunciationButton";
import { getLoginUrl } from "@/const";
import { completeDailyChallenge, dailyChallengeForDate, dailyChallengeIsComplete, readDailyChallengeState, saveDailyChallengeState } from "@/data/dailyChallenge";
import { getActiveChild, readLocalPracticeState, type LocalChildProfile } from "@/lib/localPractice";
import { trackEvent } from "@/lib/analytics";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "wouter";

// ── Types ─────────────────────────────────────────────────────────────────────
type ExerciseType = "hub" | "rhyming" | "sentences" | "twisters" | "pictures";
type DifficultyLevel = "Easy" | "Medium" | "Hard";
export type DifficultyRecommendation = { level: DifficultyLevel; ageLabel: string; rationale: string };

/**
 * Gives parents a gentle starting point from the profile's broad age band.
 * This is not a developmental assessment: parents can override it at any time.
 */
export function recommendedDifficultyForAgeBand(ageBand: LocalChildProfile["ageBand"]): DifficultyRecommendation {
  const recommendations: Record<LocalChildProfile["ageBand"], DifficultyRecommendation> = {
    "under-3": { level: "Easy", ageLabel: "under 3", rationale: "Start with short, playful activities and plenty of repetition." },
    "3-4": { level: "Easy", ageLabel: "ages 3–4", rationale: "Start with familiar words and simple prompts." },
    "5-6": { level: "Medium", ageLabel: "ages 5–6", rationale: "Try a mix of familiar practice and a little extra challenge." },
    "7-8": { level: "Medium", ageLabel: "ages 7–8", rationale: "Build confidence with medium activities, then adjust as needed." },
    "9-plus": { level: "Hard", ageLabel: "ages 9+", rationale: "Try longer or more complex prompts when the child is comfortable." },
  };
  return recommendations[ageBand];
}
const EXERCISE_PROGRESS_KEYS = ["rhyming", "sentences", "twisters", "pictures"] as const;
type ExerciseProgressKey = (typeof EXERCISE_PROGRESS_KEYS)[number];
const GUEST_EXERCISE_PROGRESS_KEY = "speechbuddy_guest_exercise_completions";
const EXERCISE_SESSION_ITEMS = 5;

// ── Rhyming Pairs data ────────────────────────────────────────────────────────
const RHYMING_ROUNDS: { word: string; emoji: string; choices: { word: string; emoji: string; correct: boolean }[] }[] = [
  {
    word: "cat", emoji: "🐱",
    choices: [
      { word: "hat", emoji: "🎩", correct: true },
      { word: "dog", emoji: "🐶", correct: false },
      { word: "sun", emoji: "☀️", correct: false },
      { word: "mat", emoji: "🪣", correct: true },
    ],
  },
  {
    word: "ball", emoji: "⚽",
    choices: [
      { word: "wall", emoji: "🧱", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "tall", emoji: "🏗️", correct: true },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "bee", emoji: "🐝",
    choices: [
      { word: "tree", emoji: "🌳", correct: true },
      { word: "cat", emoji: "🐱", correct: false },
      { word: "sea", emoji: "🌊", correct: true },
      { word: "hat", emoji: "🎩", correct: false },
    ],
  },
  {
    word: "cake", emoji: "🎂",
    choices: [
      { word: "lake", emoji: "🏞️", correct: true },
      { word: "dog", emoji: "🐶", correct: false },
      { word: "make", emoji: "🔨", correct: true },
      { word: "bus", emoji: "🚌", correct: false },
    ],
  },
  {
    word: "star", emoji: "⭐",
    choices: [
      { word: "car", emoji: "🚗", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "jar", emoji: "🫙", correct: true },
      { word: "sun", emoji: "☀️", correct: false },
    ],
  },
  {
    word: "king", emoji: "👑",
    choices: [
      { word: "ring", emoji: "💍", correct: true },
      { word: "ball", emoji: "⚽", correct: false },
      { word: "sing", emoji: "🎤", correct: true },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "frog", emoji: "🐸",
    choices: [
      { word: "dog", emoji: "🐶", correct: true },
      { word: "log", emoji: "🪵", correct: true },
      { word: "bee", emoji: "🐝", correct: false },
      { word: "sun", emoji: "☀️", correct: false },
    ],
  },
  {
    word: "boat", emoji: "⛵",
    choices: [
      { word: "goat", emoji: "🐐", correct: true },
      { word: "coat", emoji: "🧥", correct: true },
      { word: "fish", emoji: "🐟", correct: false },
      { word: "tree", emoji: "🌳", correct: false },
    ],
  },
  {
    word: "moon", emoji: "🌙",
    choices: [
      { word: "spoon", emoji: "🥄", correct: true },
      { word: "balloon", emoji: "🎈", correct: true },
      { word: "cat", emoji: "🐱", correct: false },
      { word: "hat", emoji: "🎩", correct: false },
    ],
  },
  {
    word: "duck", emoji: "🦆",
    choices: [
      { word: "truck", emoji: "🚚", correct: true },
      { word: "luck", emoji: "🍀", correct: true },
      { word: "star", emoji: "⭐", correct: false },
      { word: "bee", emoji: "🐝", correct: false },
    ],
  },
  {
    word: "light", emoji: "💡",
    choices: [
      { word: "kite", emoji: "🪁", correct: true },
      { word: "night", emoji: "🌃", correct: true },
      { word: "frog", emoji: "🐸", correct: false },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "pear", emoji: "🍐",
    choices: [
      { word: "bear", emoji: "🐻", correct: true },
      { word: "chair", emoji: "🪑", correct: true },
      { word: "sun", emoji: "☀️", correct: false },
      { word: "fish", emoji: "🐟", correct: false },
    ],
  },
  {
    word: "tree", emoji: "🌳",
    choices: [
      { word: "bee", emoji: "🐝", correct: true },
      { word: "free", emoji: "🕊️", correct: true },
      { word: "cat", emoji: "🐱", correct: false },
      { word: "moon", emoji: "🌙", correct: false },
    ],
  },
  {
    word: "house", emoji: "🏠",
    choices: [
      { word: "mouse", emoji: "🐭", correct: true },
      { word: "blouse", emoji: "👚", correct: true },
      { word: "car", emoji: "🚗", correct: false },
      { word: "fish", emoji: "🐟", correct: false },
    ],
  },
  {
    word: "rain", emoji: "🌧️",
    choices: [
      { word: "train", emoji: "🚂", correct: true },
      { word: "chain", emoji: "⛓️", correct: true },
      { word: "cake", emoji: "🎂", correct: false },
      { word: "sun", emoji: "☀️", correct: false },
    ],
  },
  {
    word: "bed", emoji: "🛏️",
    choices: [
      { word: "red", emoji: "🔴", correct: true },
      { word: "bread", emoji: "🍞", correct: true },
      { word: "ball", emoji: "⚽", correct: false },
      { word: "goat", emoji: "🐐", correct: false },
    ],
  },
  {
    word: "night", emoji: "🌃",
    choices: [
      { word: "right", emoji: "👍", correct: true },
      { word: "kite", emoji: "🪁", correct: true },
      { word: "dog", emoji: "🐶", correct: false },
      { word: "cup", emoji: "☕", correct: false },
    ],
  },
  {
    word: "day", emoji: "🌞",
    choices: [
      { word: "play", emoji: "🎮", correct: true },
      { word: "say", emoji: "💬", correct: true },
      { word: "night", emoji: "🌙", correct: false },
      { word: "tree", emoji: "🌳", correct: false },
    ],
  },
  { word: "pig", emoji: "🐷", choices: [{ word: "wig", emoji: "👩‍🦱", correct: true }, { word: "fig", emoji: "🫒", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "cat", emoji: "🐱", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "box", emoji: "📦", correct: true }, { word: "socks", emoji: "🧦", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "goat", emoji: "🐐", choices: [{ word: "boat", emoji: "⛵", correct: true }, { word: "float", emoji: "🛟", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "shoe", emoji: "👟", choices: [{ word: "blue", emoji: "🔵", correct: true }, { word: "glue", emoji: "🧴", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "door", emoji: "🚪", choices: [{ word: "floor", emoji: "🪵", correct: true }, { word: "four", emoji: "4️⃣", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "train", emoji: "🚂", choices: [{ word: "brain", emoji: "🧠", correct: true }, { word: "plane", emoji: "✈️", correct: true }, { word: "cup", emoji: "☕", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "chair", emoji: "🪑", choices: [{ word: "bear", emoji: "🐻", correct: true }, { word: "hair", emoji: "💇", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "moon", emoji: "🌙", correct: false }] },
  { word: "bell", emoji: "🔔", choices: [{ word: "shell", emoji: "🐚", correct: true }, { word: "smell", emoji: "👃", correct: true }, { word: "star", emoji: "⭐", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "rocks", emoji: "🪨", correct: true }, { word: "socks", emoji: "🧦", correct: true }, { word: "bee", emoji: "🐝", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "rain", emoji: "🌧️", choices: [{ word: "plane", emoji: "✈️", correct: true }, { word: "main", emoji: "🗺️", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "cake", emoji: "🎂", choices: [{ word: "snake", emoji: "🐍", correct: true }, { word: "lake", emoji: "🏞️", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "bus", emoji: "🚌", correct: false }] },
  { word: "sand", emoji: "🏖️", choices: [{ word: "hand", emoji: "✋", correct: true }, { word: "band", emoji: "🎺", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "star", emoji: "⭐", correct: false }] },
  { word: "sock", emoji: "🧦", choices: [{ word: "rock", emoji: "🪨", correct: true }, { word: "clock", emoji: "⏰", correct: true }, { word: "bee", emoji: "🐝", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "goose", emoji: "🪿", choices: [{ word: "moose", emoji: "🫎", correct: true }, { word: "juice", emoji: "🧃", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "ball", emoji: "⚽", correct: false }] },
  { word: "park", emoji: "🏞️", choices: [{ word: "dark", emoji: "🌑", correct: true }, { word: "shark", emoji: "🦈", correct: true }, { word: "cake", emoji: "🎂", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "snail", emoji: "🐌", choices: [{ word: "mail", emoji: "📬", correct: true }, { word: "tail", emoji: "🐒", correct: true }, { word: "dog", emoji: "🐶", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "crown", emoji: "👑", choices: [{ word: "down", emoji: "⬇️", correct: true }, { word: "town", emoji: "🏘️", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "kite", emoji: "🪁", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "blocks", emoji: "🧱", correct: true }, { word: "locks", emoji: "🔒", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "bell", emoji: "🔔", choices: [{ word: "tell", emoji: "💬", correct: true }, { word: "well", emoji: "🪣", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "cat", emoji: "🐱", correct: false }] },
  { word: "mouse", emoji: "🐭", choices: [{ word: "house", emoji: "🏠", correct: true }, { word: "blouse", emoji: "👚", correct: true }, { word: "star", emoji: "⭐", correct: false }, { word: "bee", emoji: "🐝", correct: false }] },
  { word: "ring", emoji: "💍", choices: [{ word: "king", emoji: "👑", correct: true }, { word: "wing", emoji: "🪽", correct: true }, { word: "cake", emoji: "🎂", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "goat", emoji: "🐐", choices: [{ word: "float", emoji: "🛟", correct: true }, { word: "coat", emoji: "🧥", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "bed", emoji: "🛏️", choices: [{ word: "sled", emoji: "🛷", correct: true }, { word: "thread", emoji: "🧵", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "light", emoji: "💡", choices: [{ word: "bright", emoji: "✨", correct: true }, { word: "flight", emoji: "🛫", correct: true }, { word: "cup", emoji: "☕", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "star", emoji: "⭐", choices: [{ word: "far", emoji: "🔭", correct: true }, { word: "guitar", emoji: "🎸", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "hill", emoji: "⛰️", choices: [{ word: "mill", emoji: "🏭", correct: true }, { word: "still", emoji: "🧍", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "bee", emoji: "🐝", correct: false }] },
  { word: "bell", emoji: "🔔", choices: [{ word: "well", emoji: "🪣", correct: true }, { word: "shell", emoji: "🐚", correct: true }, { word: "kite", emoji: "🪁", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "boat", emoji: "⛵", choices: [{ word: "coat", emoji: "🧥", correct: true }, { word: "goat", emoji: "🐐", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "book", emoji: "📖", choices: [{ word: "look", emoji: "👀", correct: true }, { word: "hook", emoji: "🪝", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "ball", emoji: "⚽", correct: false }] },
  { word: "star", emoji: "⭐", choices: [{ word: "car", emoji: "🚗", correct: true }, { word: "jar", emoji: "🫙", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "bee", emoji: "🐝", choices: [{ word: "tree", emoji: "🌳", correct: true }, { word: "knee", emoji: "🦵", correct: true }, { word: "cup", emoji: "☕", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "cake", emoji: "🎂", choices: [{ word: "lake", emoji: "🏞️", correct: true }, { word: "make", emoji: "🛠️", correct: true }, { word: "shoe", emoji: "👟", correct: false }, { word: "bird", emoji: "🐦", correct: false }] },
  { word: "fish", emoji: "🐟", choices: [{ word: "dish", emoji: "🍽️", correct: true }, { word: "wish", emoji: "🌠", correct: true }, { word: "bear", emoji: "🐻", correct: false }, { word: "bus", emoji: "🚌", correct: false }] },
  { word: "moon", emoji: "🌙", choices: [{ word: "spoon", emoji: "🥄", correct: true }, { word: "balloon", emoji: "🎈", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "green", emoji: "🟢", correct: false }] },
  { word: "play", emoji: "🎮", choices: [{ word: "day", emoji: "🌞", correct: true }, { word: "gray", emoji: "🩶", correct: true }, { word: "night", emoji: "🌃", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "rain", emoji: "🌧️", choices: [{ word: "train", emoji: "🚆", correct: true }, { word: "brain", emoji: "🧠", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "cake", emoji: "🎂", choices: [{ word: "snake", emoji: "🐍", correct: true }, { word: "rake", emoji: "🧹", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "bus", emoji: "🚌", correct: false }] },
  { word: "chair", emoji: "🪑", choices: [{ word: "bear", emoji: "🐻", correct: true }, { word: "hair", emoji: "💇", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "star", emoji: "⭐", correct: false }] },
  { word: "log", emoji: "🪵", choices: [{ word: "dog", emoji: "🐶", correct: true }, { word: "frog", emoji: "🐸", correct: true }, { word: "kite", emoji: "🪁", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "snow", emoji: "❄️", choices: [{ word: "go", emoji: "🏃", correct: true }, { word: "grow", emoji: "🌱", correct: true }, { word: "rain", emoji: "🌧️", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "map", emoji: "🗺️", choices: [{ word: "cap", emoji: "🧢", correct: true }, { word: "tap", emoji: "🚰", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "bell", emoji: "🔔", choices: [{ word: "shell", emoji: "🐚", correct: true }, { word: "well", emoji: "🪣", correct: true }, { word: "kite", emoji: "🪁", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "cake", emoji: "🎂", choices: [{ word: "rake", emoji: "🧹", correct: true }, { word: "snake", emoji: "🐍", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "bus", emoji: "🚌", correct: false }] },
  { word: "mouse", emoji: "🐭", choices: [{ word: "house", emoji: "🏠", correct: true }, { word: "blouse", emoji: "👚", correct: true }, { word: "star", emoji: "⭐", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "train", emoji: "🚂", choices: [{ word: "rain", emoji: "🌧️", correct: true }, { word: "chain", emoji: "⛓️", correct: true }, { word: "cup", emoji: "☕", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "seed", emoji: "🌱", choices: [{ word: "need", emoji: "🙋", correct: true }, { word: "feed", emoji: "🍽️", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "cap", emoji: "🧢", choices: [{ word: "map", emoji: "🗺️", correct: true }, { word: "nap", emoji: "😴", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "pan", emoji: "🍳", choices: [{ word: "van", emoji: "🚐", correct: true }, { word: "fan", emoji: "🌀", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "can", emoji: "🥫", choices: [{ word: "man", emoji: "🧑", correct: true }, { word: "ran", emoji: "🏃", correct: true }, { word: "shoe", emoji: "👟", correct: false }, { word: "bird", emoji: "🐦", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "box", emoji: "📦", correct: true }, { word: "socks", emoji: "🧦", correct: true }, { word: "rain", emoji: "🌧️", correct: false }, { word: "bee", emoji: "🐝", correct: false }] },
  { word: "hen", emoji: "🐔", choices: [{ word: "pen", emoji: "🖊️", correct: true }, { word: "ten", emoji: "🔟", correct: true }, { word: "dog", emoji: "🐶", correct: false }, { word: "star", emoji: "⭐", correct: false }] },
  { word: "pig", emoji: "🐷", choices: [{ word: "wig", emoji: "👩‍🦱", correct: true }, { word: "twig", emoji: "🌿", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "ram", emoji: "🐏", choices: [{ word: "jam", emoji: "🍓", correct: true }, { word: "ham", emoji: "🍖", correct: true }, { word: "kite", emoji: "🪁", correct: false }, { word: "moon", emoji: "🌙", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "socks", emoji: "🧦", correct: true }, { word: "rocks", emoji: "🪨", correct: true }, { word: "cake", emoji: "🎂", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "bug", emoji: "🐞", choices: [{ word: "hug", emoji: "🤗", correct: true }, { word: "mug", emoji: "☕", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "jet", emoji: "✈️", choices: [{ word: "pet", emoji: "🐾", correct: true }, { word: "wet", emoji: "💧", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "box", emoji: "📦", correct: true }, { word: "ox", emoji: "🐂", correct: true }, { word: "bee", emoji: "🐝", correct: false }, { word: "moon", emoji: "🌙", correct: false }] },
  { word: "sled", emoji: "🛷", choices: [{ word: "red", emoji: "🔴", correct: true }, { word: "bread", emoji: "🍞", correct: true }, { word: "goat", emoji: "🐐", correct: false }, { word: "star", emoji: "⭐", correct: false }] },
  { word: "boat", emoji: "⛵", choices: [{ word: "float", emoji: "🛟", correct: true }, { word: "goat", emoji: "🐐", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "bear", emoji: "🐻", choices: [{ word: "chair", emoji: "🪑", correct: true }, { word: "hair", emoji: "💇", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "park", emoji: "🏞️", choices: [{ word: "shark", emoji: "🦈", correct: true }, { word: "mark", emoji: "✏️", correct: true }, { word: "bee", emoji: "🐝", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "hill", emoji: "⛰️", choices: [{ word: "pill", emoji: "💊", correct: true }, { word: "chill", emoji: "🥶", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "rain", emoji: "🌧️", choices: [{ word: "train", emoji: "🚂", correct: true }, { word: "brain", emoji: "🧠", correct: true }, { word: "dog", emoji: "🐶", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "sheep", emoji: "🐑", choices: [{ word: "jeep", emoji: "🚙", correct: true }, { word: "sleep", emoji: "😴", correct: true }, { word: "star", emoji: "⭐", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "goose", emoji: "🪿", choices: [{ word: "moose", emoji: "🫎", correct: true }, { word: "juice", emoji: "🧃", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "ball", emoji: "⚽", correct: false }] },
  { word: "snail", emoji: "🐌", choices: [{ word: "trail", emoji: "🥾", correct: true }, { word: "tail", emoji: "🐒", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "dog", emoji: "🐶", correct: false }] },
  { word: "crown", emoji: "👑", choices: [{ word: "town", emoji: "🏘️", correct: true }, { word: "brown", emoji: "🟤", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "kite", emoji: "🪁", correct: false }] },
  { word: "light", emoji: "💡", choices: [{ word: "bright", emoji: "✨", correct: true }, { word: "flight", emoji: "🛫", correct: true }, { word: "frog", emoji: "🐸", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "day", emoji: "🌞", choices: [{ word: "play", emoji: "🎮", correct: true }, { word: "way", emoji: "🛣️", correct: true }, { word: "night", emoji: "🌙", correct: false }, { word: "tree", emoji: "🌳", correct: false }] },
  { word: "toy", emoji: "🧸", choices: [{ word: "boy", emoji: "👦", correct: true }, { word: "joy", emoji: "😁", correct: true }, { word: "rain", emoji: "🌧️", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "rain", emoji: "🌧️", choices: [{ word: "train", emoji: "🚆", correct: true }, { word: "plane", emoji: "✈️", correct: true }, { word: "sun", emoji: "☀️", correct: false }, { word: "bee", emoji: "🐝", correct: false }] },
  { word: "moon", emoji: "🌙", choices: [{ word: "spoon", emoji: "🥄", correct: true }, { word: "tune", emoji: "🎵", correct: true }, { word: "cat", emoji: "🐱", correct: false }, { word: "hat", emoji: "🎩", correct: false }] },
  { word: "star", emoji: "⭐", choices: [{ word: "car", emoji: "🚗", correct: true }, { word: "far", emoji: "🔭", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "book", emoji: "📖", choices: [{ word: "look", emoji: "👀", correct: true }, { word: "hook", emoji: "🪝", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "ball", emoji: "⚽", correct: false }] },
  { word: "bell", emoji: "🔔", choices: [{ word: "tell", emoji: "💬", correct: true }, { word: "well", emoji: "🪣", correct: true }, { word: "boat", emoji: "⛵", correct: false }, { word: "cat", emoji: "🐱", correct: false }] },
  { word: "seed", emoji: "🌱", choices: [{ word: "need", emoji: "🙋", correct: true }, { word: "feed", emoji: "🍽️", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "map", emoji: "🗺️", choices: [{ word: "cap", emoji: "🧢", correct: true }, { word: "nap", emoji: "😴", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "fish", emoji: "🐟", correct: false }] },
  { word: "pan", emoji: "🍳", choices: [{ word: "van", emoji: "🚐", correct: true }, { word: "fan", emoji: "🌀", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "bug", emoji: "🐞", choices: [{ word: "hug", emoji: "🤗", correct: true }, { word: "mug", emoji: "☕", correct: true }, { word: "ball", emoji: "⚽", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
  { word: "sled", emoji: "🛷", choices: [{ word: "red", emoji: "🔴", correct: true }, { word: "bread", emoji: "🍞", correct: true }, { word: "goat", emoji: "🐐", correct: false }, { word: "star", emoji: "⭐", correct: false }] },
  { word: "toy", emoji: "🧸", choices: [{ word: "boy", emoji: "👦", correct: true }, { word: "joy", emoji: "😁", correct: true }, { word: "rain", emoji: "🌧️", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "jam", emoji: "🍓", choices: [{ word: "ham", emoji: "🍖", correct: true }, { word: "lamb", emoji: "🐑", correct: true }, { word: "book", emoji: "📖", correct: false }, { word: "sun", emoji: "☀️", correct: false }] },
  { word: "night", emoji: "🌙", choices: [{ word: "kite", emoji: "🪁", correct: true }, { word: "light", emoji: "💡", correct: true }, { word: "fish", emoji: "🐟", correct: false }, { word: "cup", emoji: "☕", correct: false }] },
  { word: "train", emoji: "🚆", choices: [{ word: "plane", emoji: "✈️", correct: true }, { word: "rain", emoji: "🌧️", correct: true }, { word: "tree", emoji: "🌳", correct: false }, { word: "cake", emoji: "🎂", correct: false }] },
  { word: "goat", emoji: "🐐", choices: [{ word: "boat", emoji: "⛵", correct: true }, { word: "coat", emoji: "🧥", correct: true }, { word: "moon", emoji: "🌙", correct: false }, { word: "bee", emoji: "🐝", correct: false }] },
  { word: "fox", emoji: "🦊", choices: [{ word: "box", emoji: "📦", correct: true }, { word: "socks", emoji: "🧦", correct: true }, { word: "star", emoji: "⭐", correct: false }, { word: "rain", emoji: "🌧️", correct: false }] },
];

// ── Sentence Repetition data ──────────────────────────────────────────────────
const SENTENCES: { sentence: string; emoji: string; level: "Easy" | "Medium" | "Hard"; audioCue?: string }[] = [
  { sentence: "The cat sat on the mat.", emoji: "🐱", level: "Easy" },
  { sentence: "I like to eat red apples.", emoji: "🍎", level: "Easy" },
  { sentence: "The big dog runs fast.", emoji: "🐶", level: "Easy" },
  { sentence: "She has a blue ball.", emoji: "⚽", level: "Easy" },
  { sentence: "The sun is hot today.", emoji: "☀️", level: "Easy" },
  { sentence: "My little fish swims in the bowl.", emoji: "🐟", level: "Medium" },
  { sentence: "The yellow butterfly flew over the garden.", emoji: "🦋", level: "Medium" },
  { sentence: "We played in the park after school.", emoji: "🏫", level: "Medium" },
  { sentence: "She found a shiny purple shell on the beach.", emoji: "🐚", level: "Medium" },
  { sentence: "The rabbit hopped quickly through the green grass.", emoji: "🐰", level: "Medium" },
  { sentence: "The astronaut floated slowly through outer space.", emoji: "👨‍🚀", level: "Hard" },
  { sentence: "She carefully placed the chocolate strawberries on the tray.", emoji: "🍓", level: "Hard" },
  { sentence: "The helicopter landed on the rooftop of the tall building.", emoji: "🚁", level: "Hard" },
  { sentence: "My little brother loves to eat spaghetti with meatballs.", emoji: "🍝", level: "Hard" },
  { sentence: "The thunderstorm knocked down the old oak tree in the garden.", emoji: "⛈️", level: "Hard" },
  { sentence: "I can wash my hands before lunch.", emoji: "🧼", level: "Easy" },
  { sentence: "Please pass the blue cup.", emoji: "🥤", level: "Easy" },
  { sentence: "We see a bright star tonight.", emoji: "⭐", level: "Easy" },
  { sentence: "The friendly teacher reads a story to the class.", emoji: "👩‍🏫", level: "Medium" },
  { sentence: "My noisy train goes around the track.", emoji: "🚂", level: "Medium" },
  { sentence: "We packed a picnic for the sunny park.", emoji: "🧺", level: "Medium" },
  { sentence: "The curious dinosaur carefully carried a purple umbrella.", emoji: "🦕", level: "Hard" },
  { sentence: "Our family planted strawberries beside the garden fence.", emoji: "🍓", level: "Hard" },
  { sentence: "The cheerful firefighter drove the red engine quickly.", emoji: "🚒", level: "Hard" },
  { sentence: "The puppy is sleeping in its cozy bed.", emoji: "🐕", level: "Easy" },
  { sentence: "I found three shells beside the water.", emoji: "🐚", level: "Medium" },
  { sentence: "The little bird built a nest in the tree.", emoji: "🪺", level: "Medium" },
  { sentence: "Our family made a colorful picture together.", emoji: "🎨", level: "Medium" },
  { sentence: "The adventurous children followed the map to the treasure.", emoji: "🗺️", level: "Hard" },
  { sentence: "After the rain, a bright rainbow appeared above the playground.", emoji: "🌈", level: "Hard" },
  { sentence: "The happy puppy chased a yellow ball.", emoji: "🐶", level: "Easy" },
  { sentence: "I see a green frog by the pond.", emoji: "🐸", level: "Easy" },
  { sentence: "Dad opened the big blue door.", emoji: "🚪", level: "Easy" },
  { sentence: "The baby bird is in the nest.", emoji: "🐣", level: "Easy" },
  { sentence: "We made toast for breakfast.", emoji: "🍞", level: "Easy" },
  { sentence: "The red kite flies high in the sky.", emoji: "🪁", level: "Medium" },
  { sentence: "My friend brought a basket to the picnic.", emoji: "🧺", level: "Medium" },
  { sentence: "The small boat sailed across the lake.", emoji: "⛵", level: "Medium" },
  { sentence: "We planted a sunflower beside the fence.", emoji: "🌻", level: "Medium" },
  { sentence: "The friendly farmer fed the chickens.", emoji: "👩‍🌾", level: "Medium" },
  { sentence: "The busy baker decorated a cake with strawberries.", emoji: "🎂", level: "Hard" },
  { sentence: "A family of penguins marched across the snowy beach.", emoji: "🐧", level: "Hard" },
  { sentence: "The careful explorer packed a compass and a warm jacket.", emoji: "🧭", level: "Hard" },
  { sentence: "The little robot carried the books back to the library.", emoji: "🤖", level: "Hard" },
  { sentence: "Our class worked together to build a cardboard castle.", emoji: "🏰", level: "Hard" },
  { sentence: "The kitten curled up beside the warm blanket.", emoji: "🐱", level: "Easy" },
  { sentence: "I put my shoes beside the door.", emoji: "👟", level: "Easy" },
  { sentence: "The train stops at the yellow station.", emoji: "🚂", level: "Easy" },
  { sentence: "We shared a bowl of fresh fruit.", emoji: "🍇", level: "Easy" },
  { sentence: "My teacher drew a funny picture.", emoji: "👩‍🏫", level: "Easy" },
  { sentence: "The children carried lanterns through the garden.", emoji: "🏮", level: "Medium" },
  { sentence: "The clever squirrel hid an acorn under the tree.", emoji: "🐿️", level: "Medium" },
  { sentence: "We listened to music while we cleaned the room.", emoji: "🎶", level: "Medium" },
  { sentence: "The brave firefighter helped the kitten climb down safely.", emoji: "🚒", level: "Hard" },
  { sentence: "Before bedtime, we read a book about a magical moon voyage.", emoji: "📖", level: "Hard" },
  { sentence: "The puppy waits by the front door.", emoji: "🐶", level: "Easy" },
  { sentence: "I can zip my red jacket.", emoji: "🧥", level: "Easy" },
  { sentence: "The blue bird sings in the tree.", emoji: "🐦", level: "Easy" },
  { sentence: "We found a shiny coin on the path.", emoji: "🪙", level: "Medium" },
  { sentence: "Grandma baked warm cookies for everyone.", emoji: "🍪", level: "Medium" },
  { sentence: "The yellow bus stopped beside the school.", emoji: "🚌", level: "Medium" },
  { sentence: "The gentle dolphin leaped beside our little boat.", emoji: "🐬", level: "Hard" },
  { sentence: "Our team built a tall tower from colorful blocks.", emoji: "🧱", level: "Hard" },
  { sentence: "The sleepy bear searched for honey near the river.", emoji: "🐻", level: "Hard" },
  { sentence: "After dinner, we washed the dishes and put them away.", emoji: "🍽️", level: "Hard" },
  { sentence: "The small rabbit sits beside the garden.", emoji: "🐰", level: "Easy" },
  { sentence: "I hear music from the bright yellow drum.", emoji: "🥁", level: "Medium" },
  { sentence: "We carried warm soup carefully to the table.", emoji: "🍲", level: "Medium" },
  { sentence: "The playful puppy brought a slipper from the hallway.", emoji: "🐕", level: "Hard" },
  { sentence: "Before the picnic, our family packed fruit and water.", emoji: "🧺", level: "Hard" },
  { sentence: "The puppy found my blue sock.", emoji: "🐶", level: "Easy", audioCue: "Listen once, then repeat at your own pace." },
  { sentence: "I can help put the toys away.", emoji: "🧸", level: "Easy", audioCue: "Listen for the short pauses between the words." },
  { sentence: "The bright kite danced above the park.", emoji: "🪁", level: "Medium", audioCue: "Listen for the clear ending in bright and kite." },
  { sentence: "We made a cozy blanket fort together.", emoji: "🏕️", level: "Medium", audioCue: "Listen slowly for each word in blanket fort." },
  { sentence: "The curious fox followed footprints through the snowy forest.", emoji: "🦊", level: "Hard", audioCue: "Listen in small chunks, then join the sentence together." },
  { sentence: "The red fox ran past the log.", emoji: "🦊", level: "Easy" },
  { sentence: "I see a little bird.", emoji: "🐦", level: "Easy" },
  { sentence: "Put the cup on the table.", emoji: "☕", level: "Easy" },
  { sentence: "The green frog can jump.", emoji: "🐸", level: "Easy" },
  { sentence: "We play with a red car.", emoji: "🚗", level: "Easy" },
  { sentence: "The puppy likes its soft bed.", emoji: "🐶", level: "Easy" },
  { sentence: "I found a yellow leaf.", emoji: "🍂", level: "Easy" },
  { sentence: "The bird sings in the tree.", emoji: "🐦", level: "Easy" },
  { sentence: "Please bring me the blue book.", emoji: "📘", level: "Easy" },
  { sentence: "My socks are by the door.", emoji: "🧦", level: "Easy" },
  { sentence: "The little duck swims in the pond.", emoji: "🦆", level: "Medium" },
  { sentence: "We picked ripe apples from the tree.", emoji: "🍎", level: "Medium" },
  { sentence: "The cheerful clown juggled three balls.", emoji: "🤡", level: "Medium" },
  { sentence: "A tiny snail crossed the garden path.", emoji: "🐌", level: "Medium" },
  { sentence: "The blue train waited at the station.", emoji: "🚆", level: "Medium" },
  { sentence: "My sister built a tower with blocks.", emoji: "🧱", level: "Medium" },
  { sentence: "The hungry bear found honey near the tree.", emoji: "🐻", level: "Medium" },
  { sentence: "We carried a basket to the picnic.", emoji: "🧺", level: "Medium" },
  { sentence: "The bright moon shone over our house.", emoji: "🌙", level: "Medium" },
  { sentence: "Grandpa read a funny story after dinner.", emoji: "📖", level: "Medium" },
  { sentence: "The careful child watered every flower in the garden.", emoji: "🌷", level: "Hard" },
  { sentence: "Our friendly neighbor brought warm muffins for everyone.", emoji: "🧁", level: "Hard" },
  { sentence: "The adventurous hikers followed a trail beside the river.", emoji: "🥾", level: "Hard" },
  { sentence: "The colorful parrot copied the sound of the doorbell.", emoji: "🦜", level: "Hard" },
  { sentence: "Before school, I packed my notebook and crayons.", emoji: "🎒", level: "Hard" },
  { sentence: "The busy farmer gathered carrots from the garden.", emoji: "🥕", level: "Hard" },
  { sentence: "A gentle dolphin jumped beside the sailing boat.", emoji: "🐬", level: "Hard" },
  { sentence: "The children worked together to decorate the classroom.", emoji: "🎨", level: "Hard" },
  { sentence: "After the storm, sunlight sparkled on the wet sidewalk.", emoji: "🌦️", level: "Hard" },
  { sentence: "The curious astronaut carefully examined a strange blue planet.", emoji: "👨‍🚀", level: "Hard" },
  { sentence: "The red fox ran past the log.", emoji: "🦊", level: "Easy" },
  { sentence: "I see a little bird.", emoji: "🐦", level: "Easy" },
  { sentence: "The little duck swims in the pond.", emoji: "🦆", level: "Medium" },
  { sentence: "We picked ripe apples from the tree.", emoji: "🍎", level: "Medium" },
  { sentence: "The careful child watered every flower in the garden.", emoji: "🌷", level: "Hard" },
  { sentence: "The bus is waiting at the stop.", emoji: "🚌", level: "Easy" },
  { sentence: "I put my book in the bag.", emoji: "🎒", level: "Easy" },
  { sentence: "The yellow scooter rolled past the gate.", emoji: "🛴", level: "Medium" },
  { sentence: "We chose a warm bowl of soup for lunch.", emoji: "🍲", level: "Medium" },
  { sentence: "At bedtime, the child listened quietly to a story about the moon.", emoji: "🌙", level: "Hard" },
];

// ── Tongue Twisters data ──────────────────────────────────────────────────────
const TWISTERS: { text: string; emoji: string; tip: string; level: "Easy" | "Medium" | "Hard"; audioCue?: string }[] = [
  { text: "She sells seashells by the seashore.", emoji: "🐚", tip: "Focus on the 'sh' and 's' sounds.", level: "Easy" },
  { text: "Red lorry, yellow lorry.", emoji: "🚛", tip: "Say it slowly first, then speed up!", level: "Easy" },
  { text: "Big black bugs bleed blue blood.", emoji: "🐛", tip: "Watch the 'bl' blend each time.", level: "Easy" },
  { text: "How much wood would a woodchuck chuck?", emoji: "🪵", tip: "Stress the 'w' and 'ch' sounds.", level: "Medium" },
  { text: "Peter Piper picked a peck of pickled peppers.", emoji: "🌶️", tip: "Keep the 'p' sounds crisp and clear.", level: "Medium" },
  { text: "Fuzzy Wuzzy was a bear. Fuzzy Wuzzy had no hair.", emoji: "🐻", tip: "The 'w' and 'z' sounds are the tricky part.", level: "Medium" },
  { text: "Six slippery snails slid slowly seaward.", emoji: "🐌", tip: "Slow down on every 's' sound.", level: "Hard" },
  { text: "Unique New York, unique New York, you know you need unique New York.", emoji: "🗽", tip: "The 'ny' blend is the challenge here.", level: "Hard" },
  { text: "The thirty-three thieves thought that they thrilled the throne throughout Thursday.", emoji: "👑", tip: "Practice the 'th' sound carefully.", level: "Hard" },
  { text: "Tiny turtles take turns.", emoji: "🐢", tip: "Tap the /t/ sound at the start of each word.", level: "Easy" },
  { text: "Busy bees buzz by blue bells.", emoji: "🐝", tip: "Keep your lips together for each /b/ sound.", level: "Easy" },
  { text: "Silly snakes slither slowly through the sand.", emoji: "🐍", tip: "Let the /s/ sound flow slowly and smoothly.", level: "Medium" },
  { text: "Happy hippos hop home.", emoji: "🦛", tip: "Use a soft puff of air for the /h/ sound.", level: "Medium" },
  { text: "Brave brown bears bring bright blue berries.", emoji: "🐻", tip: "Make each /br/ blend clear before moving on.", level: "Hard" },
  { text: "Three friendly frogs threw tiny green threads.", emoji: "🐸", tip: "Take your time with the /th/ and /fr/ sounds.", level: "Hard" },
  { text: "Mimi makes many muffins.", emoji: "🧁", tip: "Keep the /m/ sound gentle and steady.", level: "Easy" },
  { text: "Ten tiny toes tap together.", emoji: "🦶", tip: "Tap each /t/ sound slowly.", level: "Easy" },
  { text: "Clever clowns clap and climb.", emoji: "🤡", tip: "Say the /cl/ blend one part at a time.", level: "Medium" },
  { text: "Seven silver stars shine softly.", emoji: "⭐", tip: "Keep the /s/ sound smooth, not rushed.", level: "Medium" },
  { text: "Green grapes grow along the garden gate.", emoji: "🍇", tip: "Practice the /gr/ blend slowly before speeding up.", level: "Hard" },
  { text: "Penny packs purple pencils.", emoji: "✏️", tip: "Pop the /p/ sound gently at the start of each word.", level: "Easy" },
  { text: "Cory carries colorful cups.", emoji: "🥤", tip: "Keep the /k/ sound crisp and clear.", level: "Easy" },
  { text: "Lily likes lemon lollipops.", emoji: "🍭", tip: "Lift your tongue for the /l/ sound.", level: "Easy" },
  { text: "Molly makes many moon muffins.", emoji: "🧁", tip: "Close your lips gently for every /m/ sound.", level: "Easy" },
  { text: "Tommy takes tiny trains.", emoji: "🚂", tip: "Tap the /t/ sound without rushing.", level: "Easy" },
  { text: "Nina needs nine new notebooks.", emoji: "📓", tip: "Keep the /n/ sound steady through the phrase.", level: "Easy" },
  { text: "Five funny fish flip and flop.", emoji: "🐟", tip: "Use the /f/ sound with a soft stream of air.", level: "Medium" },
  { text: "Wendy washes white windows.", emoji: "🪟", tip: "Round your lips for the /w/ sound.", level: "Medium" },
  { text: "Gary gives green grapes.", emoji: "🍇", tip: "Blend /g/ smoothly into the next word.", level: "Medium" },
  { text: "Larry rides a little red rocket.", emoji: "🚀", tip: "Stretch the /r/ sound gently and slowly.", level: "Medium" },
  { text: "Chloe chooses cherry cheese.", emoji: "🧀", tip: "Start each /ch/ sound with a quiet stop.", level: "Medium" },
  { text: "Jessie jumps over juicy jellybeans.", emoji: "🍬", tip: "Keep the /j/ sound light and bouncy.", level: "Medium" },
  { text: "Bright blue birds bring berries.", emoji: "🐦", tip: "Say the /br/ and /bl/ blends in small parts.", level: "Hard" },
  { text: "Tricky trains travel through three tunnels.", emoji: "🚆", tip: "Slow down for the /tr/ and /th/ sounds.", level: "Hard" },
  { text: "Grace grows green grass in the garden.", emoji: "🌱", tip: "Hold the /gr/ blend together, then pause.", level: "Hard" },
  { text: "Seven shiny shells shimmer in the sun.", emoji: "🐚", tip: "Keep the /sh/ sound smooth and quiet.", level: "Hard" },
  { text: "Chris carries crunchy carrots carefully.", emoji: "🥕", tip: "Use a clear /cr/ blend at a comfortable pace.", level: "Hard" },
  { text: "Three thick threads twist together.", emoji: "🧵", tip: "Place the /th/ sound gently between your teeth.", level: "Hard" },
  { text: "Brown bears bake blueberry bread.", emoji: "🐻", tip: "Practice each /br/ blend before joining the words.", level: "Hard" },
  { text: "Quiet queens quickly question the quail.", emoji: "👑", tip: "Say the /kw/ blend as one smooth start.", level: "Hard" },
  { text: "Fresh fruit freezes in the freezer.", emoji: "🍓", tip: "Keep the /fr/ blend clear and relaxed.", level: "Hard" },
  { text: "Sandy sailors sing silly sea songs.", emoji: "⛵", tip: "Alternate the /s/ sounds without speeding up.", level: "Medium" },
  { text: "Bobby bounces bright beach balls.", emoji: "🏖️", tip: "Close your lips fully for each /b/ sound.", level: "Medium" },
  { text: "Tara takes two tiny turns.", emoji: "🔄", tip: "Tap each /t/ sound and leave a little space.", level: "Easy" },
  { text: "Zoe zips a zigzag zipper.", emoji: "🤐", tip: "Let the /z/ sound buzz gently.", level: "Medium" },
  { text: "Daisy dances down the driveway.", emoji: "💃", tip: "Keep each /d/ sound light and clear.", level: "Easy" },
  { text: "Funny frogs find fresh flowers.", emoji: "🐸", tip: "Begin each /f/ sound with a gentle stream of air.", level: "Easy" },
  { text: "Little lambs like leafy lettuce.", emoji: "🐑", tip: "Lift your tongue gently for each /l/ sound.", level: "Easy" },
  { text: "Sam sings seven silly songs.", emoji: "🎵", tip: "Keep the /s/ sound smooth and steady.", level: "Medium" },
  { text: "Wiggly worms wiggle with Wendy.", emoji: "🪱", tip: "Round your lips for the /w/ sound.", level: "Medium" },
  { text: "Kind kittens carefully carry cotton.", emoji: "🐱", tip: "Make the /k/ sound crisp at the start.", level: "Medium" },
  { text: "Three thirsty thunderclouds thunder together.", emoji: "⛈️", tip: "Take your time with each /th/ sound.", level: "Hard" },
  { text: "Purple parrots practice perfect phrases.", emoji: "🦜", tip: "Pause between the /pr/ blends, then join them.", level: "Hard" },
  { text: "Friendly foxes fix five floppy flags.", emoji: "🦊", tip: "Keep the /fl/ blend clear and relaxed.", level: "Hard" },
  { text: "Rory races round red roads.", emoji: "🏎️", tip: "Stretch the /r/ sound gently and keep a steady pace.", level: "Hard" },
  { text: "Bouncy blue balls bounce brightly.", emoji: "🔵", tip: "Keep the /b/ sound crisp and let each word bounce.", level: "Easy" },
  { text: "Mia makes mango muffins.", emoji: "🧁", tip: "Close your lips gently for each /m/ sound.", level: "Easy" },
  { text: "Nora notices nine noisy nests.", emoji: "🪺", tip: "Keep the /n/ sound steady and unhurried.", level: "Medium" },
  { text: "Charlie chops cheerful cherry chips.", emoji: "🍒", tip: "Start each /ch/ sound with a small, clear stop.", level: "Medium" },
  { text: "Great green dragons glide through glittering grass.", emoji: "🐉", tip: "Take small pauses between the /gr/ blends.", level: "Hard" },
  { text: "Benny bakes big banana buns.", emoji: "🍌", tip: "Keep each /b/ sound gentle and clear.", level: "Easy", audioCue: "Listen for the repeated b sound, then copy it slowly." },
  { text: "Tilly tells two tiny tales.", emoji: "📚", tip: "Tap the /t/ sound and leave a little space.", level: "Easy", audioCue: "Listen for each t sound before trying the phrase." },
  { text: "Merry monkeys munch many mangoes.", emoji: "🐒", tip: "Close your lips gently for each /m/ sound.", level: "Medium", audioCue: "Listen for the gentle m sound at the start of each word." },
  { text: "Sally sees seven sunny seashells.", emoji: "🐚", tip: "Keep the /s/ sound smooth without rushing.", level: "Medium", audioCue: "Listen once, then repeat the s sounds in small groups." },
  { text: "Crisp crackers crackle while clever crabs crawl.", emoji: "🦀", tip: "Practise the /cr/ blend slowly before joining the words.", level: "Hard", audioCue: "Listen to the cr blend in short chunks before speeding up." },
  { text: "Silly seals sing six songs.", emoji: "🦭", tip: "Keep each /s/ sound smooth and steady.", level: "Easy" },
  { text: "Blue birds bob by the barn.", emoji: "🐦", tip: "Make the /b/ sound clear and gentle.", level: "Easy" },
  { text: "Little lions lick lollipops.", emoji: "🦁", tip: "Lift your tongue for each /l/ sound.", level: "Easy" },
  { text: "Molly mixes mini muffins.", emoji: "🧁", tip: "Close your lips gently for /m/.", level: "Easy" },
  { text: "Tiny tigers tap two tubs.", emoji: "🐯", tip: "Tap each /t/ without rushing.", level: "Easy" },
  { text: "Happy hamsters hop home.", emoji: "🐹", tip: "Use a soft puff of air for /h/.", level: "Easy" },
  { text: "Cathy carries colorful cups.", emoji: "🥤", tip: "Keep the /k/ sound crisp.", level: "Easy" },
  { text: "Nina names nine new nests.", emoji: "🪺", tip: "Keep the /n/ sound steady.", level: "Easy" },
  { text: "Daring dogs dig deep ditches.", emoji: "🐕", tip: "Make each /d/ sound light and clear.", level: "Easy" },
  { text: "Wally wears warm wool.", emoji: "🧶", tip: "Round your lips for /w/.", level: "Easy" },
  { text: "Sandy sings beside seven swans.", emoji: "🦢", tip: "Flow through the /s/ sounds slowly.", level: "Medium" },
  { text: "Fuzzy ferrets find fresh food.", emoji: "🦦", tip: "Use a gentle stream of air for /f/.", level: "Medium" },
  { text: "Kiki kicks colorful kites.", emoji: "🪁", tip: "Keep the /k/ sound sharp and clear.", level: "Medium" },
  { text: "Lola loves lemon lollipops.", emoji: "🍭", tip: "Lift your tongue for each /l/.", level: "Medium" },
  { text: "Merry mice munch many meals.", emoji: "🐭", tip: "Keep the /m/ sound gentle.", level: "Medium" },
  { text: "Wendy whistles while walking west.", emoji: "🚶", tip: "Round your lips for the /w/ sound.", level: "Medium" },
  { text: "Jolly jellyfish jog justly.", emoji: "🪼", tip: "Keep the /j/ sound light.", level: "Medium" },
  { text: "Chubby chicks chase cheese.", emoji: "🐥", tip: "Start each /ch/ with a clear stop.", level: "Medium" },
  { text: "Tara ties two tiny tags.", emoji: "🏷️", tip: "Tap each /t/ and pause between words.", level: "Medium" },
  { text: "Zippy zebras zigzag zealously.", emoji: "🦓", tip: "Let the /z/ sound buzz gently.", level: "Medium" },
  { text: "Grace grabs green garden gloves.", emoji: "🧤", tip: "Hold the /gr/ blend together.", level: "Hard" },
  { text: "Tricky travelers trek through trees.", emoji: "🥾", tip: "Slow down for the /tr/ blend.", level: "Hard" },
  { text: "Brave brothers bring bright brushes.", emoji: "🖌️", tip: "Practise each /br/ blend in small parts.", level: "Hard" },
  { text: "Three thirsty thinkers thank Thursday.", emoji: "📅", tip: "Take your time with each /th/ sound.", level: "Hard" },
  { text: "Crisp crackers crackle and crumble.", emoji: "🍘", tip: "Keep the /cr/ blend clear.", level: "Hard" },
  { text: "Purple penguins pack perfect presents.", emoji: "🐧", tip: "Pause between the /pr/ blends.", level: "Hard" },
  { text: "Friendly frogs fling fresh flowers.", emoji: "🐸", tip: "Keep the /fr/ blend relaxed.", level: "Hard" },
  { text: "Rory rolls round red rocks.", emoji: "🪨", tip: "Stretch the /r/ sound gently.", level: "Hard" },
  { text: "Quiet queens quickly quilt squares.", emoji: "👑", tip: "Say /kw/ as one smooth start.", level: "Hard" },
  { text: "Shiny shells shimmer beside the shore.", emoji: "🐚", tip: "Keep the /sh/ sound smooth.", level: "Hard" },
  { text: "Silly seals sing six songs.", emoji: "🦭", tip: "Keep each /s/ sound smooth and steady.", level: "Easy" },
  { text: "Blue birds bob by the barn.", emoji: "🐦", tip: "Make the /b/ sound clear and gentle.", level: "Easy" },
  { text: "Sandy sings beside seven swans.", emoji: "🦢", tip: "Flow through the /s/ sounds slowly.", level: "Medium" },
  { text: "Grace grabs green garden gloves.", emoji: "🧤", tip: "Hold the /gr/ blend together.", level: "Hard" },
  { text: "Rory rolls round red rocks.", emoji: "🪨", tip: "Stretch the /r/ sound gently.", level: "Hard" },
  { text: "Bobby brings blue blocks.", emoji: "🧱", tip: "Close your lips gently for each /b/ sound.", level: "Easy" },
  { text: "Lulu likes little lights.", emoji: "💡", tip: "Lift your tongue gently for each /l/ sound.", level: "Easy" },
  { text: "Maya makes many merry meals.", emoji: "🍽️", tip: "Keep the /m/ sound gentle and steady.", level: "Medium" },
  { text: "Terry turns the tiny train.", emoji: "🚂", tip: "Tap each /t/ sound and leave a little space.", level: "Medium" },
  { text: "Three brave friends crossed the frosty bridge.", emoji: "🌉", tip: "Take your time with the /th/ and /br/ blends.", level: "Hard" },
];

// ── Picture Naming data ───────────────────────────────────────────────────────
const PICTURES: { word: string; emoji: string; hint: string; category: string }[] = [
  { word: "elephant", emoji: "🐘", hint: "A big grey animal with a long trunk", category: "Animals" },
  { word: "butterfly", emoji: "🦋", hint: "A colourful insect with beautiful wings", category: "Animals" },
  { word: "strawberry", emoji: "🍓", hint: "A small red fruit with tiny seeds", category: "Food" },
  { word: "helicopter", emoji: "🚁", hint: "A flying machine with spinning blades", category: "Transport" },
  { word: "rainbow", emoji: "🌈", hint: "Colourful arc in the sky after rain", category: "Nature" },
  { word: "umbrella", emoji: "☂️", hint: "You open this when it rains", category: "Clothes" },
  { word: "caterpillar", emoji: "🐛", hint: "A wriggly creature that becomes a butterfly", category: "Animals" },
  { word: "watermelon", emoji: "🍉", hint: "A big green fruit that's red inside", category: "Food" },
  { word: "ambulance", emoji: "🚑", hint: "A vehicle that helps sick people fast", category: "Transport" },
  { word: "astronaut", emoji: "👨‍🚀", hint: "A person who travels to outer space", category: "People" },
  { word: "thermometer", emoji: "🌡️", hint: "A tool that measures temperature", category: "School" },
  { word: "trampoline", emoji: "🤸", hint: "A bouncy thing you jump on for fun", category: "Toys" },
  { word: "giraffe", emoji: "🦒", hint: "A tall animal with a very long neck", category: "Animals" },
  { word: "penguin", emoji: "🐧", hint: "A black and white bird that likes cold places", category: "Animals" },
  { word: "broccoli", emoji: "🥦", hint: "A small green vegetable that looks like a tree", category: "Food" },
  { word: "avocado", emoji: "🥑", hint: "A green fruit with a big round stone", category: "Food" },
  { word: "fire engine", emoji: "🚒", hint: "A big red vehicle that helps put out fires", category: "Transport" },
  { word: "sailboat", emoji: "⛵", hint: "A boat that uses wind in a tall sail", category: "Transport" },
  { word: "volcano", emoji: "🌋", hint: "A mountain that can burst with hot lava", category: "Nature" },
  { word: "snowflake", emoji: "❄️", hint: "A tiny icy shape that falls in winter", category: "Nature" },
  { word: "refrigerator", emoji: "🧊", hint: "A cold kitchen machine that keeps food fresh", category: "Home" },
  { word: "backpack", emoji: "🎒", hint: "A bag you carry on your back for school", category: "School" },
  { word: "binoculars", emoji: "🔭", hint: "A tool that helps you see far away", category: "Toys" },
  { word: "shoulder", emoji: "🧍", hint: "The body part between your neck and arm", category: "Body Parts" },
  { word: "turtle", emoji: "🐢", hint: "A small animal with a shell that moves slowly", category: "Animals" },
  { word: "rabbit", emoji: "🐰", hint: "A hopping animal with long ears", category: "Animals" },
  { word: "pancake", emoji: "🥞", hint: "A round breakfast food with syrup", category: "Food" },
  { word: "sandwich", emoji: "🥪", hint: "Food made with filling between two slices of bread", category: "Food" },
  { word: "bicycle", emoji: "🚲", hint: "A two-wheeled vehicle you pedal", category: "Transport" },
  { word: "castle", emoji: "🏰", hint: "A large building where a king or queen might live", category: "Places" },
  { word: "toothbrush", emoji: "🪥", hint: "A tool used to clean your teeth", category: "Home" },
  { word: "scissors", emoji: "✂️", hint: "A tool used to cut paper", category: "School" },
  { word: "lion", emoji: "🦁", hint: "A big cat with a fluffy mane", category: "Animals" },
  { word: "dolphin", emoji: "🐬", hint: "A clever sea animal that jumps", category: "Animals" },
  { word: "monkey", emoji: "🐒", hint: "An animal that likes to swing and climb", category: "Animals" },
  { word: "zebra", emoji: "🦓", hint: "A horse-like animal with black and white stripes", category: "Animals" },
  { word: "owl", emoji: "🦉", hint: "A bird that is awake at night", category: "Animals" },
  { word: "whale", emoji: "🐋", hint: "A huge animal that lives in the ocean", category: "Animals" },
  { word: "bus", emoji: "🚌", hint: "A large vehicle that carries many people", category: "Transport" },
  { word: "tractor", emoji: "🚜", hint: "A strong farm vehicle with big wheels", category: "Transport" },
  { word: "rocket", emoji: "🚀", hint: "A vehicle that flies into space", category: "Transport" },
  { word: "submarine", emoji: "🛳️", hint: "A boat that travels under the water", category: "Transport" },
  { word: "scooter", emoji: "🛴", hint: "A small vehicle you push with one foot", category: "Transport" },
  { word: "taxi", emoji: "🚕", hint: "A car that takes people around town", category: "Transport" },
  { word: "banana", emoji: "🍌", hint: "A long yellow fruit you peel", category: "Food" },
  { word: "carrot", emoji: "🥕", hint: "An orange vegetable that grows underground", category: "Food" },
  { word: "pizza", emoji: "🍕", hint: "A round meal with cheese and toppings", category: "Food" },
  { word: "orange", emoji: "🍊", hint: "A round fruit with a bright peel", category: "Food" },
  { word: "popcorn", emoji: "🍿", hint: "A crunchy snack that pops when heated", category: "Food" },
  { word: "ice cream", emoji: "🍦", hint: "A cold sweet treat in a cone", category: "Food" },
  { word: "pillow", emoji: "🛏️", hint: "A soft cushion for your head", category: "Home" },
  { word: "lamp", emoji: "🛋️", hint: "A light that helps you see indoors", category: "Home" },
  { word: "spoon", emoji: "🥄", hint: "A tool used for eating soup", category: "Home" },
  { word: "glue", emoji: "🧴", hint: "A sticky supply used to join things", category: "School" },
  { word: "crayon", emoji: "🖍️", hint: "A colorful stick used for drawing", category: "School" },
  { word: "swing", emoji: "🛝", hint: "A playground seat that moves back and forth", category: "Playground" },
  { word: "kite", emoji: "🪁", hint: "A toy that flies on a string in the wind", category: "Playground" },
  { word: "panda", emoji: "🐼", hint: "A black and white animal that loves bamboo", category: "Animals" },
  { word: "parrot", emoji: "🦜", hint: "A colorful bird that can copy sounds", category: "Animals" },
  { word: "train", emoji: "🚆", hint: "A long vehicle that travels on rails", category: "Transport" },
  { word: "scooter", emoji: "🛴", hint: "A small ride with two wheels and a handlebar", category: "Transport" },
  { word: "muffin", emoji: "🧁", hint: "A small baked treat with a round top", category: "Food" },
  { word: "noodles", emoji: "🍜", hint: "Long soft strips served in a bowl", category: "Food" },
  { word: "blanket", emoji: "🛌", hint: "A warm cover for your bed", category: "Home" },
  { word: "notebook", emoji: "📓", hint: "A book with pages for writing and drawing", category: "School" },
  { word: "slide", emoji: "🛝", hint: "A playground ramp you can glide down", category: "Playground" },
  { word: "seesaw", emoji: "⚖️", hint: "A playground board that goes up and down", category: "Playground" },
  { word: "koala", emoji: "🐨", hint: "A sleepy animal that climbs eucalyptus trees", category: "Animals" },
  { word: "canoe", emoji: "🛶", hint: "A small boat moved with a paddle", category: "Transport" },
  { word: "cucumber", emoji: "🥒", hint: "A long, cool green vegetable", category: "Food" },
  { word: "doorbell", emoji: "🔔", hint: "A button that makes a sound at the front door", category: "Home" },
  { word: "globe", emoji: "🌍", hint: "A round model that shows the world", category: "School" },
  { word: "octopus", emoji: "🐙", hint: "A sea animal with eight arms", category: "Animals" },
  { word: "wagon", emoji: "🛒", hint: "A small vehicle you can pull or push", category: "Transport" },
  { word: "pineapple", emoji: "🍍", hint: "A spiky fruit with sweet yellow fruit inside", category: "Food" },
  { word: "toothpaste", emoji: "🦷", hint: "A paste used with a toothbrush", category: "Home" },
  { word: "paintbrush", emoji: "🖌️", hint: "A tool used to spread paint", category: "School" },
  { word: "rabbit", emoji: "🐇", hint: "A hopping animal with long ears", category: "Animals" },
  { word: "tiger", emoji: "🐯", hint: "A big striped cat", category: "Animals" },
  { word: "bear", emoji: "🐻", hint: "A large furry animal", category: "Animals" },
  { word: "penguin", emoji: "🐧", hint: "A waddling bird from cold places", category: "Animals" },
  { word: "seal", emoji: "🦭", hint: "A sea animal that claps and swims", category: "Animals" },
  { word: "flamingo", emoji: "🦩", hint: "A tall pink bird that stands on one leg", category: "Animals" },
  { word: "squirrel", emoji: "🐿️", hint: "A small animal that hides acorns", category: "Animals" },
  { word: "dinosaur", emoji: "🦕", hint: "An animal from long ago", category: "Animals" },
  { word: "jellyfish", emoji: "🪼", hint: "A floating sea animal with soft tentacles", category: "Animals" },
  { word: "chicken", emoji: "🐔", hint: "A farm bird that lays eggs", category: "Animals" },
  { word: "van", emoji: "🚐", hint: "A vehicle with room for many people", category: "Transport" },
  { word: "motorcycle", emoji: "🏍️", hint: "A two-wheeled vehicle with a motor", category: "Transport" },
  { word: "skateboard", emoji: "🛹", hint: "A board you ride with wheels", category: "Transport" },
  { word: "sleigh", emoji: "🛷", hint: "A vehicle that slides on snow", category: "Transport" },
  { word: "hot air balloon", emoji: "🎈", hint: "A basket that floats high in the sky", category: "Transport" },
  { word: "ferry", emoji: "⛴️", hint: "A boat that carries people across water", category: "Transport" },
  { word: "tram", emoji: "🚋", hint: "A city vehicle that runs on tracks", category: "Transport" },
  { word: "kayak", emoji: "🛶", hint: "A small boat moved with a paddle", category: "Transport" },
  { word: "wheelbarrow", emoji: "🛒", hint: "A small cart pushed by one person", category: "Transport" },
  { word: "fire truck", emoji: "🚒", hint: "A red vehicle that helps firefighters", category: "Transport" },
  { word: "grapes", emoji: "🍇", hint: "Small round fruit that grows in bunches", category: "Food" },
  { word: "peach", emoji: "🍑", hint: "A soft fuzzy fruit with a stone", category: "Food" },
  { word: "corn", emoji: "🌽", hint: "Yellow kernels grow on a cob", category: "Food" },
  { word: "cherries", emoji: "🍒", hint: "Small red fruit with a stem", category: "Food" },
  { word: "pretzel", emoji: "🥨", hint: "A salty twisted snack", category: "Food" },
  { word: "cheese", emoji: "🧀", hint: "A yellow food made from milk", category: "Food" },
  { word: "soup", emoji: "🍲", hint: "A warm meal in a bowl", category: "Food" },
  { word: "pasta", emoji: "🍝", hint: "Soft noodles served with sauce", category: "Food" },
  { word: "blueberry", emoji: "🫐", hint: "A small round blue fruit", category: "Food" },
  { word: "cookie", emoji: "🍪", hint: "A small sweet baked treat", category: "Food" },
  { word: "rabbit", emoji: "🐇", hint: "A hopping animal with long ears", category: "Animals" },
  { word: "van", emoji: "🚐", hint: "A vehicle with room for many people", category: "Transport" },
  { word: "peach", emoji: "🍑", hint: "A soft fuzzy fruit with a stone", category: "Food" },
  { word: "pillow", emoji: "🛏️", hint: "A soft cushion for your head", category: "Home" },
  { word: "paintbrush", emoji: "🖌️", hint: "A tool used to spread paint", category: "School" },
  { word: "helicopter", emoji: "🚁", hint: "A flying vehicle with spinning blades", category: "Transport" },
  { word: "ambulance", emoji: "🚑", hint: "A vehicle that helps people get medical care", category: "Transport" },
  { word: "airplane", emoji: "✈️", hint: "A vehicle that flies people through the sky", category: "Transport" },
  { word: "bulldozer", emoji: "🚜", hint: "A strong vehicle that pushes earth and rocks", category: "Transport" },
  { word: "yogurt", emoji: "🥣", hint: "A cool, creamy food often eaten with fruit", category: "Food" },
  { word: "watermelon", emoji: "🍉", hint: "A big juicy fruit with a green rind", category: "Food" },
  { word: "toast", emoji: "🍞", hint: "Warm, crispy bread for breakfast", category: "Food" },
  { word: "strawberry", emoji: "🍓", hint: "A small red fruit with tiny seeds", category: "Food" },
  { word: "pencil", emoji: "✏️", hint: "A school tool used for writing and drawing", category: "School" },
  { word: "ruler", emoji: "📏", hint: "A school tool used to measure straight lines", category: "School" },
  { word: "eraser", emoji: "🧽", hint: "A school tool that rubs away pencil marks", category: "School" },
  { word: "lunchbox", emoji: "🍱", hint: "A box that carries food to school", category: "School" },
  { word: "pajamas", emoji: "🧸", hint: "Soft clothes worn for bedtime", category: "Bedtime" },
  { word: "teddy bear", emoji: "🧸", hint: "A cuddly friend for bedtime", category: "Bedtime" },
  { word: "nightlight", emoji: "🌙", hint: "A small light that glows at bedtime", category: "Bedtime" },
  { word: "storybook", emoji: "📖", hint: "A book a grown-up can read at bedtime", category: "Bedtime" },
  { word: "school bus", emoji: "🚌", hint: "A bus that takes children to school", category: "Transport" },
  { word: "pear", emoji: "🍐", hint: "A sweet fruit with a round bottom", category: "Food" },
  { word: "marker", emoji: "🖊️", hint: "A bright pen used for drawing and writing", category: "School" },
  { word: "sleep mask", emoji: "😴", hint: "A soft cover that helps block out light", category: "Bedtime" },
  { word: "alarm clock", emoji: "⏰", hint: "A clock that can wake you up in the morning", category: "Bedtime" },
];

const PICTURE_CATEGORIES = ["All", ...Array.from(new Set(PICTURES.map((picture) => picture.category)))] as const;
const PICTURE_CATEGORY_LABELS: Record<string, string> = { Transport: "Vehicles" };
export const DAILY_PRACTICE_PREFERENCES_STORAGE_KEY = "speechbuddy_daily_practice_preferences_v1";

export type DailyPracticePreferences = {
  difficulty: "all" | DifficultyLevel;
  interest: "All" | string;
};

export const DEFAULT_DAILY_PRACTICE_PREFERENCES: DailyPracticePreferences = { difficulty: "all", interest: "All" };

export function readDailyPracticePreferences(scope = "guest"): DailyPracticePreferences {
  if (typeof window === "undefined") return DEFAULT_DAILY_PRACTICE_PREFERENCES;
  try {
    const saved = JSON.parse(window.localStorage.getItem(`${DAILY_PRACTICE_PREFERENCES_STORAGE_KEY}:${scope}`) ?? "null") as Partial<DailyPracticePreferences> | null;
    const difficulty = saved?.difficulty === "Easy" || saved?.difficulty === "Medium" || saved?.difficulty === "Hard" ? saved.difficulty : "all";
    const interest = saved?.interest === "All" || (typeof saved?.interest === "string" && PICTURE_CATEGORIES.includes(saved.interest as typeof PICTURE_CATEGORIES[number])) ? saved.interest as DailyPracticePreferences["interest"] : "All";
    return { difficulty, interest };
  } catch {
    return DEFAULT_DAILY_PRACTICE_PREFERENCES;
  }
}

export function saveDailyPracticePreferences(preferences: DailyPracticePreferences, scope = "guest") {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${DAILY_PRACTICE_PREFERENCES_STORAGE_KEY}:${scope}`, JSON.stringify(preferences));
}

export type DailyExerciseSuggestion = {
  id: string;
  category: ExerciseProgressKey;
  categoryLabel: string;
  title: string;
  prompt: string;
  emoji: string;
};

export function dailyExerciseSetForDate(date = new Date(), preferences: DailyPracticePreferences = DEFAULT_DAILY_PRACTICE_PREFERENCES): DailyExerciseSuggestion[] {
  const dateKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}:${preferences.difficulty}:${preferences.interest}`;
  let seed = Array.from(dateKey).reduce((total, character) => ((total * 31) + character.charCodeAt(0)) >>> 0, 7);
  const nextIndex = (length: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % length;
  };
  const filterByDifficulty = <T extends { level: DifficultyLevel }>(items: T[]) => preferences.difficulty === "all" ? items : items.filter((item) => item.level === preferences.difficulty);
  const filteredSentences = filterByDifficulty(SENTENCES);
  const filteredTwisters = filterByDifficulty(TWISTERS);
  const filteredPictures = preferences.interest === "All" ? PICTURES : PICTURES.filter((picture) => picture.category === preferences.interest);
  const pools: DailyExerciseSuggestion[][] = [
    RHYMING_ROUNDS.map((round, index) => ({ id: `rhyming-${index}`, category: "rhyming", categoryLabel: "Rhyming", title: `Rhyme with ${round.word}`, prompt: round.choices.filter((choice) => choice.correct).map((choice) => choice.word).join(" or "), emoji: round.emoji })),
    filteredSentences.map((sentence) => ({ id: `sentence-${SENTENCES.indexOf(sentence)}`, category: "sentences", categoryLabel: "Sentences", title: sentence.sentence, prompt: `${sentence.level} sentence to repeat`, emoji: sentence.emoji })),
    filteredTwisters.map((twister) => ({ id: `twister-${TWISTERS.indexOf(twister)}`, category: "twisters", categoryLabel: "Twisters", title: twister.text, prompt: `${twister.level} sound-play phrase`, emoji: twister.emoji })),
    filteredPictures.map((picture) => ({ id: `picture-${PICTURES.indexOf(picture)}`, category: "pictures", categoryLabel: "Pictures", title: picture.word, prompt: `${picture.category} picture to name`, emoji: picture.emoji })),
  ];
  const availablePools = pools.filter((pool) => pool.length > 0);
  const suggestions: DailyExerciseSuggestion[] = [];
  const used = new Set<string>();
  while (suggestions.length < 5) {
    const pool = availablePools[nextIndex(availablePools.length)]!;
    const item = pool[nextIndex(pool.length)]!;
    if (!used.has(item.id)) {
      used.add(item.id);
      suggestions.push(item);
    }
  }
  return suggestions;
}

function dailyPracticeDateLabel(date = new Date()) {
  return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

const EXERCISE_BADGES: Record<ExerciseProgressKey, { emoji: string; label: string }> = {
  rhyming: { emoji: "🎵", label: "Rhyme Finder" },
  sentences: { emoji: "💬", label: "Sentence Star" },
  twisters: { emoji: "🌀", label: "Twister Explorer" },
  pictures: { emoji: "🖼️", label: "Picture Detective" },
};

// ── Sub-exercise components ───────────────────────────────────────────────────

function RhymingExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = RHYMING_ROUNDS[roundIdx]!;
  const correctCount = round.choices.filter((c) => c.correct).length;

  const handleSelect = (i: number) => {
    if (submitted) return;
    setSelected((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  };

  const handleSubmit = () => {
    if (selected.length === 0) return;
    setSubmitted(true);
    const correct = selected.filter((i) => round.choices[i]!.correct).length;
    const wrong = selected.filter((i) => !round.choices[i]!.correct).length;
    setScore((s) => s + Math.max(0, correct - wrong));
  };

  const handleNext = () => {
    if (roundIdx + 1 >= RHYMING_ROUNDS.length) {
      onComplete();
      setFinished(true);
    } else {
      setRoundIdx((i) => i + 1);
      setSelected([]);
      setSubmitted(false);
    }
  };

  if (finished) {
    return (
      <div className="text-center py-10 space-y-4">
        <p className="text-6xl">🏆</p>
        <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Badge earned</p>
        <h2 className="text-2xl font-black text-gray-800">{EXERCISE_BADGES.rhyming.emoji} {EXERCISE_BADGES.rhyming.label}</h2>
        <p className="text-gray-500">You scored <span className="font-black text-purple-600">{score}</span> points across {RHYMING_ROUNDS.length} rounds.</p>
        <button onClick={() => { setRoundIdx(0); setSelected([]); setSubmitted(false); setScore(0); setFinished(false); }}
          className="bg-purple-600 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
          Play Again 🔄
        </button>
        <button onClick={onBack} className="block mx-auto text-purple-500 text-sm font-bold mt-2">← Back to Exercises</button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-purple-500 font-bold text-sm">← Back</button>
        <span className="text-sm font-bold text-gray-500">Round {roundIdx + 1}/{RHYMING_ROUNDS.length}</span>
      </div>
      <div className="bg-white rounded-3xl shadow-md border border-purple-100 p-6 text-center">
        <p className="text-xs font-bold text-purple-500 uppercase tracking-widest mb-2">Which words rhyme with…</p>
        <p className="text-6xl mb-2">{round.emoji}</p>
        <p className="text-4xl font-black text-gray-800">{round.word}</p>
        <p className="text-xs text-gray-400 mt-1">Select all words that rhyme!</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {round.choices.map((c, i) => {
          const isSelected = selected.includes(i);
          const isCorrect = c.correct;
          let cls = "bg-white border-gray-200 text-gray-700";
          if (submitted) {
            cls = isCorrect
              ? "bg-green-50 border-green-400 text-green-800"
              : isSelected
              ? "bg-red-50 border-red-400 text-red-700"
              : "bg-white border-gray-200 text-gray-400 opacity-60";
          } else if (isSelected) {
            cls = "bg-purple-50 border-purple-400 text-purple-800";
          }
          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-4 font-black transition-all active:scale-95 ${cls}`}
            >
              <span className="text-3xl">{c.emoji}</span>
              <span className="text-base">{c.word}</span>
              {submitted && isCorrect && <span className="text-xs">✅ rhymes!</span>}
              {submitted && isSelected && !isCorrect && <span className="text-xs">❌ nope</span>}
            </button>
          );
        })}
      </div>
      {!submitted ? (
        <button
          onClick={handleSubmit}
          disabled={selected.length === 0}
          className="w-full bg-purple-600 disabled:bg-gray-300 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all"
        >
          Check Answers ✓
        </button>
      ) : (
        <button onClick={handleNext} className="w-full bg-green-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
          {roundIdx + 1 >= RHYMING_ROUNDS.length ? "See Results 🏆" : "Next Round →"}
        </button>
      )}
    </div>
  );
}

function ExerciseFinish({ title, detail, badge, onRestart, onBack }: { title: string; detail: string; badge: { emoji: string; label: string }; onRestart: () => void; onBack: () => void }) {
  return <div className="rounded-[28px] border border-violet-100 bg-white px-6 py-10 text-center shadow-[0_14px_36px_rgba(91,72,155,0.10)]"><span aria-hidden="true" className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-amber-50 text-4xl">{badge.emoji}</span><p className="mt-5 text-xs font-black uppercase tracking-[0.16em] text-violet-600">Badge earned</p><h2 className="mt-2 text-2xl font-black text-slate-900">{badge.label}</h2><p className="mt-1 text-sm font-bold text-amber-700">{title}</p><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">{detail}</p><div className="mt-6 grid gap-3 sm:grid-cols-2"><button type="button" onClick={onRestart} className="min-h-12 rounded-2xl border-2 border-violet-200 bg-violet-50 px-4 font-black text-violet-800 transition-transform active:scale-95">Practise another set</button><button type="button" onClick={onBack} className="min-h-12 rounded-2xl bg-violet-700 px-4 font-black text-white shadow-sm transition-transform active:scale-95">Choose another activity</button></div></div>;
}

function SessionProgress({ current, total, accent = "bg-violet-600" }: { current: number; total: number; accent?: string }) {
  return <div className="flex items-center gap-3" aria-label={`Practice item ${current} of ${total}`}><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-[width] duration-200 ${accent}`} style={{ width: `${(current / total) * 100}%` }} /></div><span className="shrink-0 text-xs font-black tabular-nums text-slate-500">{current}/{total}</span></div>;
}

function SentenceExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [levelFilter, setLevelFilter] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const sentences = SENTENCES.filter((s) => s.level === levelFilter);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);

  const sessionTotal = Math.min(EXERCISE_SESSION_ITEMS, sentences.length);
  const current = sentences[idx]!;

  const handleNext = () => {
    if (idx + 1 >= sessionTotal) { onComplete(); setFinished(true); return; }
    setIdx((i) => i + 1); setRevealed(false);
  };

  const restart = () => { setIdx(0); setRevealed(false); setFinished(false); };

  if (finished) return <ExerciseFinish title="A thoughtful sentence set!" badge={EXERCISE_BADGES.sentences} detail={`You explored ${sessionTotal} ${levelFilter.toLowerCase()} sentences. This practice is about trying together, not being scored.`} onRestart={restart} onBack={onBack} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-violet-700 font-black text-sm">← Back</button>
        <SessionProgress current={idx + 1} total={sessionTotal} />
      </div>
      {/* Level tabs */}
      <div className="bg-white rounded-2xl border border-violet-100 shadow-sm p-1.5 flex gap-1" role="group" aria-label="Sentence difficulty">
        {(["Easy", "Medium", "Hard"] as const).map((lv) => (
          <button type="button" key={lv} onClick={() => { setLevelFilter(lv); setIdx(0); setRevealed(false); setFinished(false); }} aria-pressed={levelFilter === lv}
            className={`flex-1 py-2 text-sm font-black rounded-xl transition-all ${levelFilter === lv ? "bg-violet-700 text-white shadow-sm" : "text-slate-500 hover:bg-violet-50"}`}>
            {lv}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-[28px] shadow-[0_14px_36px_rgba(91,72,155,0.10)] border border-violet-100 p-6 text-center space-y-4">
        <p className="text-xs font-black text-violet-600 uppercase tracking-[0.16em]">Hear, then say it together</p>
        <p aria-hidden="true" className="text-5xl">{current.emoji}</p>
        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.p key="sentence" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite"
              className="text-xl font-black text-gray-800 leading-snug">
              "{current.sentence}"
            </motion.p>
          ) : (
            <motion.div key="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="h-14 flex items-center justify-center">
              <p className="text-gray-400 text-sm font-semibold">Tap to reveal the sentence</p>
            </motion.div>
          )}
        </AnimatePresence>
        {!revealed && (
          <button type="button" onClick={() => setRevealed(true)}
            className="bg-violet-700 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
            Reveal sentence
          </button>
        )}
      </div>
      {revealed && (
        <div className="space-y-3 rounded-3xl border border-violet-100 bg-violet-50/60 p-4">
          <p className="text-center text-xs font-black uppercase tracking-[0.14em] text-violet-700">🔊 Audio model</p>
          <PronunciationButton word={current.sentence} contentType="sentence" className="mt-0" />
          <p className="text-center text-sm text-slate-600 font-semibold">{current.audioCue ?? "Try it in a comfortable way, then move on when you are ready."}</p>
          <button type="button" onClick={handleNext}
            className="w-full bg-teal-600 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
            {idx + 1 >= sessionTotal ? "Finish this set" : "Next sentence →"}
          </button>
        </div>
      )}
    </div>
  );
}

function TwisterExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [levelFilter, setLevelFilter] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const twisters = TWISTERS.filter((t) => t.level === levelFilter);
  const [idx, setIdx] = useState(0);
  const [showTip, setShowTip] = useState(false);
  const [finished, setFinished] = useState(false);

  const sessionTotal = Math.min(EXERCISE_SESSION_ITEMS, twisters.length);
  const current = twisters[idx]!;
  const next = () => { if (idx + 1 >= sessionTotal) { onComplete(); setFinished(true); return; } setIdx((i) => i + 1); setShowTip(false); };
  const restart = () => { setIdx(0); setShowTip(false); setFinished(false); };

  if (finished) return <ExerciseFinish title="Twister time complete!" badge={EXERCISE_BADGES.twisters} detail={`You explored ${sessionTotal} ${levelFilter.toLowerCase()} twisters. Pausing or practising slowly still counts as a good session.`} onRestart={restart} onBack={onBack} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-violet-700 font-black text-sm">← Back</button>
        <SessionProgress current={idx + 1} total={sessionTotal} accent="bg-orange-500" />
      </div>
      {/* Level tabs */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-1.5 flex gap-1" role="group" aria-label="Tongue twister difficulty">
        {(["Easy", "Medium", "Hard"] as const).map((lv) => (
          <button type="button" key={lv} onClick={() => { setLevelFilter(lv); setIdx(0); setShowTip(false); setFinished(false); }} aria-pressed={levelFilter === lv}
            className={`flex-1 py-2 text-sm font-black rounded-xl transition-all ${levelFilter === lv ? "bg-orange-500 text-white shadow-sm" : "text-slate-500 hover:bg-orange-50"}`}>
            {lv}
          </button>
        ))}
      </div>
      <motion.div key={current.text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-live="polite"
        className="bg-white rounded-[28px] shadow-[0_14px_36px_rgba(146,87,26,0.10)] border border-orange-100 p-6 text-center space-y-4">
        <p className="text-xs font-black text-orange-600 uppercase tracking-[0.16em]">Tongue twister</p>
        <p aria-hidden="true" className="text-5xl">{current.emoji}</p>
        <p className="text-xl font-black text-gray-800 leading-snug">"{current.text}"</p>
        <p className="text-xs text-slate-500">Start slowly and keep it playful.</p>
        {showTip ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-3">
            <p className="text-sm text-orange-700 font-semibold">💡 {current.tip}</p>
          </motion.div>
        ) : (
          <button type="button" onClick={() => setShowTip(true)}
            className="text-orange-500 text-xs font-bold underline underline-offset-2">
            Show tip
          </button>
        )}
      </motion.div>
      <div className="rounded-3xl border border-orange-100 bg-orange-50/70 p-4"><p className="text-center text-xs font-black uppercase tracking-[0.14em] text-orange-700">🔊 Audio model</p><PronunciationButton word={current.text} contentType="phrase" className="mt-0" /><p className="text-center text-sm font-semibold text-orange-900">{current.audioCue ?? "Listen first, then try the phrase slowly and playfully."}</p><button type="button" onClick={next} className="mt-3 w-full bg-orange-500 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">{idx + 1 >= sessionTotal ? "Finish this set" : "Next twister →"}</button></div>
    </div>
  );
}

function PictureExercise({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);

  const pictures = categoryFilter === "All" ? PICTURES : PICTURES.filter((picture) => picture.category === categoryFilter);
  const current = pictures[idx]!;
  const sessionTotal = Math.min(EXERCISE_SESSION_ITEMS, pictures.length);

  const handleNext = () => {
    if (idx + 1 >= sessionTotal) { onComplete(); setFinished(true); return; }
    setIdx((i) => i + 1); setRevealed(false);
  };
  const restart = () => { setIdx(0); setRevealed(false); setFinished(false); };

  if (finished) return <ExerciseFinish title="Picture explorers finished!" badge={EXERCISE_BADGES.pictures} detail={`You named ${sessionTotal} pictures. Talking, pointing, or listening with a parent are all good ways to practise.`} onRestart={restart} onBack={onBack} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-violet-700 font-black text-sm">← Back</button>
        <SessionProgress current={idx + 1} total={sessionTotal} accent="bg-teal-600" />
      </div>
      <div className="rounded-2xl border border-teal-100 bg-white p-3" role="group" aria-label="Picture interest pack">
        <p className="mb-2 text-xs font-black uppercase tracking-[0.14em] text-teal-700">Choose an interest pack</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {PICTURE_CATEGORIES.map((category) => <button type="button" key={category} onClick={() => { setCategoryFilter(category); setIdx(0); setRevealed(false); setFinished(false); trackEvent("picture_interest_pack_selected", { category }); }} aria-pressed={categoryFilter === category} className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black transition-colors ${categoryFilter === category ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-800 hover:bg-teal-100"}`}>{PICTURE_CATEGORY_LABELS[category] ?? category}</button>)}
        </div>
      </div>
      <motion.div key={current.word} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[28px] shadow-[0_14px_36px_rgba(37,137,121,0.10)] border border-teal-100 p-8 text-center space-y-4">
        <p className="text-xs font-black text-teal-700 uppercase tracking-[0.16em]">What is this?</p>
        <p aria-hidden="true" className="text-8xl">{current.emoji}</p>
        <p className="text-sm text-gray-500 italic">"{current.hint}"</p>
        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.div key="word" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite" className="space-y-1">
              <p className="text-3xl font-black text-teal-700">{current.word}</p>
              <span className="inline-block bg-teal-50 text-teal-700 text-xs font-bold px-3 py-1 rounded-full">
                {current.category}
              </span>
            </motion.div>
          ) : (
            <motion.div key="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <button type="button" onClick={() => setRevealed(true)}
                className="bg-teal-600 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-transform">
                Reveal word
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {revealed && (
        <div className="space-y-3 rounded-3xl border border-teal-100 bg-teal-50/60 p-4">
          <PronunciationButton word={current.word} className="mt-0" />
          <p className="text-center text-sm text-slate-600 font-semibold">Say it, point to it, or listen with a parent—then try the next one.</p>
          <button type="button" onClick={handleNext}
            className="w-full bg-teal-600 text-white font-black py-3.5 rounded-2xl active:scale-95 transition-all">
            {idx + 1 >= sessionTotal ? "Finish this set" : "Next picture →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Hub card data ─────────────────────────────────────────────────────────────
const EXERCISE_CARDS = [
  {
    id: "rhyming" as ExerciseType,
    difficultyLevels: ["Easy", "Medium"] as DifficultyLevel[],
    title: "Rhyming Pairs",
    emoji: "🎵",
    description: "Tap all the words that rhyme with the target word.",
    accent: "border-violet-200 hover:border-violet-400",
    iconSurface: "bg-violet-50",
    iconColor: "text-violet-700",
    badgeClass: "bg-violet-50 text-violet-700",
    count: `${RHYMING_ROUNDS.length} rounds`,
  },
  {
    id: "sentences" as ExerciseType,
    difficultyLevels: ["Easy", "Medium", "Hard"] as DifficultyLevel[],
    title: "Sentence Repetition",
    emoji: "💬",
    description: "Read a sentence out loud and practise saying it clearly.",
    accent: "border-blue-200 hover:border-blue-400",
    iconSurface: "bg-blue-50",
    iconColor: "text-blue-700",
    badgeClass: "bg-blue-50 text-blue-700",
    count: `${SENTENCES.length} sentences`,
  },
  {
    id: "twisters" as ExerciseType,
    difficultyLevels: ["Easy", "Medium", "Hard"] as DifficultyLevel[],
    title: "Tongue Twisters",
    emoji: "🌀",
    description: "Say the tricky phrase 3 times fast without stumbling!",
    accent: "border-orange-200 hover:border-orange-400",
    iconSurface: "bg-orange-50",
    iconColor: "text-orange-700",
    badgeClass: "bg-orange-50 text-orange-700",
    count: `${TWISTERS.length} twisters`,
  },
  {
    id: "pictures" as ExerciseType,
    difficultyLevels: ["Easy", "Medium"] as DifficultyLevel[],
    title: "Picture Naming",
    emoji: "🖼️",
    description: "Look at the picture, guess the word, then say it aloud.",
    accent: "border-teal-200 hover:border-teal-400",
    iconSurface: "bg-teal-50",
    iconColor: "text-teal-700",
    badgeClass: "bg-teal-50 text-teal-700",
    count: `${PICTURES.length} pictures`,
  },
];

function DailyPracticeSettingsModal({
  open,
  preferences,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  preferences: DailyPracticePreferences;
  onOpenChange: (open: boolean) => void;
  onSave: (preferences: DailyPracticePreferences) => void;
}) {
  const [draft, setDraft] = useState(preferences);

  useEffect(() => {
    if (open) setDraft(preferences);
  }, [open, preferences]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-violet-100 bg-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-slate-900">Personalize today’s practice</DialogTitle>
          <DialogDescription className="text-left text-sm leading-5 text-slate-600">A parent can choose a comfortable level and a picture interest. These preferences only change the suggestions selected on this device.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <fieldset>
            <legend className="text-sm font-black text-slate-900">Difficulty</legend>
            <p className="mt-1 text-xs text-slate-500">Other activity types remain available in the full library.</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Daily practice difficulty">
              {([["all", "Any level"], ["Easy", "Easy"], ["Medium", "Medium"], ["Hard", "Hard"]] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={draft.difficulty === value} onClick={() => setDraft((current) => ({ ...current, difficulty: value }))} className={`rounded-xl px-3 py-3 text-sm font-black transition active:scale-95 ${draft.difficulty === value ? "bg-violet-600 text-white shadow-sm" : "bg-violet-50 text-violet-800 hover:bg-violet-100"}`}>{label}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-black text-slate-900">Picture interest</legend>
            <p className="mt-1 text-xs text-slate-500">Picture suggestions will favour this pack when it is selected.</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Daily practice picture interest">
              {PICTURE_CATEGORIES.map((category) => (
                <button key={category} type="button" aria-pressed={draft.interest === category} onClick={() => setDraft((current) => ({ ...current, interest: category }))} className={`rounded-xl px-3 py-2 text-xs font-black transition active:scale-95 ${draft.interest === category ? "bg-teal-600 text-white shadow-sm" : "bg-teal-50 text-teal-800 hover:bg-teal-100"}`}>{PICTURE_CATEGORY_LABELS[category] ?? category}</button>
              ))}
            </div>
          </fieldset>
          <p className="rounded-2xl border border-sky-100 bg-sky-50 p-3 text-xs leading-5 text-sky-900">This is a parent-controlled activity preference, not a developmental assessment or automated recommendation.</p>
        </div>
        <DialogFooter>
          <button type="button" onClick={() => onOpenChange(false)} className="rounded-xl px-4 py-2.5 text-sm font-black text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="button" onClick={() => { onSave(draft); onOpenChange(false); }} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-black text-white shadow-sm transition active:scale-95 hover:bg-violet-700">Save preferences</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Exercises() {
  const { isAuthenticated } = useAuth();
  const [activeExercise, setActiveExercise] = useState<ExerciseType>("hub");
  const [activeChild, setActiveChild] = useState(() => getActiveChild(readLocalPracticeState()));
  const [guestCompletedKeys, setGuestCompletedKeys] = useState<ExerciseProgressKey[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [exerciseFilter, setExerciseFilter] = useState<"all" | ExerciseProgressKey>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | DifficultyLevel>("all");
  const [dailyPreferences, setDailyPreferences] = useState<DailyPracticePreferences>(() => readDailyPracticePreferences());
  const [dailySettingsOpen, setDailySettingsOpen] = useState(false);
  const progressQuery = trpc.exerciseProgress.get.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => {
    const requestedCategory = new URLSearchParams(window.location.search).get("category");
    if (requestedCategory && EXERCISE_PROGRESS_KEYS.includes(requestedCategory as ExerciseProgressKey)) {
      setActiveExercise(requestedCategory as ExerciseProgressKey);
    }
  }, []);
  useEffect(() => {
    const syncActiveChild = () => setActiveChild(getActiveChild(readLocalPracticeState()));
    window.addEventListener("storage", syncActiveChild);
    return () => window.removeEventListener("storage", syncActiveChild);
  }, []);
  useEffect(() => {
    setDailyPreferences(readDailyPracticePreferences(activeChild?.id ?? "guest"));
  }, [activeChild?.id]);
  const utils = trpc.useUtils();
  const saveCompletion = trpc.exerciseProgress.complete.useMutation({
    onSuccess: (data) => {
      utils.exerciseProgress.get.setData(undefined, { completedKeys: data.completedKeys, completions: data.completions });
    },
  });

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_EXERCISE_PROGRESS_KEY) ?? "[]") as string[];
      setGuestCompletedKeys(saved.filter((key): key is ExerciseProgressKey => EXERCISE_PROGRESS_KEYS.includes(key as ExerciseProgressKey)));
    } catch {
      setGuestCompletedKeys([]);
    }
  }, [isAuthenticated]);

  const completedKeys = isAuthenticated
    ? (progressQuery.data?.completedKeys ?? [])
    : guestCompletedKeys;
  const completedCount = EXERCISE_PROGRESS_KEYS.filter((key) => completedKeys.includes(key)).length;
  const dailyPreferenceScope = activeChild?.id ?? "guest";
  const dailySuggestions = dailyExerciseSetForDate(new Date(), dailyPreferences);
  const normalizedExerciseSearch = exerciseSearch.trim().toLowerCase();
  const difficultyRecommendation = activeChild ? recommendedDifficultyForAgeBand(activeChild.ageBand) : null;
  const visibleExerciseCards = EXERCISE_CARDS.filter((card) => {
    const matchesFilter = exerciseFilter === "all" || card.id === exerciseFilter;
    const matchesDifficulty = difficultyFilter === "all" || card.difficultyLevels.includes(difficultyFilter);
    const matchesSearch = !normalizedExerciseSearch || `${card.title} ${card.description}`.toLowerCase().includes(normalizedExerciseSearch);
    return matchesFilter && matchesDifficulty && matchesSearch;
  });
  const applyDifficultyRecommendation = () => {
    if (!difficultyRecommendation) return;
    setDifficultyFilter(difficultyRecommendation.level);
    trackEvent("exercise_difficulty_recommendation_applied", {
      age_band: activeChild?.ageBand,
      recommended_difficulty: difficultyRecommendation.level,
    });
  };

  const saveDailyPreferencesForHub = (next: DailyPracticePreferences) => {
    setDailyPreferences(next);
    saveDailyPracticePreferences(next, dailyPreferenceScope);
    trackEvent("daily_practice_preferences_saved", { difficulty: next.difficulty, interest: next.interest });
  };

  const markComplete = (exerciseKey: ExerciseProgressKey) => {
    const localChild = getActiveChild(readLocalPracticeState());
    const dailyScope = isAuthenticated ? "account" : localChild?.id ?? "guest";
    const dailyChallenge = dailyChallengeForDate();
    const dailyState = readDailyChallengeState(dailyScope);
    if (dailyChallenge.exerciseKey === exerciseKey && !dailyChallengeIsComplete(dailyState)) {
      saveDailyChallengeState(dailyScope, completeDailyChallenge(dailyState));
      trackEvent("daily_challenge_complete", { challenge_id: dailyChallenge.id, exercise_key: exerciseKey });
      window.dispatchEvent(new StorageEvent("storage", { key: `speechbuddy_daily_challenge_v1:${dailyScope}` }));
    }
    if (!completedKeys.includes(exerciseKey)) {
      trackEvent("exercise_section_complete", { exercise_key: exerciseKey, saved_to_account: isAuthenticated });
      if (isAuthenticated) {
        saveCompletion.mutate({ exerciseKey });
      } else {
        setGuestCompletedKeys((current) => {
          const next = current.includes(exerciseKey) ? current : [...current, exerciseKey];
          localStorage.setItem(GUEST_EXERCISE_PROGRESS_KEY, JSON.stringify(next));
          return next;
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfbff] pb-20">
      {/* Header */}
      <div className="border-b border-violet-100 bg-white/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          {activeExercise === "hub" ? (
            <Link href="/" className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</Link>
          ) : (
            <button onClick={() => setActiveExercise("hub")} className="text-purple-500 hover:text-purple-700 transition-colors text-xl">←</button>
          )}
          <div className="flex-1">
            <h1 className="text-lg font-black text-slate-900"><span aria-hidden="true" className="mr-1 text-violet-700">✦</span>Exercises</h1>
            <p className="text-xs text-gray-500">
              {activeExercise === "hub"
                ? "Four activity types with their own short practice paths"
                : EXERCISE_CARDS.find((c) => c.id === activeExercise)?.title}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">
        {/* Guest banner */}
        {!isAuthenticated && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
            <span className="text-xl">🌟</span>
            <p className="flex-1 text-xs font-black text-amber-800">Guest Mode — Sign in to save your progress!</p>
            <a href={getLoginUrl()} className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-3 py-1.5 rounded-xl transition-colors">
              Sign In
            </a>
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeExercise === "hub" && (
            <motion.div key="hub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="rounded-[28px] border border-violet-100 bg-white p-5 shadow-[0_14px_36px_rgba(91,72,155,0.08)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-900">Your practice path</p>
                    <p className="text-xs text-slate-500 mt-0.5">{completedCount} of {EXERCISE_PROGRESS_KEYS.length} activity sets completed</p>
                  </div>
                  <span className="text-sm font-black text-violet-700 bg-violet-50 px-3 py-1.5 rounded-xl">{Math.round((completedCount / EXERCISE_PROGRESS_KEYS.length) * 100)}%</span>
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-violet-100 overflow-hidden">
                  <motion.div className="h-full rounded-full bg-violet-600" animate={{ width: `${(completedCount / EXERCISE_PROGRESS_KEYS.length) * 100}%` }} transition={{ duration: 0.25 }} />
                </div>
              </div>
              <p className="text-center text-slate-500 text-sm font-semibold">Choose a short practice set to begin:</p>
              <section className="rounded-[28px] border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5 shadow-sm" aria-labelledby="daily-practice-set-title">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-700">Fresh every day</p>
                    <h2 id="daily-practice-set-title" className="mt-1 text-xl font-black text-amber-950">Today’s practice set</h2>
                    <p className="mt-1 text-xs font-semibold text-amber-900">Five different ideas for {dailyPracticeDateLabel()}. The set changes tomorrow.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-3xl">🎲</span>
                    <button type="button" onClick={() => setDailySettingsOpen(true)} className="rounded-xl border border-amber-300 bg-white/80 px-3 py-2 text-xs font-black text-amber-900 transition hover:bg-white active:scale-95" aria-label="Open daily practice settings">
                      ⚙️ Settings
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs font-black text-amber-900" aria-live="polite">
                  Preferences: {dailyPreferences.difficulty === "all" ? "Any level" : dailyPreferences.difficulty} · {PICTURE_CATEGORY_LABELS[dailyPreferences.interest] ?? dailyPreferences.interest}
                </p>
                <div className="mt-4 space-y-2">
                  {dailySuggestions.map((suggestion, index) => (
                    <button type="button" key={suggestion.id} onClick={() => { trackEvent("daily_practice_set_item_started", { item_id: suggestion.id, category: suggestion.category }); setActiveExercise(suggestion.category); }} className="group flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-white/80 p-3 text-left transition hover:bg-white active:scale-[0.99]">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-lg" aria-hidden="true">{suggestion.emoji}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-slate-900">{index + 1}. {suggestion.title}</span><span className="block text-xs font-semibold text-amber-800">{suggestion.categoryLabel} · {suggestion.prompt}</span></span>
                      <span aria-hidden="true" className="text-lg font-black text-orange-600 transition-transform group-hover:translate-x-0.5">→</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-center text-[11px] font-semibold text-amber-800">Suggestions are selected on this device from the existing exercise library.</p>
              </section>
              <DailyPracticeSettingsModal open={dailySettingsOpen} preferences={dailyPreferences} onOpenChange={setDailySettingsOpen} onSave={saveDailyPreferencesForHub} />
              <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm space-y-3" aria-label="Find an exercise">
                <label htmlFor="exercise-search" className="sr-only">Search exercises</label>
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-violet-500">⌕</span>
                  <input
                    id="exercise-search"
                    type="search"
                    value={exerciseSearch}
                    onChange={(event) => setExerciseSearch(event.target.value)}
                    placeholder="Search exercises…"
                    className="w-full rounded-xl border border-violet-100 bg-violet-50/40 py-3 pl-10 pr-10 text-sm font-semibold text-slate-900 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                  {exerciseSearch && (
                    <button
                      type="button"
                      onClick={() => setExerciseSearch("")}
                      aria-label="Clear exercise search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm font-black text-violet-600 hover:bg-violet-100"
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter exercise categories">
                  {([
                    ["all", "All"],
                    ["rhyming", "Rhyming"],
                    ["sentences", "Sentences"],
                    ["twisters", "Twisters"],
                    ["pictures", "Pictures"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={exerciseFilter === value}
                      onClick={() => setExerciseFilter(value)}
                      className={`shrink-0 rounded-full px-3 py-2 text-xs font-black transition active:scale-95 ${exerciseFilter === value ? "bg-violet-600 text-white shadow-sm" : "bg-violet-50 text-violet-700 hover:bg-violet-100"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-500" aria-live="polite">
                  Showing {visibleExerciseCards.length} of {EXERCISE_CARDS.length} exercise categories
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter exercise difficulty">
                  {([
                    ["all", "All levels"],
                    ["Easy", "Easy"],
                    ["Medium", "Medium"],
                    ["Hard", "Hard"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={difficultyFilter === value}
                      onClick={() => setDifficultyFilter(value)}
                      className={`shrink-0 rounded-full px-3 py-2 text-xs font-black transition active:scale-95 ${difficultyFilter === value ? "bg-amber-500 text-white shadow-sm" : "bg-amber-50 text-amber-800 hover:bg-amber-100"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {difficultyRecommendation ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3" aria-labelledby="difficulty-recommendation-title">
                    <div className="flex items-start gap-3">
                      <span aria-hidden="true" className="text-xl">🧭</span>
                      <div className="min-w-0 flex-1">
                        <p id="difficulty-recommendation-title" className="text-sm font-black text-amber-950">Suggested starting point for {activeChild?.firstName}</p>
                        <p className="mt-1 text-xs leading-5 text-amber-900">Based on the saved {difficultyRecommendation.ageLabel} age band: <strong>{difficultyRecommendation.level}</strong>. {difficultyRecommendation.rationale}</p>
                        <p className="mt-1 text-[11px] leading-5 text-amber-800">A parent decides what feels right. This suggestion is not a developmental assessment.</p>
                        <button type="button" onClick={applyDifficultyRecommendation} aria-label={`Use the suggested ${difficultyRecommendation.level} difficulty`} className="mt-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-white transition active:scale-95 hover:bg-amber-600">
                          Use {difficultyRecommendation.level} suggestion
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3" aria-labelledby="difficulty-profile-title">
                    <p id="difficulty-profile-title" className="text-sm font-black text-sky-950">Want a starting suggestion?</p>
                    <p className="mt-1 text-xs leading-5 text-sky-900">A parent can save a broad age band in the child profile. SpeechBuddy will suggest a starting level, and you can always choose another.</p>
                    <Link href="/parent-practice" className="mt-2 inline-block rounded-xl bg-sky-700 px-3 py-2 text-xs font-black text-white">Set up a child profile</Link>
                  </div>
                )}
              </div>
              {visibleExerciseCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-6 text-center" role="status">
                  <p className="text-2xl" aria-hidden="true">🔎</p>
                  <p className="mt-2 font-black text-slate-800">No exercise categories found</p>
                  <p className="mt-1 text-sm text-slate-500">Try a different word or choose All.</p>
                  <button type="button" onClick={() => { setExerciseSearch(""); setExerciseFilter("all"); setDifficultyFilter("all"); }} className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-xs font-black text-white active:scale-95 transition-transform">
                    Reset search
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 gap-4">
                {visibleExerciseCards.map((card, i) => (
                  <motion.button
                    key={card.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    onClick={() => setActiveExercise(card.id)}
                    aria-label={`Start ${card.title}`}
                    className={`group relative overflow-hidden rounded-[28px] border-2 bg-white p-5 text-left shadow-[0_12px_28px_rgba(41,34,76,0.08)] transition-all active:scale-[0.98] ${card.accent}`}
                  >
                    <div className="relative z-10 flex items-center gap-4">
                      <span aria-hidden="true" className={`grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-4xl ${card.iconSurface} ${card.iconColor}`}>{card.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-slate-900 font-black text-lg leading-tight">{card.title}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${card.badgeClass}`}>{card.count}</span>
                        </div>
                        <p className="text-slate-600 text-sm leading-snug">{card.description}</p>
                        {card.id !== "hub" && completedKeys.includes(card.id) && <p className="text-teal-700 text-xs font-black mt-2">✓ Completed · {EXERCISE_BADGES[card.id].emoji} {EXERCISE_BADGES[card.id].label} badge</p>}
                        <div className="mt-3 flex items-center gap-2" aria-label={`${card.title} completion`}>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <motion.div className="h-full rounded-full bg-teal-500" animate={{ width: completedKeys.includes(card.id) ? "100%" : "0%" }} transition={{ duration: 0.25 }} />
                          </div>
                          <span className="text-[10px] font-black text-slate-500">{completedKeys.includes(card.id) ? "100%" : "0%"}</span>
                        </div>
                      </div>
                      <span aria-hidden="true" className={`text-xl shrink-0 transition-transform group-hover:translate-x-0.5 ${card.iconColor}`}>→</span>
                    </div>
                  </motion.button>
                ))}
              </div>
              )}

              {/* Link to Voice Practice */}
              <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-4 flex items-center gap-3">
                <span className="text-3xl">🎤</span>
                <div className="flex-1">
                  <p className="font-black text-gray-800 text-sm">Parent-guided target practice</p>
                  <p className="text-xs text-gray-500">Hear a model, practise locally, and let a parent choose a private note.</p>
                </div>
                <Link href="/voice" className="bg-purple-600 text-white text-xs font-black px-4 py-2 rounded-xl active:scale-95 transition-transform">
                  Go →
                </Link>
              </div>
            </motion.div>
          )}

          {activeExercise === "rhyming" && (
            <motion.div key="rhyming" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <RhymingExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("rhyming")} />
            </motion.div>
          )}

          {activeExercise === "sentences" && (
            <motion.div key="sentences" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <SentenceExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("sentences")} />
            </motion.div>
          )}

          {activeExercise === "twisters" && (
            <motion.div key="twisters" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <TwisterExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("twisters")} />
            </motion.div>
          )}

          {activeExercise === "pictures" && (
            <motion.div key="pictures" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <PictureExercise onBack={() => setActiveExercise("hub")} onComplete={() => markComplete("pictures")} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
