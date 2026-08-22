/**
 * VoiceRecorder
 * A child-friendly microphone recorder with:
 * - Animated waveform bars while recording
 * - Recording timer
 * - Stop/submit and cancel controls
 * - Returns base64-encoded audio on completion
 */
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export type RecordingResult = {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
};

type Props = {
  onResult: (result: RecordingResult) => void;
  onCancel: () => void;
  maxDurationMs?: number; // default 10 000 ms
};

type RecorderState = "idle" | "recording" | "processing";

export function VoiceRecorder({ onResult, onCancel, maxDurationMs = 10_000 }: Props) {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0); // ms
  const [error, setError] = useState<string | null>(null);
  const [bars, setBars] = useState<number[]>(Array(12).fill(4));
  const prefersReducedMotion = useReducedMotion();

  const cancelledRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Animate waveform bars from AnalyserNode during recording
  const animateWaveform = () => {
    if (!analyserRef.current) return;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const step = Math.floor(dataArray.length / 12);
    const newBars = Array.from({ length: 12 }, (_, i) => {
      const val = dataArray[i * step] ?? 0;
      return Math.max(4, Math.round((val / 255) * 40));
    });
    setBars(prefersReducedMotion ? Array(12).fill(18) : newBars);
    if (!prefersReducedMotion) animFrameRef.current = requestAnimationFrame(animateWaveform);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up Web Audio analyser for waveform visualisation
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        if (cancelledRef.current) {
          stopStream();
          return; // do not call onResult when cancelled
        }
        const durationMs = Date.now() - startTimeRef.current;
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const arrayBuffer = await blob.arrayBuffer();
        const base64 = btoa(
          new Uint8Array(arrayBuffer).reduce((acc, byte) => acc + String.fromCharCode(byte), "")
        );
        stopStream();
        onResult({ audioBase64: base64, mimeType, durationMs });
      };

      recorder.start(100); // collect data every 100ms
      startTimeRef.current = Date.now();
      setState("recording");

      // Timer
      timerRef.current = setInterval(() => {
        const ms = Date.now() - startTimeRef.current;
        setElapsed(ms);
        if (ms >= maxDurationMs) stopRecording();
      }, 100);

      // Waveform animation is visual-only. Audio remains in the local recorder.
      if (prefersReducedMotion) setBars(Array(12).fill(18));
      else animFrameRef.current = requestAnimationFrame(animateWaveform);
    } catch (err) {
      setError("Microphone access denied. Please allow microphone access and try again.");
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (mediaRecorderRef.current?.state === "recording") {
      setState("processing");
      mediaRecorderRef.current.stop();
    }
    setBars(Array(12).fill(4));
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    analyserRef.current = null;
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop(); // onstop checks cancelledRef and bails out
    } else {
      stopStream();
    }
    setState("idle");
    setElapsed(0);
    onCancel();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      stopStream();
    };
  }, []);

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${s}.${tenths}s`;
  };

  const progress = Math.min(elapsed / maxDurationMs, 1);

  return (
    <div className="flex flex-col items-center gap-4 py-4">
      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-red-600 text-sm text-center max-w-xs">
          {error}
        </div>
      )}

      {/* Recording-only visual feedback; it does not analyse or score pronunciation. */}
      <AnimatePresence>
        {state === "recording" && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="flex flex-col items-center gap-2"
          >
            <div aria-label="Live microphone waveform" role="img" className="flex h-14 items-end gap-1 rounded-2xl border border-purple-100 bg-purple-50 px-4 py-2">
              {bars.map((h, i) => (
                <motion.div
                  key={i}
                  className="w-2 rounded-full bg-gradient-to-t from-purple-600 to-pink-400"
                  animate={{ height: h }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.08, ease: "easeOut" }}
                  style={{ minHeight: 4 }}
                />
              ))}
            </div>
            <p className="text-xs font-bold text-purple-700">Live sound activity — this does not score speech.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Timer + progress bar */}
      <AnimatePresence>
        {state === "recording" && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-xs"
          >
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span className="font-semibold text-purple-600">{formatTime(elapsed)}</span>
              <span>{formatTime(maxDurationMs)}</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                animate={{ width: `${progress * 100}%` }}
                transition={{ duration: 0.1 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main mic button */}
      <AnimatePresence mode="wait">
        {state === "idle" && (
          <motion.button
            key="start"
            onClick={startRecording}
            whileTap={{ scale: 0.93 }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white text-4xl shadow-lg flex items-center justify-center"
            aria-label="Start recording"
          >
            🎤
          </motion.button>
        )}

        {state === "recording" && (
          <motion.button
            key="stop"
            onClick={stopRecording}
            whileTap={{ scale: 0.93 }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white text-4xl shadow-lg flex items-center justify-center"
            aria-label="Stop recording"
          >
            ⏹️
          </motion.button>
        )}

        {state === "processing" && (
          <motion.div
            key="processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-10 h-10 border-4 border-purple-400 border-t-transparent rounded-full"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label */}
      <p className="text-sm font-semibold text-gray-500">
        {state === "idle" && "Tap the mic to start!"}
        {state === "recording" && "Recording… tap ⏹️ when done"}
        {state === "processing" && "Processing your recording…"}
      </p>

      {/* Cancel */}
      {state !== "processing" && (
        <button
          onClick={handleCancel}
          className="text-xs text-gray-400 underline underline-offset-2 hover:text-gray-600 transition-colors"
        >
          Cancel
        </button>
      )}
    </div>
  );
}
