export type GameSound = "move" | "win" | "draw";

let audioContext: AudioContext | null = null;

function getAudioContext() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  audioContext ??= new window.AudioContext();
  return audioContext;
}

export function enableGameAudio() {
  const context = getAudioContext();
  if (context?.state === "suspended") void context.resume();
}

function playTone(
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  wave: OscillatorType = "sine",
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration);
}

export function playGameSound(sound: GameSound) {
  const context = getAudioContext();
  if (!context) return;
  enableGameAudio();
  const now = context.currentTime;

  if (sound === "move") {
    playTone(context, 540, now, 0.09, 0.055, "triangle");
    return;
  }

  const notes = sound === "win" ? [523.25, 659.25, 783.99] : [392, 349.23];
  notes.forEach((frequency, index) => {
    playTone(context, frequency, now + index * 0.13, 0.17, 0.045);
  });
}
