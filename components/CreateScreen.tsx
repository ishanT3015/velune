"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpIcon, CameraIcon, CheckIcon, ChevronIcon, GridIcon, ImagesIcon, PlusIcon, XIcon } from "./Icons";
import { addVideo, imageCache, isRealMode, MODELS, newId, type Aspect, type Length, type Quality } from "@/lib/videos";
import { haptic, IDEAS, reducedMotion } from "@/lib/feel";
import { go } from "@/lib/nav";

const LENGTHS: Length[] = ["5s", "10s", "15s"];
const MAX_REFS = 3;
const CAMERAS = ["Dolly in", "Orbit", "Drone shot", "Handheld", "Slow motion", "Close-up"];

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
  const [refs, setRefs] = useState<string[]>([]);
  const [camera, setCamera] = useState<string | null>(null);
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [quality, setQuality] = useState<Quality>("hd");
  const [setOpen, setSetOpen] = useState(false);
  const setRef = useRef<HTMLDivElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [real, setReal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const placeholder = useTypewriter(!prompt && !focused);

  useEffect(() => {
    isRealMode().then(setReal);
    // load the next screens ahead of time so tapping generate feels instant
    router.prefetch("/generating");
    router.prefetch("/video");
    router.prefetch("/library");
  }, [router]);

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
    if (!setOpen) return;
    const onDown = (e: PointerEvent) => {
      if (setRef.current && !setRef.current.contains(e.target as Node)) setSetOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [setOpen]);

  useEffect(() => {
    if (!addOpen) return;
    const onDown = (e: PointerEvent) => {
      if (addRef.current && !addRef.current.contains(e.target as Node)) setAddOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [addOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      // taps on the pill itself are handled by its own toggle
      if (pillRef.current?.contains(t)) return;
      if (menuRef.current && !menuRef.current.contains(t)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const pickImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_REFS - refs.length);
    if (files.length) {
      setRefs((r) => [...r, ...files.map((f) => URL.createObjectURL(f))].slice(0, MAX_REFS));
      haptic();
    }
    e.target.value = "";
  };

  const removeRef = (i: number) => {
    setRefs((r) => {
      URL.revokeObjectURL(r[i]);
      return r.filter((_, j) => j !== i);
    });
    haptic();
  };

  const canGo = prompt.trim().length > 0 && !leaving;

  const generate = async () => {
    if (!canGo) return;
    haptic(14);
    setLeaving(true);
    setError(null);
    const id = newId();

    const fullPrompt = prompt.trim() + (camera ? `. Camera: ${camera.toLowerCase()}.` : "");

    if (real) {
      // go straight to the loading screen; it sends the prompt, so there's no blank wait here
      addVideo({
        id,
        prompt: prompt.trim(),
        model,
        length,
        hasImage: false,
        createdAt: Date.now(),
        status: "generating",
        real: true,
        camera: camera ?? undefined,
        sendPrompt: fullPrompt,
        aspect,
        quality,
      });
      go(router, `/generating?id=${id}`);
      return;
    }

    if (refs[0]) imageCache.set(id, refs[0]);
    addVideo({
      id,
      prompt: prompt.trim(),
      model,
      length,
      hasImage: refs.length > 0,
      refs: refs.length,
      camera: camera ?? undefined,
      aspect,
      quality,
      createdAt: Date.now(),
      status: "generating",
    });
    go(router, `/generating?id=${id}`);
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
          <span className="beta">Beta</span>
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
          Type an idea. Get a video with sound in under a minute.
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
          <div className="setting-wrap" ref={setRef}>
            <button
              type="button"
              className={`setting-chip tap ${setOpen ? "is-open" : ""}`}
              aria-expanded={setOpen}
              onClick={() => {
                haptic();
                setSetOpen((o) => !o);
                setAddOpen(false);
                setMenuOpen(false);
              }}
            >
              <span className={`shape-ico ${aspect === "16:9" ? "is-wide" : ""}`} aria-hidden="true" />
              {aspect} · {quality === "hd" ? "HD" : "Fast"}
              <span className="chev" aria-hidden="true">
                <ChevronIcon />
              </span>
            </button>
            {setOpen && (
              <div className="menu set-menu" role="menu">
                  <div className="set-row">
                    <span className="set-label">Format</span>
                    <div className="seg2" role="group" aria-label="Format">
                      <span className="seg2-thumb" style={{ transform: `translateX(${aspect === "16:9" ? 100 : 0}%)` }} aria-hidden="true" />
                      {(["9:16", "16:9"] as Aspect[]).map((f) => (
                        <button
                          key={f}
                          type="button"
                          aria-pressed={aspect === f}
                          onClick={() => {
                            if (f !== aspect) haptic(6);
                            setAspect(f);
                          }}
                        >
                          <span className={`shape-ico ${f === "16:9" ? "is-wide" : ""}`} aria-hidden="true" />
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="set-row">
                    <span className="set-label">Quality</span>
                    <div className="seg2" role="group" aria-label="Quality">
                      <span className="seg2-thumb" style={{ transform: `translateX(${quality === "fast" ? 100 : 0}%)` }} aria-hidden="true" />
                      {(["hd", "fast"] as Quality[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          aria-pressed={quality === q}
                          onClick={() => {
                            if (q !== quality) haptic(6);
                            setQuality(q);
                          }}
                        >
                          {q === "hd" ? "HD" : "Fast"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="set-note">
                    {aspect === "9:16" ? "Vertical for Reels and Shorts" : "Wide for YouTube and desktop"} ·{" "}
                    {quality === "hd" ? "768p, sharpest" : "540p, cheaper"}
                  </p>
              </div>
            )}
          </div>
          {(refs.length > 0 || camera) && (
            <div className="attach-row pop">
              {refs.map((src, i) => (
                <div className="thumb" key={src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Reference ${i + 1}`} />
                  <button type="button" className="thumb-x tap" aria-label={`Remove reference ${i + 1}`} onClick={() => removeRef(i)}>
                    <XIcon />
                  </button>
                </div>
              ))}
              {camera && (
                <button type="button" className="cam-chip tap" onClick={() => setCamera(null)} aria-label={`Remove camera move ${camera}`}>
                  <CameraIcon size={14} />
                  {camera}
                  <XIcon size={8} color="#6E6E73" />
                </button>
              )}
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
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={pickImages} />
            <div className="add-wrap" ref={addRef}>
              <button
                type="button"
                className={`round-btn tap ${addOpen || refs.length || camera ? "is-on" : ""}`}
                aria-label="Add references or camera move"
                aria-expanded={addOpen}
                onClick={() => {
                  haptic();
                  setAddOpen((o) => !o);
                  setMenuOpen(false);
                  setSetOpen(false);
                }}
              >
                <span className={`plus-rot ${addOpen ? "is-open" : ""}`}>
                  <PlusIcon color={addOpen || refs.length || camera ? "#fff" : "#111"} />
                </span>
              </button>
              {addOpen && (
                <div className="menu add-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className={`menu-option tap ${real ? "is-soon" : ""}`}
                    onClick={() => {
                      haptic();
                      if (real) {
                        setToast("Reference images are coming soon");
                        return;
                      }
                      if (refs.length >= MAX_REFS) {
                        setToast(`Up to ${MAX_REFS} images`);
                        return;
                      }
                      setAddOpen(false);
                      fileRef.current?.click();
                    }}
                  >
                    <span className="opt-icon"><ImagesIcon /></span>
                    <span>
                      <strong>Reference images</strong>
                      <small>Characters, products, places · up to {MAX_REFS}</small>
                    </span>
                    {real ? <em className="soon-tag">Soon</em> : <em className="count-tag">{refs.length}/{MAX_REFS}</em>}
                  </button>
                  <div className="menu-label">
                    <CameraIcon size={15} color="#6E6E73" /> Camera move
                  </div>
                  <div className="cam-grid">
                    {CAMERAS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`cam-opt tap ${camera === c ? "is-on" : ""}`}
                        aria-pressed={camera === c}
                        onClick={() => {
                          haptic(6);
                          setCamera((cur) => (cur === c ? null : c));
                          setAddOpen(false);
                        }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`pill tap ${menuOpen ? "is-open" : ""}`}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              ref={pillRef}
              onClick={() => {
                haptic();
                setMenuOpen((o) => !o);
                setAddOpen(false);
                setSetOpen(false);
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

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
