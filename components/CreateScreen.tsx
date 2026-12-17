"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpIcon, CheckIcon, ChevronIcon, GridIcon, PlusIcon, XIcon } from "./Icons";
import { addVideo, imageCache, isRealMode, MODELS, newId, type Length } from "@/lib/videos";
import { haptic, IDEAS, reducedMotion } from "@/lib/feel";

const LENGTHS: Length[] = ["5s", "10s", "15s"];

// Types prompt ideas into the empty box, one letter at a time.
function useTypewriter(active: boolean) {
  const [text, setText] = useState(IDEAS[0] + "…");
  useEffect(() => {
    if (!active || reducedMotion()) return;
    let idea = 0;
    let i = 0;
    let deleting = false;
    let wait = 0;
    const t = window.setInterval(() => {
      const full = IDEAS[idea];
      if (wait > 0) {
        wait--;
        return;
      }
      if (!deleting) {
        i++;
        if (i >= full.length) {
          deleting = true;
          wait = 28;
        }
      } else {
        i -= 2;
        if (i <= 0) {
          i = 0;
          deleting = false;
          idea = (idea + 1) % IDEAS.length;
          wait = 4;
        }
      }
      setText(IDEAS[idea].slice(0, Math.max(0, i)) + (i > 0 ? "▍" : ""));
    }, 55);
    return () => window.clearInterval(t);
  }, [active]);
  return text;
}

