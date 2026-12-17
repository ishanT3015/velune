"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronIcon, GridIcon, ImageIcon, MoonIcon, UpIcon, XIcon } from "./Icons";
import { addVideo, imageCache, MODELS, newId, type Length } from "@/lib/videos";

const LENGTHS: Length[] = ["5s", "10s", "15s"];

export default function CreateScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const [prompt, setPrompt] = useState("");
  const [length, setLength] = useState<Length>("10s");
  const [model] = useState<string>(MODELS[0].name);
  const [menuOpen, setMenuOpen] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // "Remix" sends the old prompt back here.
  useEffect(() => {
    const p = params.get("prompt");
    if (p) setPrompt(p);
  }, [params]);

  // close the model menu on outside tap or Escape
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
    e.target.value = "";
  };

  const removeImage = () => {
    if (image) URL.revokeObjectURL(image);
    setImage(null);
  };

  const canGo = prompt.trim().length > 0;

  const generate = () => {
    if (!canGo) return;
    const id = newId();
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
    router.push(`/generating?id=${id}`);
  };

  return (
    <>
      <svg className="rings" width="420" height="420" viewBox="0 0 420 420" aria-hidden="true">
        <circle cx="210" cy="210" r="190" fill="none" stroke="#E6E4DD" strokeWidth="1" />
        <circle cx="210" cy="210" r="140" fill="none" stroke="#EDEBE5" strokeWidth="1" />
      </svg>

      <header className="header">
        <Link href="/" className="brand" aria-label="Velune home">
          <MoonIcon />
          Velune
        </Link>
        <Link href="/library" className="icon-btn" aria-label="Your videos">
          <GridIcon />
        </Link>
      </header>

      <section className="hero">
        <p className="eyebrow">Text to video</p>
        <h1 className="display">
          What do you
          <br />
          want to see?
        </h1>
        <p className="sub">Type an idea. Get a video with sound.</p>
      </section>

      <form
        className="composer-wrap"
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
                className="menu-option"
                onClick={() => setMenuOpen(false)}
              >
                <span>
                  <strong>{m.name}</strong>
                  <small>{m.blurb}</small>
                </span>
                <CheckIcon />
              </button>
            ))}
            <p className="menu-note">More models soon</p>
          </div>
        )}

        <div className="composer">
          {image && (
            <div className="attachment">
              <div className="thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="Your start frame" />
                <button type="button" className="thumb-x" aria-label="Remove image" onClick={removeImage}>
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
            className="prompt"
            rows={3}
            placeholder="Rainy Tokyo at night, neon on wet streets…"
            value={prompt}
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
            <button
              type="button"
              className="round-btn"
              aria-label={image ? "Change image" : "Add image"}
              onClick={() => fileRef.current?.click()}
            >
              <ImageIcon />
            </button>

            <button
              type="button"
              className="pill"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {model}
              <ChevronIcon />
            </button>

            <div className="segment" role="group" aria-label="Video length">
              {LENGTHS.map((l) => (
                <button key={l} type="button" aria-pressed={l === length} onClick={() => setLength(l)}>
                  {l}
                </button>
              ))}
            </div>

            <button type="submit" className="go" aria-label="Generate video" disabled={!canGo}>
              <UpIcon />
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
