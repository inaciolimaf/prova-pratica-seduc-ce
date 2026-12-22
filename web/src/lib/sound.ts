/** A short tone for the 15-minute warning and the time out. Silent where the audio API is missing. */
let context: AudioContext | null = null;

export function beep(frequency: number, durationMs: number): void {
  try {
    const Audio =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    context = context ?? new Audio();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0.18, context.currentTime);
    oscillator.start();
    oscillator.stop(context.currentTime + durationMs / 1000);
  } catch {
    /* no audio on this device: the screen still shows the time */
  }
}