export default function CreateScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const [prompt, setPrompt] = useState("");
  const [length, setLength] = useState<Length>("10s");
  const [model] = useState<string>(MODELS[0].name);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [real, setReal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const placeholder = useTypewriter(!prompt && !focused);

  useEffect(() => {
    isRealMode().then(setReal);
  }, []);

  useEffect(() => {
    const p = params.get("prompt");
    if (p) setPrompt(p);
  }, [params]);

  // grow the box with the text
  useLayoutEffect(() => {
    const a = areaRef.current;
    if (!a) return;
    a.style.height = "auto";
    a.style.height = `${Math.min(Math.max(a.scrollHeight, 76), 180)}px`;
  }, [prompt]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const pickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (image) URL.revokeObjectURL(image);
    setImage(URL.createObjectURL(file));
    haptic();
    e.target.value = "";
  };

  const removeImage = () => {
    if (image) URL.revokeObjectURL(image);
    setImage(null);
    haptic();
  };

  const canGo = prompt.trim().length > 0 && !leaving;

  const generate = async () => {
    if (!canGo) return;
    haptic(14);
    setLeaving(true);
    setError(null);
    const id = newId();

    if (real) {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: prompt.trim(), length }),
        });
        const data = (await res.json()) as { id?: string; error?: string };
        if (!res.ok || !data.id) throw new Error(data.error || "Couldn't start your video. Try again.");
        addVideo({
          id,
          prompt: prompt.trim(),
          model,
          length,
          hasImage: false,
          createdAt: Date.now(),
          status: "generating",
          real: true,
          jobId: data.id,
        });
        router.push(`/generating?id=${id}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't start your video. Try again.");
        setLeaving(false);
        haptic(30);
      }
      return;
    }

    if (image) imageCache.set(id, image);
    addVideo({
      id,
      prompt: prompt.trim(),
      model,
      length,
      hasImage: !!image,
      createdAt: Date.now(),
      status: "generating",
    });
    window.setTimeout(() => router.push(`/generating?id=${id}`), reducedMotion() ? 0 : 140);
  };

  const lenIndex = LENGTHS.indexOf(length);

  return (
    <div className={`screen ${leaving ? "screen-leave" : ""}`}>
      <div className="aura" aria-hidden="true">
        <div className="aura-blobs">
          <span className="blob b1" />
          <span className="blob b2" />
          <span className="blob b3" />
          <span className="blob b4" />
          <span className="blob b5" />
        </div>
        <svg className="aura-grain">
          <filter id="aura-noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#aura-noise)" />
        </svg>
      </div>

      <header className="header">
        <Link href="/" className="brand tap" aria-label="Velune home">
          <span className="foil-v">V</span>elune
        </Link>
        <Link href="/library" className="icon-btn tap" aria-label="Your videos" onClick={() => haptic()}>
          <GridIcon />
        </Link>
      </header>

      <section className="hero">
        <p className="eyebrow rise" style={{ animationDelay: "0ms" }}>
          Text to video
        </p>
        <h1 className="display">
          <span className="rise" style={{ animationDelay: "30ms" }}>
            What do you
          </span>
          <span className="rise" style={{ animationDelay: "60ms" }}>
            want to see?
          </span>
        </h1>
        <p className="sub rise" style={{ animationDelay: "90ms" }}>
          Type an idea. Get a video with sound.
        </p>
      </section>

      <form
        className="composer-wrap rise"
        style={{ animationDelay: "120ms" }}
        onSubmit={(e) => {
          e.preventDefault();
          generate();
        }}
      >
        {menuOpen && (
          <div className="menu" role="listbox" aria-label="Model" ref={menuRef}>
            {MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={m.name === model}
                className="menu-option tap"
                onClick={() => {
                  haptic();
                  setMenuOpen(false);
                }}
              >
                <span>
                  <strong>{m.name}</strong>
                  <small>{m.blurb}</small>
                </span>
                <CheckIcon />
              </button>
            ))}
            <div className="menu-option is-soon" aria-disabled="true">
              <span>
                <strong>Seedance 2.5</strong>
                <small>Coming soon</small>
              </span>
              <em className="soon-tag">Soon</em>
            </div>
          </div>
        )}

        <div className={`composer ${focused ? "is-focused" : ""}`}>
          {image && (
            <div className="attachment pop">
              <div className="thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="Your start frame" />
                <button type="button" className="thumb-x tap" aria-label="Remove image" onClick={removeImage}>
                  <XIcon />
                </button>
              </div>
              <div className="attachment-text">
                <strong>Start frame</strong>
                <span>Your photo comes to life</span>
              </div>
            </div>
          )}

          <label htmlFor="prompt" className="sr-only">
            Describe your video
          </label>
          <textarea
            id="prompt"
            ref={areaRef}
            className="prompt"
            rows={3}
            placeholder={placeholder}
            value={prompt}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                generate();
              }
            }}
          />

          <div className="row">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
            {!real && (
            <button
              type="button"
              className={`round-btn tap ${image ? "is-on" : ""}`}
              aria-label={image ? "Change image" : "Add image"}
              onClick={() => {
                haptic();
                fileRef.current?.click();
              }}
            >
              <PlusIcon color={image ? "#fff" : "#111"} />
            </button>
            )}

            <button
              type="button"
              className={`pill tap ${menuOpen ? "is-open" : ""}`}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                haptic();
                setMenuOpen((o) => !o);
              }}
            >
              {model}
              <span className="chev">
                <ChevronIcon />
              </span>
            </button>

            <div
              className={`segment ${dragging ? "is-dragging" : ""}`}
              role="group"
              aria-label="Video length"
              onPointerDown={(e) => {
                if (e.pointerType === "mouse") return;
                setDragging(true);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!dragging) return;
                const r = e.currentTarget.getBoundingClientRect();
                const i = Math.max(0, Math.min(LENGTHS.length - 1, Math.floor(((e.clientX - r.left) / r.width) * LENGTHS.length)));
                if (LENGTHS[i] !== length) {
                  haptic(5);
                  setLength(LENGTHS[i]);
                }
              }}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
            >
              <span className="segment-thumb" style={{ transform: `translateX(${lenIndex * 100}%)` }} aria-hidden="true" />
              {LENGTHS.map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={l === length}
                  onClick={() => {
                    if (l !== length) haptic(6);
                    setLength(l);
                  }}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className={`go tap ${canGo ? "is-ready" : ""} ${leaving ? "is-loading" : ""}`}
              aria-label={leaving ? "Starting" : "Generate video"}
              disabled={!canGo}
            >
              {leaving ? <span className="spinner" aria-hidden="true" /> : <ArrowUpIcon />}
            </button>
          </div>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <p className="powered">Powered by MiniMax H3</p>
    </div>
  );
}
