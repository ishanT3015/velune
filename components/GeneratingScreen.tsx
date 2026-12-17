"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import { getVideo, markDone, type Video } from "@/lib/videos";

const DEMO_MS = 7000; // fake render time

// Vertical sine edge for the liquid front; 440px tall = 2 loops of a 220px box,
// so sliding it up by 220px repeats seamlessly.
function wavePath(amp: number, period: number, phase: number) {
  let d = "M0 0";
  for (let y = 0; y <= 440; y += 4) {
    const x = 8 + amp * (1 + Math.sin((2 * Math.PI * y) / period + phase));
    d += ` L${x.toFixed(2)} ${y}`;
  }
  return d + " L0 440 Z";
}
const WAVE_A = wavePath(5, 110, 0);
const WAVE_B = wavePath(7, 146.67, 1.6);

export default function GeneratingScreen() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [video, setVideo] = useState<Video | undefined>();
  const [progress, setProgress] = useState(0);
  const [notify, setNotify] = useState(false);
  const notifyRef = useRef(false);

  useEffect(() => {
    setVideo(getVideo(id));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const start = performance.now();
    const timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / DEMO_MS);
      setProgress(p);
      if (p >= 1) {
        window.clearInterval(timer);
        markDone(id);
        if (notifyRef.current && "Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("Your Velune video is ready");
          } catch {
            /* some phones only allow notifications from an installed app */
          }
        }
        router.replace(`/video?id=${id}`);
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [id, router]);

  const askNotify = async () => {
    notifyRef.current = true;
    setNotify(true);
    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        /* ignore */
      }
    }
  };

  const pct = Math.floor(progress * 100);
  const stage = pct < 12 ? "Writing the shot" : pct < 88 ? "Rendering frames" : pct < 100 ? "Adding sound" : "Done";
  const secsLeft = Math.ceil(((1 - progress) * DEMO_MS) / 1000);
  const left = pct >= 100 ? "Opening…" : `About ${secsLeft}s left`;

  if (!id) {
    return (
      <>
        <TopBar title="Velune" brand />
        <div className="empty">
          <p className="sub">Nothing is being created right now.</p>
          <Link className="dark-btn" href="/">
            Make a video
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="Velune" brand />

      <section className="center-stage">
        <h1 className="gen-title">Creating your video</h1>
        <div
          className="fillbox"
          role="progressbar"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="fillbox-fill" style={{ width: `${pct}%` }} />
          {pct > 0 && pct < 100 && (
            <div className="wave-front" style={{ left: `${pct}%` }} aria-hidden="true">
              <svg className="wave wave-back" width="28" height="440" viewBox="0 0 28 440">
                <path d={WAVE_B} />
              </svg>
              <svg className="wave wave-main" width="28" height="440" viewBox="0 0 28 440">
                <path d={WAVE_A} />
              </svg>
            </div>
          )}
          <span className="fillbox-num" aria-hidden="true">
            {pct}
            <small>%</small>
          </span>
        </div>
        <div className="stage-row" aria-live="polite">
          <span>{stage}</span>
          <span>{left}</span>
        </div>
        <p className="sub">You can leave this screen — we&apos;ll keep going.</p>
      </section>

      {video && (
        <div className="card">
          <p>{video.prompt}</p>
          <p className="meta">
            {video.length} · 9:16 · {video.model}
            {video.hasImage ? " · From your photo" : ""}
          </p>
        </div>
      )}

      <div className="actions-col">
        <button type="button" className="wide-btn" onClick={askNotify} disabled={notify}>
          {notify ? "We'll let you know" : "Notify me when it's ready"}
        </button>
      </div>
    </>
  );
}
