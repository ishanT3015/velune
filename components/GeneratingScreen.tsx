"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import TopBar from "./TopBar";
import AsciiField from "./AsciiField";
import { RemixIcon as RetryIcon, SparkleIcon } from "./Icons";
import { getVideo, markDone, markFailed, updateVideo, type Video } from "@/lib/videos";
import { haptic } from "@/lib/feel";
import { go } from "@/lib/nav";

const DEMO_MS = 7000; // fake render time in demo mode

// Real mode: rough render time on one warm B200 (FastH3 benchmarks + upload), in seconds.
const RENDER_SECS: Record<string, number> = { "5s": 22, "10s": 38, "15s": 55 };
const BOOT_SHARE = 0.12; // part of the bar used while the GPU wakes up
const POLL_MS = 2500;

const DEMO_STEPS = [
  { label: "Writing the shot", until: 12 },
  { label: "Rendering frames", until: 88 },
  { label: "Adding sound", until: 100 },
];

type Phase = "queued" | "running" | "done" | "failed";

// Videos whose prompt is being sent right now (stops a double send if the screen remounts).
const starting = new Set<string>();

// Turn backend errors into a reason people can act on.
function friendlyError(raw?: string) {
  const e = (raw ?? "").toLowerCase();
  if (e.includes("out of memory") || e.includes("oom")) return "The GPU ran out of room. Try a shorter video.";
  if (e.includes("timeout") || e.includes("timed out")) return "That took too long to render. Try again.";
  if (e.includes("lost")) return "This video was lost on the server. Make it again.";
  if (e.includes("blocked") || e.includes("safety") || e.includes("moderat")) return "That prompt was blocked. Try wording it differently.";
  return "The GPU hit a snag. Try again in a moment.";
}

