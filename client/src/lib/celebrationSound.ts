/** A small parent-controlled preference. The sound itself is generated locally and never uploaded. */
export const CELEBRATION_SOUND_MUTED_STORAGE_KEY = "speechbuddy_celebration_sound_muted_v1";

export function readCelebrationSoundMuted() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CELEBRATION_SOUND_MUTED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveCelebrationSoundMuted(muted: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CELEBRATION_SOUND_MUTED_STORAGE_KEY, String(muted));
  } catch {
    // Storage is optional; the current in-memory setting still applies.
  }
}

/**
 * Plays a short, low-volume arpeggio using browser-generated tones. It does not
 * fetch, record, upload, or retain any audio. Unsupported or autoplay-blocked
 * browsers fail silently so the visual celebration remains available.
 */
export function playGentleCelebrationSound() {
  if (typeof window === "undefined" || !window.AudioContext) return () => {};

  let context: AudioContext | null = null;
  let stopped = false;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (closeTimer) clearTimeout(closeTimer);
    if (context) void context.close().catch(() => {});
  };

  try {
    context = new window.AudioContext();
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.connect(context.destination);

    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const start = context!.currentTime + index * 0.12;
      const end = start + 0.2;
      const tone = context!.createOscillator();
      const gain = context!.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.035, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(gain);
      gain.connect(master);
      tone.start(start);
      tone.stop(end + 0.02);
    });

    void context.resume().catch(() => {});
    closeTimer = setTimeout(stop, 650);
  } catch {
    stop();
  }

  return stop;
}
