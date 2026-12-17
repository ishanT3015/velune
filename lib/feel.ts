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
  "Rainy Tokyo street at night",
  "Paper boat in a Mumbai monsoon",
  "Drone over misty tea gardens",
  "A cat astronaut near the moon",
  "Chai pouring in slow motion",
  "Cassette tape turning into a galaxy",
];
