// Small "feel" helpers shared by the screens.

export function haptic(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported (iPhone) */
  }
}

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const IDEAS = [
  "Rainy Tokyo at night, neon on wet streets",
  "A paper boat sailing through a flooded Mumbai lane",
  "Slow drone shot over misty tea gardens at sunrise",
  "A cat astronaut floating past the moon",
  "Chai pouring in slow motion, steam curling up",
  "Old cassette tape unspooling into a galaxy",
];
