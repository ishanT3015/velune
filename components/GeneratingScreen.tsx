"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import TopBar from "./TopBar";
import { getVideo, markDone, type Video } from "@/lib/videos";

const DEMO_MS = 7000; // fake render time
const MOON = 180;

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

      <section className="center-stage" aria-live="polite">
        <div
          className="moon"
          role="progressbar"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div className="moon-shade" style={{ ["--shade" as string]: `${progress * MOON}px` }} />
        </div>
        <h1 className="display sm">
          Creating your
          <br />
          video
        </h1>
        <p className="sub">Usually under a minute. You can leave — we&apos;ll keep going.</p>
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
