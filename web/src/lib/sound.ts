/**
 * A short tone for the 15-minute warning and the time out. Silent where the audio API is missing.
 * `unlockAudio` must run inside a user gesture (the click that starts the lesson): Safari and iOS keep a context
 * created later in `suspended`, and the beep would be mute.
 */
let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  try {
    const Audio =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    context = context ?? new Audio();
    return context;
  } catch {
    return null;
  }
}

/** Creates and resumes the audio context while the user's click is still in progress. */
export function unlockAudio(): void {
  const ctx = audioContext();
  if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => undefined);
}

export function beep(frequency: number, durationMs: number): void {
  try {
    const ctx = audioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    oscillator.start();
    oscillator.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    /* no audio on this device: the screen still shows the time */
  }
}
