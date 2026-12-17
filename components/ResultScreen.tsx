"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import { CheckIcon, DownloadIcon, PauseIcon, PlayIcon, RemixIcon, ShareIcon, SoundIcon, SparkleIcon } from "./Icons";
import DemoClip, { DEMO_DURATION } from "./DemoClip";
import { getVideo, type Video } from "@/lib/videos";
import { haptic } from "@/lib/feel";

// First few words of the prompt, used as the page title.
function shortTitle(prompt: string) {
  const words = prompt.replace(/[.,!?;:]+$/g, "").split(/\s+/);
  const t = words.slice(0, 4).join(" ");
  return words.length > 4 || t.length > 26 ? `${t.slice(0, 26).trim()}…` : t;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ResultScreen() {
  const id = useSearchParams().get("id");
  const [video, setVideo] = useState<Video | undefined>(() => (id ? getVideo(id) : undefined));
  const [loaded, setLoaded] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_DURATION);
  const [muted, setMuted] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setVideo(getVideo(id));
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // controls fade away while playing, come back on tap
  const wake = () => {
    setShowControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowControls(false), 2200);
  };
  useEffect(() => {
    if (!playing) {
      window.clearTimeout(hideTimer.current);
      setShowControls(true);
    } else wake();
    return () => window.clearTimeout(hideTimer.current);
  }, [playing]);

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

  const seekTo = (clientX: number) => {
    const track = trackRef.current;
    const el = videoRef.current;
    if (!track || !el || !src) return;
    const r = track.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * (el.duration || duration);
    el.currentTime = t;
    setTime(t);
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

  if (loaded && id && !video) {
    return (
      <div className="screen">
        <TopBar title="Your video" />
        <div className="empty">
          <span className="empty-halo" aria-hidden="true" />
          <span className="empty-badge pop">
            <SparkleIcon size={22} />
          </span>
          <div>
            <p className="empty-title">Video not found</p>
            <p className="sub" style={{ margin: "6px 0 0" }}>
              It may have been made on another device.
            </p>
          </div>
          <Link className="dark-btn tap" href="/library">
            Your videos
          </Link>
        </div>
      </div>
    );
  }

  const prompt = video?.prompt ?? "Rainy Tokyo at night, neon on wet streets";
  const pct = Math.min(100, (time / duration) * 100);
  const meta = [video?.length, video?.aspect ?? "9:16", video?.quality === "fast" ? "Fast" : "HD", video?.camera, src ? "Made with MiniMax H3" : "Demo · sample video"]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="screen result">
      <TopBar title={shortTitle(prompt)} back="/library" />

      <div className={`player ${video?.aspect === "16:9" ? "is-wide" : ""} ${showControls ? "" : "controls-hidden"}`} onPointerMove={() => playing && wake()}>
        {src ? (
          <video
            ref={videoRef}
            className="player-video"
            src={src}
            poster={`${src}&thumb=1`}
            playsInline
            preload="auto"
            loop
            muted={muted}
            aria-label={`Video: ${prompt}`}
            onClick={() => (playing && !showControls ? wake() : toggle())}
            onPlay={() => setPlaying(true)}
            onWaiting={() => setBuffering(true)}
            onPlaying={() => setBuffering(false)}
            onCanPlay={() => setBuffering(false)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => !scrubbing && setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || DEMO_DURATION)}
          />
        ) : (
          <button type="button" className="clip-tap" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>
            <DemoClip playing={playing} onTime={setTime} label={`Video: ${prompt}`} />
          </button>
        )}

        <div className="player-shade" aria-hidden="true" />
        {buffering && <span className="player-buffer" aria-label="Loading video" />}

        <button type="button" className={`play ${playing ? "is-playing" : ""}`} aria-label={playing ? "Pause video" : "Play video"} onClick={toggle}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>

        {src && (
          <button
            type="button"
            className="sound-btn tap"
            aria-label={muted ? "Turn sound on" : "Mute"}
            onClick={() => {
              haptic();
              setMuted((m) => !m);
            }}
          >
            <SoundIcon muted={muted} />
          </button>
        )}

        <div className="scrub">
          <div
            ref={trackRef}
            className={`scrub-hit ${scrubbing ? "is-scrubbing" : ""}`}
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            onPointerDown={(e) => {
              if (!src) return;
              setScrubbing(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              seekTo(e.clientX);
              haptic(4);
            }}
            onPointerMove={(e) => scrubbing && seekTo(e.clientX)}
            onPointerUp={() => setScrubbing(false)}
            onPointerCancel={() => setScrubbing(false)}
          >
            <div className="scrub-track">
              <div className="scrub-fill" style={{ width: `${pct}%` }} />
            </div>
            {src && <span className="scrub-knob" style={{ left: `${pct}%` }} />}
          </div>
          <div className="scrub-time">
            <span>{fmt(time)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>

      <div className="result-info rise" style={{ animationDelay: "60ms" }}>
        <p className="caption">{prompt}</p>
        <p className="result-meta">{meta}</p>
      </div>

      <div className="result-bar rise" style={{ animationDelay: "120ms" }}>
        {src ? (
          <a className="save-btn tap" href={src} download={`velune-${video?.id}.mp4`} target="_blank" rel="noreferrer" onClick={() => haptic()}>
            <DownloadIcon />
            Save video
          </a>
        ) : (
          <button
            type="button"
            className="save-btn tap"
            onClick={() => {
              haptic();
              setToast("Saving turns on with real videos");
            }}
          >
            <DownloadIcon />
            Save video
          </button>
        )}
        <button type="button" className="square-btn tap" onClick={share}>
          <ShareIcon />
          <span>Share</span>
        </button>
        <Link className="square-btn tap" href={`/?prompt=${encodeURIComponent(prompt)}`} onClick={() => haptic()}>
          <RemixIcon />
          <span>Redo</span>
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
