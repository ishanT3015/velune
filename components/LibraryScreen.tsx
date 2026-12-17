"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "./TopBar";
import DemoClip from "./DemoClip";
import { SparkleIcon } from "./Icons";
import { loadVideos, type Video } from "@/lib/videos";

export default function LibraryScreen() {
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    setVideos(loadVideos().filter((v) => v.status === "done" || (v.real && v.status === "generating")));
  }, []);

  return (
    <div className="screen">
      <TopBar title="Your videos" />

      {videos && videos.length === 0 && (
        <div className="empty">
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

      {videos && videos.length > 0 && (
        <div className="grid">
          {videos.map((v, i) => {
            const making = v.status === "generating";
            return (
              <Link
                key={v.id}
                href={making ? `/generating?id=${v.id}` : `/video?id=${v.id}`}
                className="tile"
                style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
              >
                <div className={`tile-img ${making ? "is-making" : ""}`}>
                  {making ? null : v.url ? (
                    <video className="tile-video" src={`${v.url}#t=0.5`} muted playsInline preload="metadata" />
                  ) : (
                    <DemoClip still />
                  )}
                  <span className="tile-badge">{making ? "Making…" : v.length}</span>
                </div>
                <p>{v.prompt}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
