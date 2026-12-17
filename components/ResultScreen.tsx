"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import { CheckIcon, DownloadIcon, PlayIcon, RemixIcon, ShareIcon } from "./Icons";
import DemoClip, { DEMO_DURATION } from "./DemoClip";
import { getVideo, type Video } from "@/lib/videos";
import { haptic } from "@/lib/feel";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ResultScreen() {
  const id = useSearchParams().get("id");
  const [video, setVideo] = useState<Video | undefined>();
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_DURATION);
  const [toast, setToast] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setVideo(getVideo(id));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const src = video?.url;

  const toggle = () => {
    haptic();
    const el = videoRef.current;
    if (src && el) {
      if (el.paused) el.play().catch(() => setPlaying(false));
      else el.pause();
      return;
    }
    setPlaying((p) => !p);
  };

  const share = async () => {
    haptic();
    const link = src ?? window.location.href;
    const data = { title: "Made with Velune", text: video?.prompt ?? "A video made with Velune", url: link };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(link);
      setToast("Link copied");
    } catch {
      /* user closed the share sheet */
    }
  };

  const prompt = video?.prompt ?? "Rainy Tokyo at night, neon on wet streets";

  return (
    <div className="screen">
      <TopBar title="Your video" />

      <div className="player">
        {src ? (
          <video
            ref={videoRef}
            className="player-video"
            src={src}
            playsInline
            preload="auto"
            loop
            aria-label={`Video: ${prompt}`}
            onClick={toggle}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || DEMO_DURATION)}
          />
        ) : (
          <button type="button" className="clip-tap" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>
            <DemoClip playing={playing} onTime={setTime} label={`Video: ${prompt}`} />
          </button>
        )}
        {!playing && (
          <button type="button" className="play" aria-label="Play video" onClick={toggle}>
            <PlayIcon />
          </button>
        )}
        <div className="scrub" aria-hidden="true">
          <div className="scrub-track">
            <div className="scrub-fill" style={{ width: `${Math.min(100, (time / duration) * 100)}%` }} />
          </div>
          <div className="scrub-time">
            <span>{fmt(time)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>

      <p className="caption rise" style={{ animationDelay: "60ms" }}>
        {prompt}
      </p>
      <p className="demo-note rise" style={{ animationDelay: "90ms" }}>
        {src ? "Made with MiniMax H3" : "Demo mode · this is a sample video"}
      </p>

      <div className="result-actions rise" style={{ animationDelay: "120ms" }}>
        {src ? (
          <a className="action" href={src} download={`velune-${video?.id}.mp4`} target="_blank" rel="noreferrer" onClick={() => haptic()}>
            <span className="action-circle dark">
              <DownloadIcon />
            </span>
            Save
          </a>
        ) : (
          <button
            type="button"
            className="action"
            onClick={() => {
              haptic();
              setToast("Saving turns on with real videos");
            }}
          >
            <span className="action-circle dark">
              <DownloadIcon />
            </span>
            Save
          </button>
        )}
        <button type="button" className="action" onClick={share}>
          <span className="action-circle">
            <ShareIcon />
          </span>
          Share
        </button>
        <Link className="action" href={`/?prompt=${encodeURIComponent(prompt)}`} onClick={() => haptic()}>
          <span className="action-circle">
            <RemixIcon />
          </span>
          Remix
        </Link>
      </div>

      {toast && (
        <div className="toast" role="status">
          <CheckIcon size={14} color="#fff" />
          {toast}
        </div>
      )}
    </div>
  );
}
