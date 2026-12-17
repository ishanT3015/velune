"use client";

import { useId } from "react";

// Velune icon set: one 24px grid, 1.5 strokes, round caps and joins.

type P = { size?: number; color?: string; stroke?: number };

const line = (size: number, color: string, stroke: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: stroke,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
});

// Brand mark: a moon phase in holographic foil — chrome base, drifting rainbow film,
// fine diffraction lines and a light sweep, like a holo sticker catching light.
export const MoonMark = ({ size = 26 }: P) => {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `${n}${u}`;
  const shape = { cx: 12, cy: 12, r: 9.5 };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false}>
      <defs>
        <radialGradient id={id("chrome")} cx="8.5" cy="7.5" r="15" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.4" stopColor="#D3D6DF" />
          <stop offset="1" stopColor="#6F7484" />
        </radialGradient>
        <linearGradient id={id("film")} x1="0" y1="0" x2="11" y2="11" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
          <stop offset="0" stopColor="#FF2FB0" />
          <stop offset="0.18" stopColor="#FFB300" />
          <stop offset="0.36" stopColor="#B6FF3B" />
          <stop offset="0.52" stopColor="#14F1C8" />
          <stop offset="0.7" stopColor="#1EA7FF" />
          <stop offset="0.86" stopColor="#7A4DFF" />
          <stop offset="1" stopColor="#FF2FB0" />
          <animateTransform attributeName="gradientTransform" type="translate" values="0 0; 11 11; 0 0" dur="5s" repeatCount="indefinite" />
        </linearGradient>
        <linearGradient id={id("sweep")} x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.38" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" values="-26 26; 26 -26; 26 -26" keyTimes="0; 0.55; 1" dur="4.2s" repeatCount="indefinite" />
        </linearGradient>
        <pattern id={id("lines")} width="0.45" height="0.45" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <rect width="0.14" height="0.45" fill="#fff" fillOpacity="0.4" />
        </pattern>
        <radialGradient id={id("spec")} cx="8" cy="6.5" r="6" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={id("moon")}>
          <rect width="24" height="24" fill="#fff" />
          <circle cx="16.2" cy="9.4" r="7.2" fill="#000" />
        </mask>
      </defs>
      <circle {...shape} fill="none" stroke="#111" strokeOpacity="0.12" strokeWidth="0.5" />
      <g mask={`url(#${id("moon")})`}>
        <circle {...shape} fill={`url(#${id("chrome")})`} />
        <circle {...shape} fill={`url(#${id("film")})`} opacity="0.95" style={{ mixBlendMode: "hard-light" }} />
        <circle {...shape} fill={`url(#${id("film")})`} opacity="0.55" style={{ mixBlendMode: "color-dodge" }} />
        <circle {...shape} fill={`url(#${id("lines")})`} style={{ mixBlendMode: "overlay" }} />
        <circle {...shape} fill={`url(#${id("spec")})`} />
        <circle {...shape} fill={`url(#${id("sweep")})`} style={{ mixBlendMode: "screen" }} />
        <circle cx="12" cy="12" r="9.2" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.35" />
        <circle {...shape} fill="none" stroke="#3A3E4A" strokeOpacity="0.35" strokeWidth="0.35" />
      </g>
    </svg>
  );
};

