"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "./TopBar";
import DemoClip from "./DemoClip";
import { loadVideos, type Video } from "@/lib/videos";

export default function LibraryScreen() {
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    setVideos(loadVideos().filter((v) => v.status === "done"));
  }, []);

  return (
    <div className="screen">
      <TopBar title="Your videos" />

      {videos && videos.length === 0 && (
        <div className="empty">
          <p className="sub" style={{ margin: 0 }}>
            Your videos will show up here.
          </p>
          <Link className="dark-btn tap" href="/">
            Make your first video
          </Link>
        </div>
      )}

      {videos && videos.length > 0 && (
        <div className="grid">
          {videos.map((v, i) => (
            <Link key={v.id} href={`/video?id=${v.id}`} className="tile" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
              <div className="tile-img">
                <DemoClip still />
                <span className="tile-badge">{v.length}</span>
              </div>
              <p>{v.prompt}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
