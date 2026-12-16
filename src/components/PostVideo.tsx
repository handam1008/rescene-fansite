"use client";

import { useState } from "react";

/*
 * 갤러리 글의 첨부 영상 (2026-12-16).
 * 처음에는 재생 버튼만 보여 주고, 누르면 그때 <video> 를 붙여서 받기 시작함.
 * preload="none" 이어도 일부 휴대폰 브라우저는 앞부분을 미리 받아서, 누르기 전에는 영상 태그 자체를 두지 않음
 * (영상은 받을 때마다 Supabase 전송량을 그대로 씀).
 */
export default function PostVideo({ src, label }: { src: string; label: string }) {
  const [play, setPlay] = useState(false);
  if (play) {
    return <video src={src} controls autoPlay playsInline preload="none" className="mx-auto mb-5 block max-h-[80vh] max-w-full bg-black" />;
  }
  return (
    <button
      type="button"
      onClick={() => setPlay(true)}
      className="mx-auto mb-5 flex aspect-video w-full max-w-xl flex-col items-center justify-center gap-2 bg-ink text-white hover:bg-ink/90"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-3xl" aria-hidden>
        ▶
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}
