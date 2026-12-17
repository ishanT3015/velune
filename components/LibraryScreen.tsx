"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "./TopBar";
import { loadVideos, SAMPLE, type Video } from "@/lib/videos";

export default function LibraryScreen() {
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    setVideos(loadVideos().filter((v) => v.status === "done"));
  }, []);

  return (
    <>
      <TopBar title="Your videos" />

      {videos && videos.length === 0 && (
        <div className="empty">
          <p className="sub" style={{ margin: 0 }}>
            Your videos will show up here.
          </p>
          <Link className="dark-btn" href="/">
            Make your first video
          </Link>
        </div>
      )}

      {videos && videos.length > 0 && (
        <div className="grid">
          {videos.map((v) => (
            <Link key={v.id} href={`/video?id=${v.id}`} className="tile">
              <div className="tile-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SAMPLE.poster} alt="" />
                <span className="tile-badge">{v.length}</span>
              </div>
              <p>{v.prompt}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
