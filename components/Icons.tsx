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

// Brand mark: holographic moon phase. Colors drift slowly (see .holo in globals.css).
export const MoonMark = ({ size = 22 }: P) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className="holo" width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false}>
      <defs>
        <linearGradient id={`hg${id}`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8E7BFF" />
          <stop offset="0.28" stopColor="#5DC9FF" />
          <stop offset="0.5" stopColor="#6FE3B8" />
          <stop offset="0.72" stopColor="#FFC978" />
          <stop offset="1" stopColor="#FF8DCF" />
        </linearGradient>
        <radialGradient id={`hs${id}`} cx="8" cy="7" r="10" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`hm${id}`}>
          <rect width="24" height="24" fill="#fff" />
          <circle cx="16.2" cy="9.4" r="7.2" fill="#000" />
        </mask>
      </defs>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="#111" strokeOpacity="0.14" strokeWidth="0.6" />
      <g mask={`url(#hm${id})`}>
        <circle cx="12" cy="12" r="9.5" fill={`url(#hg${id})`} />
        <circle cx="12" cy="12" r="9.5" fill={`url(#hs${id})`} />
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
