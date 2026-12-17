type P = { size?: number; color?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  "aria-hidden": true,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const MoonIcon = ({ size = 20, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.5}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
  </svg>
);

export const GridIcon = ({ size = 18, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.5}>
    <rect x="4" y="4" width="7" height="7" rx="2" />
    <rect x="13" y="4" width="7" height="7" rx="2" />
    <rect x="4" y="13" width="7" height="7" rx="2" />
    <rect x="13" y="13" width="7" height="7" rx="2" />
  </svg>
);

export const BackIcon = ({ size = 18, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.7}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const ImageIcon = ({ size = 18, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.6}>
    <rect x="3.5" y="5" width="17" height="14" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M20.5 15.5l-4.5-4.5-8 8" />
  </svg>
);

export const ChevronIcon = ({ size = 12, color = "#6E6E73" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const CheckIcon = ({ size = 16, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2}>
    <path d="M5 12l5 5 9-10" />
  </svg>
);

export const UpIcon = ({ size = 18, color = "#fff" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);

export const XIcon = ({ size = 10, color = "#fff" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={3}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const PlayIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff" aria-hidden>
    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
  </svg>
);

export const DownloadIcon = ({ size = 18, color = "#fff" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.8}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);

export const ShareIcon = ({ size = 18, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.8}>
    <path d="M12 15V4M7 9l5-5 5 5M5 14v5h14v-5" />
  </svg>
);

export const RemixIcon = ({ size = 18, color = "#111" }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={1.8}>
    <path d="M4 12a8 8 0 0 1 14-5.3M20 4v5h-5M20 12a8 8 0 0 1-14 5.3M4 20v-5h5" />
  </svg>
);
