"use client";

import { useEffect, useRef, useState } from "react";
import type { Embed } from "@/lib/embed";
import YouTubeLite from "./YouTubeLite";

type Twttr = { widgets: { createTweet: (id: string, el: HTMLElement, opts: Record<string, unknown>) => Promise<HTMLElement | undefined> } };

let twitterScript: Promise<Twttr | null> | null = null;
/** X 공식 임베드 스크립트 (처음 필요할 때 한 번만) */
function loadTwitter() {
  twitterScript ??= new Promise((resolve) => {
    const w = window as unknown as { twttr?: Twttr };
    if (w.twttr?.widgets) return resolve(w.twttr);
    const s = document.createElement("script");
    s.src = "https://platform.twitter.com/widgets.js";
    s.async = true;
    s.onload = () => resolve(w.twttr ?? null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return twitterScript;
}

function XPost({ id, url, fallback }: { id: string; url: string; fallback: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadTwitter().then(async (t) => {
      if (!alive || !box.current) return;
      if (!t) return setFailed(true);
      box.current.innerHTML = "";
      const el = await t.widgets.createTweet(id, box.current, { dnt: true, align: "center", lang: document.documentElement.lang || "ko" });
      if (alive && !el) setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <div>
      <div ref={box} className="min-h-24" />
      {failed && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block border border-lilac-200 bg-lilac-50 p-4 text-center text-sm font-semibold text-lilac-700 hover:underline">
          𝕏 {fallback} ↗
        </a>
      )}
    </div>
  );
}

/** 인스타그램 공식 임베드 (스크립트 없이 iframe 하나) */
function InstagramPost({ url, title, open }: { url: string; title: string; open: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <iframe
        className="h-[620px] w-full border border-lilac-200 bg-white"
        src={`${url}embed/`}
        title={title}
        loading="lazy"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-right text-xs text-ink-soft hover:underline">
        {open} ↗
      </a>
    </div>
  );
}

/** 글 본문 위 유튜브·X·인스타그램 임베드 */
export default function PostEmbed({
  embed,
  title,
  labels,
}: {
  embed: Embed;
  title: string;
  labels: { play: string; openX: string; openYoutube: string; openInstagram: string };
}) {
  if (embed.kind === "x") return <XPost id={embed.id} url={embed.url} fallback={labels.openX} />;
  if (embed.kind === "instagram") return <InstagramPost url={embed.url} title={title} open={labels.openInstagram} />;
  if (embed.short) {
    return (
      <div className="mx-auto aspect-[9/16] w-full max-w-xs overflow-hidden bg-ink">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${embed.id}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }
  return (
    <div>
      <YouTubeLite videoId={embed.id} title={title} playLabel={labels.play} />
      <a href={embed.url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-right text-xs text-ink-soft hover:underline">
        {labels.openYoutube} ↗
      </a>
    </div>
  );
}
