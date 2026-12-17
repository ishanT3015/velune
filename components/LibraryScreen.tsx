"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "./TopBar";
import DemoClip from "./DemoClip";
import { SparkleIcon, TrashIcon } from "./Icons";
import { loadVideos, removeVideo, type Video } from "@/lib/videos";
import { haptic } from "@/lib/feel";

function ago(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function LibraryScreen() {
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setVideos(loadVideos().filter((v) => v.status === "done" || (v.real && v.status === "generating")));
  }, []);

  const remove = (id: string) => {
    haptic(12);
    removeVideo(id);
    setVideos((list) => {
      const next = (list ?? []).filter((v) => v.id !== id);
      if (!next.length) setEditing(false);
      return next;
    });
  };

  const hasVideos = Boolean(videos && videos.length);

  return (
    <div className="screen">
      <TopBar
        title="Your videos"
        action={
          hasVideos ? (
            <button
              type="button"
              className={`text-btn tap ${editing ? "is-on" : ""}`}
              onClick={() => {
                haptic();
                setEditing((e) => !e);
              }}
            >
              {editing ? "Done" : "Edit"}
            </button>
          ) : undefined
        }
      />

      {videos && videos.length === 0 && (
        <div className="empty">
          <span className="empty-halo" aria-hidden="true" />
          <span className="empty-badge pop">
            <SparkleIcon size={22} />
          </span>
          <div>
            <p className="empty-title">Nothing made yet</p>
            <p className="sub" style={{ margin: "6px 0 0" }}>
              Your videos will show up here.
            </p>
          </div>
          <Link className="dark-btn tap" href="/">
            Make your first video
          </Link>
        </div>
      )}

      {hasVideos && (
        <>
          <p className="lib-count">
            {videos!.length} video{videos!.length > 1 ? "s" : ""}
          </p>
          <div className={`grid ${editing ? "is-editing" : ""}`}>
            {videos!.map((v, i) => {
              const making = v.status === "generating";
              const tile = (
                <>
                  <div className={`tile-img ${making ? "is-making" : ""}`}>
                    {making ? (
                      <span className="making-dot" aria-hidden="true" />
                    ) : v.url ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="tile-video" src={`${v.url}&thumb=1`} alt="" loading="lazy" />
                        <video
                          className="tile-video tile-preview"
                          src={v.url}
                          muted
                          playsInline
                          loop
                          preload="none"
                          onPointerEnter={(e) => {
                            e.currentTarget.style.opacity = "1";
                            e.currentTarget.play().catch(() => {});
                          }}
                          onPointerLeave={(e) => {
                            e.currentTarget.style.opacity = "0";
                            e.currentTarget.pause();
                          }}
                        />
                      </>
                    ) : (
                      <DemoClip still />
                    )}
                    <span className="tile-badge">{making ? "Making…" : `${v.length}${v.quality === "fast" ? " · Fast" : ""}`}</span>
                  </div>
                  <p>{v.prompt}</p>
                  <span className="tile-date">{ago(v.createdAt)}</span>
                </>
              );
              return (
                <div key={v.id} className={`tile-wrap ${v.aspect === "16:9" ? "is-wide" : ""}`} style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                  {editing ? (
                    <div className="tile">{tile}</div>
                  ) : (
                    <Link href={making ? `/generating?id=${v.id}` : `/video?id=${v.id}`} className="tile">
                      {tile}
                    </Link>
                  )}
                  {editing && (
                    <button type="button" className="tile-del tap pop" aria-label={`Delete ${v.prompt}`} onClick={() => remove(v.id)}>
                      <TrashIcon />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