export default function GeneratingScreen() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  // These screens only render in the browser (useSearchParams inside Suspense), so localStorage is safe here.
  const [video, setVideo] = useState<Video | undefined>(() => (id ? getVideo(id) : undefined));
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>("queued");
  const [secsLeft, setSecsLeft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);
  const [loaded, setLoaded] = useState(true);

  const finish = (videoId: string, url?: string) => {
    markDone(videoId, url);
    haptic(20);
    window.setTimeout(() => go(router, `/video?id=${videoId}`, true), 260);
  };

  useEffect(() => {
    if (!id) return;
    const v = getVideo(id);
    setVideo(v);
    setLoaded(true);
    if (!v) return;
    if (v.status === "done") {
      router.replace(`/video?id=${id}`);
      return;
    }
    if (v.status === "failed") {
      setPhase("failed");
      setError(v.error ?? "Something went wrong.");
      return;
    }

    // Demo mode: a fixed fake timer.
    if (!v.real) {
      const start = performance.now();
      let lastStep = 0;
      const timer = window.setInterval(() => {
        const p = Math.min(1, (performance.now() - start) / DEMO_MS);
        setProgress(p);
        setPhase(p >= 1 ? "done" : "running");
        setSecsLeft(Math.ceil(((1 - p) * DEMO_MS) / 1000));
        const step = DEMO_STEPS.findIndex((s) => p * 100 < s.until);
        if (step !== lastStep) {
          lastStep = step;
          haptic(6);
        }
        if (p >= 1) {
          window.clearInterval(timer);
          finish(id);
        }
      }, 100);
      return () => window.clearInterval(timer);
    }

    // Real mode: poll the backend; smooth the bar locally between polls.
    const expected = RENDER_SECS[v.length] ?? 38;
    const bootStart = Date.now();
    let runStart: number | null = null;
    let state: Phase = "queued";
    let stopped = false;

    const tick = window.setInterval(() => {
      if (state === "queued") {
        const t = (Date.now() - bootStart) / 1000;
        setProgress(BOOT_SHARE * (1 - Math.exp(-t / 50)));
        setSecsLeft(null);
      } else if (state === "running" && runStart) {
        const r = (Date.now() - runStart) / 1000 / expected;
        const p = r < 1 ? BOOT_SHARE + (0.95 - BOOT_SHARE) * r : 0.95 + 0.04 * (1 - Math.exp(-(r - 1) * 3));
        setProgress((prev) => Math.max(prev, p));
        setSecsLeft(Math.max(1, Math.ceil(expected - (Date.now() - runStart) / 1000)));
      }
    }, 100);

    let jobId = v.jobId;

    const fail = (msg: string) => {
      state = "failed";
      stopped = true;
      markFailed(id, msg);
      setPhase("failed");
      setError(msg);
      haptic(30);
    };

    // Send the prompt from here, so the loading screen shows instantly after tapping generate.
    const startJob = async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: v.sendPrompt ?? v.prompt,
            length: v.length,
            aspect: v.aspect ?? "9:16",
            quality: v.quality ?? "hd",
          }),
        });
        const data = (await res.json()) as { id?: string; error?: string };
        if (!res.ok || !data.id) throw new Error(data.error || "Couldn't start your video. Try again.");
        jobId = data.id;
        updateVideo(id, { jobId });
        return true;
      } catch (e) {
        fail(e instanceof Error ? e.message : "Couldn't start your video. Try again.");
        return false;
      }
    };

    const poll = async () => {
      if (stopped) return;
      try {
        const res = await fetch(`/api/status?id=${jobId}`, { cache: "no-store" });
        const d = (await res.json()) as { status?: string; started?: number; now?: number; url?: string; error?: string };
        if (d.status === "running" && state !== "running") {
          state = "running";
          setPhase("running");
          haptic(6);
          const behind = d.started && d.now ? Math.max(0, d.now - d.started) * 1000 : 0;
          runStart = Date.now() - behind;
        } else if (d.status === "done") {
          state = "done";
          setPhase("done");
          setProgress(1);
          stopped = true;
          finish(id, d.url);
          return;
        } else if (d.status === "failed") {
          fail(friendlyError(d.error));
          return;
        }
      } catch {
        /* network blip: keep polling */
      }
      if (!stopped) window.setTimeout(poll, POLL_MS);
    };
    if (jobId) poll();
    else if (!starting.has(id)) {
      starting.add(id);
      startJob().then((ok) => {
        if (ok && !stopped) poll();
      });
    } else {
      // already being sent (screen remounted): wait for the job id to land, then poll
      const wait = window.setInterval(() => {
        const j = getVideo(id)?.jobId;
        if (j || stopped) {
          window.clearInterval(wait);
          if (j && !stopped) {
            jobId = j;
            poll();
          }
        }
      }, 300);
    }

    return () => {
      stopped = true;
      window.clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const pct = Math.floor(progress * 100);
  const done = phase === "done";
  const real = Boolean(video?.real);

  let step: string;
  if (done) step = "Done";
  else if (real) step = phase === "queued" ? "Getting ready" : pct < 88 ? "Rendering frames" : "Adding sound";
  else step = (DEMO_STEPS.find((s) => pct < s.until) ?? DEMO_STEPS[2]).label;

  let footText: string;
  if (done) footText = "Opening…";
  else if (phase === "queued" && real) footText = "Usually under a minute · you can leave";
  else footText = secsLeft ? `About ${secsLeft}s left · you can leave` : "Starting…";

  if (id && !loaded) return <div className="screen" />;

  if (!id || !video) {
    return (
      <div className="screen">
        <TopBar title="Velune" brand />
        <div className="empty">
          <span className="empty-halo" aria-hidden="true" />
          <span className="empty-badge pop">
            <SparkleIcon size={22} />
          </span>
          <div>
            <p className="empty-title">Nothing rendering</p>
            <p className="sub" style={{ margin: "6px 0 0" }}>
              Start a video and it shows up here.
            </p>
          </div>
          <Link className="dark-btn tap" href="/">
            Make a video
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="screen">
        <TopBar title="Velune" brand />
        <div className="empty">
          <span className="empty-halo is-warm" aria-hidden="true" />
          <span className="empty-badge pop">
            <RetryIcon />
          </span>
          <div>
            <p className="empty-title">That didn&apos;t work</p>
            <p className="sub" style={{ margin: "6px 0 0" }}>
              {error}
            </p>
          </div>
          <Link className="dark-btn tap" href={`/?prompt=${encodeURIComponent(video.prompt)}`}>
            Try again
          </Link>
          <Link className="ghost-link" href="/library">
            Your videos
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
          className={`gen-panel ${video.aspect === "16:9" ? "is-wide" : ""}`}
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

        <div className="gen-prompt">
          <button
            type="button"
            className={`gen-prompt-text ${promptOpen ? "is-open" : ""}`}
            onClick={() => setPromptOpen((o) => !o)}
            aria-expanded={promptOpen}
          >
            {video.prompt}
          </button>
          <span>
            {video.length} · {video.aspect ?? "9:16"} · {video.quality === "fast" ? "Fast" : "HD"} · {video.model}
            {video.refs ? ` · ${video.refs} ref${video.refs > 1 ? "s" : ""}` : video.hasImage ? " · From your photo" : ""}
            {video.camera ? ` · ${video.camera}` : ""}
          </span>
        </div>
      </section>

      <footer className="gen-foot">
        <span>{footText}</span>
      </footer>
    </div>
  );
}
