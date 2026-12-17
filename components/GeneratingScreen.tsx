"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import AsciiField from "./AsciiField";
import { BellIcon, CheckIcon } from "./Icons";
import { getVideo, markDone, type Video } from "@/lib/videos";
import { haptic } from "@/lib/feel";

const DEMO_MS = 7000; // fake render time

const STEPS = [
  { label: "Writing the shot", until: 12 },
  { label: "Rendering frames", until: 88 },
  { label: "Adding sound", until: 100 },
];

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
    let lastStep = 0;
    const timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / DEMO_MS);
      setProgress(p);
      const step = STEPS.findIndex((s) => p * 100 < s.until);
      if (step !== lastStep) {
        lastStep = step;
        haptic(6);
      }
      if (p >= 1) {
        window.clearInterval(timer);
        markDone(id);
        haptic(20);
        if (notifyRef.current && "Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("Your Velune video is ready");
          } catch {
            /* some phones only allow notifications from an installed app */
          }
        }
        window.setTimeout(() => router.replace(`/video?id=${id}`), 260);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [id, router]);

  const askNotify = async () => {
    haptic();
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
  const done = pct >= 100;
  const secsLeft = Math.ceil(((1 - progress) * DEMO_MS) / 1000);
  const step = done ? "Done" : (STEPS.find((s) => pct < s.until) ?? STEPS[2]).label;

  if (!id) {
    return (
      <div className="screen">
        <TopBar title="Velune" brand />
        <div className="empty">
          <p className="sub">Nothing is being created right now.</p>
          <Link className="dark-btn tap" href="/">
            Make a video
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title="Velune" brand />

      <section className="gen">
        <div
          className="gen-panel"
          role="progressbar"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <AsciiField progress={progress} />
          <div className="gen-hud">
            <span className="gen-pct">
              {pct}
              <small>%</small>
            </span>
            <span className="gen-step" aria-live="polite">
              {step}
            </span>
          </div>
          <div className="gen-bar">
            <div className="gen-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {video && (
          <div className="gen-prompt">
            <p>{video.prompt}</p>
            <span>
              {video.length} · 9:16 · {video.model}
              {video.hasImage ? " · From your photo" : ""}
            </span>
          </div>
        )}
      </section>

      <footer className="gen-foot">
        <span>{done ? "Opening…" : `About ${secsLeft}s left · you can leave`}</span>
        <button type="button" className="mini-btn tap" onClick={askNotify} disabled={notify}>
          {notify ? <CheckIcon size={14} color="#5F5F64" /> : <BellIcon size={15} />}
          {notify ? "We'll notify you" : "Notify me"}
        </button>
      </footer>
    </div>
  );
}
