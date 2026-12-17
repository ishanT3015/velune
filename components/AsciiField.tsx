"use client";

import { useEffect, useRef } from "react";

// Animated ASCII "gradient" that develops as the video renders.
// The art reveals left to right with progress through a soft, uneven edge of dust and flickering glyphs; the holo colour comes
// from a moving gradient clipped to the text (see .ascii in globals.css).

const RAMP = " .:-=+*#%@";
const DUST = ".:·";
const GLITCH = "!<>/\\|_{}[]?#$%&";
const CHAR_W = 0.6;

function hash(x: number, y: number) {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
} // monospace glyph width in em
const LINE_H = 1.0;

export default function AsciiField({ progress, fontSize = 9 }: { progress: number; fontSize?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const box = boxRef.current;
    const pre = preRef.current;
    if (!box || !pre) return;

    let cols = 40;
    let rows = 40;
    const measure = () => {
      cols = Math.max(10, Math.floor(box.clientWidth / (fontSize * CHAR_W)));
      rows = Math.max(10, Math.floor(box.clientHeight / (fontSize * LINE_H)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    const start = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 45) return; // ~22 fps is plenty for text
      last = now;
      const t = still ? 2 : (now - start) / 1000;
      const p = progressRef.current;
      // messy, scattered reveal: cells pop in at random around a drifting edge, no straight line
      const edge = p * 1.75 - 0.4;
      let out = "";
      for (let y = 0; y < rows; y++) {
        const wobble = 0.1 * Math.sin(y * 0.32 + t * 1.8) + 0.06 * Math.sin(y * 0.9 - t * 2.6);
        for (let x = 0; x < cols; x++) {
          const d = x / cols + wobble + 0.38 * hash(x, y) - edge;
          if (p < 1 && d > 0.2) {
            out += " ";
          } else if (p < 1 && d > 0) {
            // fading-in zone: sparse dust and a few flickering glyphs
            const r = Math.random();
            out += r < 0.45 ? " " : r < 0.8 ? DUST[(r * 10) % DUST.length | 0] : GLITCH[(Math.random() * GLITCH.length) | 0];
          } else if (p < 1 && Math.random() < 0.025) {
            out += GLITCH[(Math.random() * GLITCH.length) | 0];
          } else {
            const w =
              (Math.sin(x * 0.18 + t * 1.2) + Math.sin(y * 0.14 - t) + Math.sin((x + y) * 0.09 + t * 0.6) + 3) / 6;
            out += RAMP[Math.min(RAMP.length - 1, Math.floor((0.22 + w * 0.78) * RAMP.length))];
          }
        }
        out += "\n";
      }
      pre.textContent = out;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [fontSize]);

  return (
    <div ref={boxRef} className="ascii-box" aria-hidden="true">
      <pre ref={preRef} className="ascii" style={{ fontSize, lineHeight: LINE_H }} />
    </div>
  );
}
