"use client";

import { useState } from "react";
import type { Video } from "@/lib/videos";

// One tidy block used under the loading panel and under the finished video:
// a row of small setting chips, then the prompt (two lines, tap to read all).
export default function VideoInfo({
  video,
  prompt,
  real,
  wide = false,
}: {
  video?: Video;
  prompt: string;
  real: boolean;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chips = [
    video?.length ?? "10s",
    video?.aspect ?? "9:16",
    video?.quality === "fast" ? "Fast" : "HD",
    video?.camera,
    video?.refs ? `${video.refs} ref${video.refs > 1 ? "s" : ""}` : undefined,
  ].filter(Boolean) as string[];

  return (
    <div className={`vinfo ${wide ? "is-wide" : ""}`}>
      <div className="vchips">
        {chips.map((c) => (
          <span key={c}>{c}</span>
        ))}
        <span className="vchip-model">{real ? "MiniMax H3" : "Demo"}</span>
      </div>
      <button
        type="button"
        className={`vprompt ${open ? "is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {prompt}
      </button>
    </div>
  );
}
