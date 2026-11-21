"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fetchVideoStats, type VideoStat } from "@/lib/video-stats";
import { HeartIcon } from "./Icons";

export type VideoCard = { id: string; title: string; short: boolean; date: string; fresh: boolean };

/**
 * 공식영상 카드 격자. 누르면 /videos/[id] (재생 + 좋아요 + 소감).
 * stats: 카드마다 좋아요·소감 수 (Supabase 한 번). 홈에서는 요청을 아끼려고 끔
 */
export default function VideoGrid({ videos, stats = false }: { videos: VideoCard[]; stats?: boolean }) {
  const { m } = useI18n();
  const [st, setSt] = useState<Record<string, VideoStat>>({});

  useEffect(() => {
    if (!stats) return;
    let alive = true;
    fetchVideoStats(videos.map((v) => v.id)).then((s) => alive && setSt(s));
    return () => {
      alive = false;
    };
  }, [stats, videos]);

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3">
      {videos.map((v) => {
        const s = st[v.id];
        return (
          <li key={v.id} className="min-w-0">
            <Link href={`/videos/${v.id}`} className="group block">
              <div className="relative aspect-video overflow-hidden bg-lilac-100">
                {/* eslint-disable-next-line @next/next/no-img-element -- 유튜브 썸네일 */}
                <img
                  src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/5 transition group-hover:bg-ink/20">
                  <span className="flex h-7 w-10 items-center justify-center bg-red-600 text-white opacity-90 shadow-lg">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                </span>
                <span className="absolute top-1.5 left-1.5 flex gap-1">
                  {v.fresh && <span className="bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{m.ov.new}</span>}
                  {v.short && <span className="bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">{m.ov.short}</span>}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold group-hover:text-lilac-700">{v.title}</p>
            </Link>
            <div className="mt-1 flex items-center gap-3 text-xs text-ink-soft">
              <span>{v.date}</span>
              {stats && s && (
                <>
                  <span className={`inline-flex items-center gap-0.5 ${s.liked ? "text-[#d9467f]" : ""}`}>
                    <HeartIcon className="h-3.5 w-3.5" filled={s.liked} /> {s.likes}
                  </span>
                  <span>💬 {s.comments}</span>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