export const GridIcon = ({ size = 18, color = "#111", stroke = 1.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="3.25" />
  </svg>
);

export const BackIcon = ({ size = 18, color = "#111", stroke = 1.75 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
);

export const PhotoPlusIcon = ({ size = 19, color = "#111", stroke = 1.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 20H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" />
    <circle cx="9" cy="9" r="1.5" />
    <path d="m4.5 16.5 4-4a1.6 1.6 0 0 1 2.2 0l3.3 3.3" />
    <path d="M18.5 15.5v5M16 18h5" />
  </svg>
);

export const PlusIcon = ({ size = 19, color = "#111", stroke = 1.75 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 5.5v13M5.5 12h13" />
  </svg>
);

export const ChevronIcon = ({ size = 13, color = "#6E6E73", stroke = 1.75 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
  </svg>
);

export const CheckIcon = ({ size = 16, color = "#111", stroke = 2 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const ArrowUpIcon = ({ size = 18, color = "#fff", stroke = 2 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 19V5.5M6.5 11 12 5.5 17.5 11" />
  </svg>
);

export const XIcon = ({ size = 10, color = "#fff", stroke = 2.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
  </svg>
);

export const PlayIcon = ({ size = 22, color = "#fff" }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false}>
    <path d="M8.5 6.3v11.4a1 1 0 0 0 1.5.86l9.3-5.7a1 1 0 0 0 0-1.72L10 5.44a1 1 0 0 0-1.5.86Z" fill={color} />
  </svg>
);

export const DownloadIcon = ({ size = 19, color = "#fff", stroke = 1.75 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
  </svg>
);

export const ShareIcon = ({ size = 19, color = "#111", stroke = 1.6 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 14.5V3.5M8 7.5l4-4 4 4" />
    <path d="M8 10.5H7a2.5 2.5 0 0 0-2.5 2.5v5A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5v-5a2.5 2.5 0 0 0-2.5-2.5h-1" />
  </svg>
);

export const RemixIcon = ({ size = 19, color = "#111", stroke = 1.6 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M19.5 11a7.5 7.5 0 0 0-13-4.2L4.5 9" />
    <path d="M4.5 4.5V9H9" />
    <path d="M4.5 13a7.5 7.5 0 0 0 13 4.2l2-2.2" />
    <path d="M19.5 19.5V15H15" />
  </svg>
);

export const SparkleIcon = ({ size = 18, color = "#111", stroke = 1.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M12 3.5c.5 3.8 2.7 6 6.5 6.5-3.8.5-6 2.7-6.5 6.5-.5-3.8-2.7-6-6.5-6.5 3.8-.5 6-2.7 6.5-6.5Z" />
    <path d="M18.5 15.5c.2 1.4 1 2.2 2.5 2.5-1.5.3-2.3 1.1-2.5 2.5-.2-1.4-1-2.2-2.5-2.5 1.5-.3 2.3-1.1 2.5-2.5Z" />
  </svg>
);

export const BellIcon = ({ size = 17, color = "#111", stroke = 1.6 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M6.5 10a5.5 5.5 0 1 1 11 0c0 4.3 1.8 5.8 1.8 5.8H4.7s1.8-1.5 1.8-5.8Z" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </svg>
);

export const PauseIcon = ({ size = 22, color = "#fff" }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false}>
    <rect x="7" y="5.5" width="3.6" height="13" rx="1.2" fill={color} />
    <rect x="13.4" y="5.5" width="3.6" height="13" rx="1.2" fill={color} />
  </svg>
);

export const ImagesIcon = ({ size = 19, color = "#111", stroke = 1.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <rect x="7" y="3.5" width="13.5" height="13.5" rx="3" />
    <path d="M17 20.5H7a3.5 3.5 0 0 1-3.5-3.5V7" />
    <circle cx="11.5" cy="8" r="1.3" />
    <path d="m7.5 15 3.3-3.3a1.4 1.4 0 0 1 2 0L17 16" />
  </svg>
);

export const CameraIcon = ({ size = 19, color = "#111", stroke = 1.5 }: P) => (
  <svg {...line(size, color, stroke)}>
    <rect x="3" y="6.5" width="12.5" height="11" rx="3" />
    <path d="m15.5 10.5 4.2-2.4a.8.8 0 0 1 1.3.7v6.4a.8.8 0 0 1-1.3.7l-4.2-2.4" />
  </svg>
);

export const TrashIcon = ({ size = 15, color = "#fff", stroke = 1.75 }: P) => (
  <svg {...line(size, color, stroke)}>
    <path d="M5 7h14M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7M7 7l.8 11.2A2 2 0 0 0 9.8 20h4.4a2 2 0 0 0 2-1.8L17 7" />
  </svg>
);

export const SoundIcon = ({ size = 17, color = "#fff", stroke = 1.75, muted = false }: P & { muted?: boolean }) => (
  <svg {...line(size, color, stroke)}>
    <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
    {muted ? <path d="m16 9.5 5 5M21 9.5l-5 5" /> : <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
