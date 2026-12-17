"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import { DownloadIcon, PlayIcon, RemixIcon, ShareIcon } from "./Icons";
import { getVideo, SAMPLE, type Video } from "@/lib/videos";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ResultScreen() {
  const id = useSearchParams().get("id");
  const [video, setVideo] = useState<Video | undefined>();
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(10);
  const [toast, setToast] = useState<string | null>(null);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setVideo(getVideo(id));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  const share = async () => {
    const data = { title: "Made with Velune", text: video?.prompt ?? "A video made with Velune", url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setToast("Link copied");
    } catch {
      /* user closed the share sheet */
    }
  };

  const prompt = video?.prompt ?? "Rainy Tokyo at night, neon on wet streets";

  return (
    <>
      <TopBar title="Your video" />

      <div className="player">
        <video
          ref={ref}
          src={SAMPLE.src}
          poster={SAMPLE.poster}
          playsInline
          loop
          preload="metadata"
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 10)}
          aria-label={`Video: ${prompt}`}
        />
        {!playing && (
          <button type="button" className="play" aria-label="Play video" onClick={toggle}>
            <PlayIcon />
          </button>
        )}
        <div className="scrub" aria-hidden="true">
          <div className="scrub-track">
            <div className="scrub-fill" style={{ width: `${(time / duration) * 100}%` }} />
          </div>
          <div className="scrub-time">
            <span>{fmt(time)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>

      <p className="caption">{prompt}</p>
      <p className="demo-note">Demo mode · this is a sample video</p>

      <div className="result-actions">
        <a className="action" href={SAMPLE.src} download="velune-video.mp4">
          <span className="action-circle dark">
            <DownloadIcon />
          </span>
          Save
        </a>
        <button type="button" className="action" onClick={share}>
          <span className="action-circle">
            <ShareIcon />
          </span>
          Share
        </button>
        <Link className="action" href={`/?prompt=${encodeURIComponent(prompt)}`}>
          <span className="action-circle">
            <RemixIcon />
          </span>
          Remix
        </Link>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
