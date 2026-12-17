"use client";

import { useEffect, useRef } from "react";

// Animated ASCII art that develops as the video renders.
// Two layers: a faint grey "dust" field that is alive from the first frame (so the panel is never empty),
// and the holo field on top that sweeps in left to right through a messy, flickering edge.
// The holo colour is a moving gradient clipped to the text (.ascii in globals.css).

const RAMP = " .:-=+*#%@";
const DUST = " .·:";
const GLITCH = "!<>/\\|_{}[]?#$%&*+=";
const CHAR_W = 0.6; // monospace glyph width in em
const LINE_H = 1.0;

function hash(x: number, y: number) {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export default function AsciiField({ progress, fontSize = 9 }: { progress: number; fontSize?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLPreElement>(null);
  const holoRef = useRef<HTMLPreElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const box = boxRef.current;
    const dustPre = dustRef.current;
    const holoPre = holoRef.current;
    if (!box || !dustPre || !holoPre) return;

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
    let shown = 0; // eased reveal, so jumps in progress glide instead of snapping
    const start = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 42) return; // ~24 fps is plenty for text
      last = now;
      const t = still ? 2 : (now - start) / 1000;
      const p = progressRef.current;

      // Map progress so the art is clearly visible early on: ~25% of the panel by 5%, full by ~85%.
      const target = p >= 1 ? 1.2 : Math.min(1.1, 0.12 + Math.sqrt(p) * 1.05);
      shown += (target - shown) * 0.12;

      let dust = "";
      let holo = "";
      for (let y = 0; y < rows; y++) {
        const wobble = 0.08 * Math.sin(y * 0.3 + t * 1.6) + 0.05 * Math.sin(y * 0.85 - t * 2.4);
        for (let x = 0; x < cols; x++) {
          const h = hash(x, y);
          // flowing field shared by both layers
          const w =
            (Math.sin(x * 0.17 + t * 1.1) + Math.sin(y * 0.13 - t * 0.9) + Math.sin((x + y) * 0.085 + t * 0.55) + 3) / 6;

          // background dust: always alive, slowly twinkling, with a soft scan band drifting across
          const band = Math.exp(-Math.pow((x / cols - ((t * 0.18) % 1.4) + 0.2) * 5, 2));
          const twinkle = Math.sin(t * 2 + h * 40) * 0.5 + 0.5;
          const dv = w * 0.6 + band * 0.5 + twinkle * 0.15 - 0.25;
          dust += dv > 0.55 ? DUST[3] : dv > 0.4 ? DUST[2] : dv > 0.28 ? DUST[1] : " ";

          // holo reveal through a messy edge
          const d = x / cols + wobble + 0.32 * h - shown;
          if (p < 1 && d > 0.16) {
            holo += " ";
          } else if (p < 1 && d > 0) {
            const r = Math.random();
            holo += r < 0.5 ? " " : r < 0.78 ? DUST[1 + (((r * 10) | 0) % 3)] : GLITCH[(Math.random() * GLITCH.length) | 0];
          } else if (p < 1 && Math.random() < 0.02) {
            holo += GLITCH[(Math.random() * GLITCH.length) | 0];
          } else {
            holo += RAMP[Math.min(RAMP.length - 1, Math.floor((0.2 + w * 0.8) * RAMP.length))];
          }
        }
        dust += "\n";
        holo += "\n";
      }
      dustPre.textContent = dust;
      holoPre.textContent = holo;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [fontSize]);

  return (
    <div ref={boxRef} className="ascii-box" aria-hidden="true">
      <pre ref={dustRef} className="ascii-dust" style={{ fontSize, lineHeight: LINE_H }} />
      <pre ref={holoRef} className="ascii" style={{ fontSize, lineHeight: LINE_H }} />
    </div>
  );
}
