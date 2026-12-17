"use client";

import { useEffect, useRef } from "react";

// Demo-mode "video": a rainy neon city drawn live on a canvas.
// Replaced by the real generated video once the GPU backend is connected.

const W = 360;
const H = 640;
const HORIZON = 410;
export const DEMO_DURATION = 10;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Scene = {
  buildings: [number, number, number][];
  windows: [number, number, number, number][];
  neons: [number, number, number, number, string][];
  drops: [number, number, number, number][];
};

function makeScene(): Scene {
  const r = rng(7);
  const buildings: Scene["buildings"] = [];
  let x = -20;
  while (x < W + 20) {
    const w = 45 + r() * 50;
    buildings.push([x, w, 90 + r() * 190]);
    x += w + 2 + r() * 7;
  }
  const windows: Scene["windows"] = [];
  for (const [bx, bw, top] of buildings) {
    for (let wy = top + 15; wy < HORIZON - 20; wy += 17) {
      for (let wx = bx + 7; wx < bx + bw - 9; wx += 13) {
        if (r() < 0.18) windows.push([wx, wy, r() * 6.28, 0.25 + r() * 0.5]);
      }
    }
  }
  const neons: Scene["neons"] = [
    [75, 300, 23, 60, "220,140,173"],
    [235, 270, 60, 17, "140,184,219"],
    [165, 350, 35, 13, "237,199,133"],
    [300, 330, 18, 50, "179,158,230"],
  ];
  const drops: Scene["drops"] = [];
  for (let i = 0; i < 220; i++) drops.push([r() * (W + 200) - 100, r() * H, 13 + r() * 17, 0.08 + r() * 0.2]);
  return { buildings, windows, neons, drops };
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, rad);
  c.fill();
}

function draw(c: CanvasRenderingContext2D, s: Scene, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, "#121217");
  sky.addColorStop(1, "#1f1c24");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  c.save();
  const z = 1 + 0.06 * (t / DEMO_DURATION);
  c.translate(W / 2, H * 0.55);
  c.scale(z, z);
  c.translate(-W / 2, -H * 0.55);

  c.fillStyle = "#1d1d23";
  for (const [bx, bw, top] of s.buildings) c.fillRect(bx, top, bw, HORIZON - top);
  for (const [wx, wy, ph, a] of s.windows) {
    c.fillStyle = `rgba(237,217,173,${a * (0.85 + 0.15 * Math.sin(t * 1.3 + ph))})`;
    c.fillRect(wx, wy, 6, 4);
  }
  for (const [nx, ny, nw, nh, col] of s.neons) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 2 + nx);
    for (let k = 8; k > 0; k--) {
      c.fillStyle = `rgba(${col},${0.03 * pulse})`;
      rr(c, nx - k * 2, ny - k * 2, nw + k * 4, nh + k * 4, 3 + k * 2);
    }
    c.fillStyle = `rgba(${col},${0.85 * pulse})`;
    rr(c, nx, ny, nw, nh, 3);
  }

  const st = c.createLinearGradient(0, HORIZON, 0, H);
  st.addColorStop(0, "#17171c");
  st.addColorStop(1, "#0d0d10");
  c.fillStyle = st;
  c.fillRect(-50, HORIZON, W + 100, H);
  for (const [nx, , nw, , col] of s.neons) {
    for (let k = 0; k < 16; k++) {
      c.fillStyle = `rgba(${col},${0.22 * (1 - k / 16)})`;
      c.fillRect(nx + 3 * Math.sin(t * 3 + k * 0.9 + nx), HORIZON + 4 + k * 11, nw, 5);
    }
  }
  c.restore();

  c.strokeStyle = "#fff";
  c.lineWidth = 0.8;
  c.lineCap = "round";
  for (const [dx, dy, ln, a] of s.drops) {
    const y = ((dy + t * 700 * (ln / 22)) % (H + 40)) - 40;
    const x = dx - y * 0.12;
    c.globalAlpha = a;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - ln * 0.12, y + ln);
    c.stroke();
  }
  c.globalAlpha = 1;

  const v = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.55)");
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
}

export default function DemoClip({
  playing = false,
  still = false,
  onTime,
  label,
}: {
  playing?: boolean;
  still?: boolean;
  onTime?: (t: number) => void;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(2.5);
  const scene = useRef<Scene | null>(null);
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    const c = cv.getContext("2d");
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.current ??= makeScene();
    draw(c, scene.current, time.current);
    if (still || !playing) return;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      time.current = (time.current + (now - last) / 1000) % DEMO_DURATION;
      last = now;
      draw(c, scene.current!, time.current);
      onTimeRef.current?.(time.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, still]);

  return (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: "100%", height: "100%", display: "block", objectFit: "cover" }}
    />
  );
}
