"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";

const HOUR = 3_600_000;

/**
 * 홈 맨 위 컴백 띠: 공개 24시간 전부터 빨간 카운트다운(초 단위), 공개 뒤 24시간은 "지금 공개!"
 * 그 밖의 때에는 아무것도 안 그림
 */
export default function ComebackBanner({ target, album }: { target: string; album: string }) {
  const { m } = useI18n();
  const t = new Date(target).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return null;
  const left = t - now;

  if (left <= 0 && left > -24 * HOUR) {
    return (
      <Link
        href="/songs"
        className="btn flex flex-wrap items-center justify-between gap-2 border-2 border-lilac-500 bg-gradient-to-r from-lilac-500 to-blush-400 px-5 py-4 font-extrabold text-white"
      >
        <span className="text-lg">{fmt(m.countdown.bannerOut, { album })}</span>
        <span className="text-sm">{m.countdown.bannerOutCta}</span>
      </Link>
    );
  }
  if (left <= 0 || left > 24 * HOUR) return null;

  const s = Math.floor(left / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <Link
      href="/comeback"
      className="animate-urgent-ring btn flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-2 border-red-500 bg-gradient-to-r from-red-500 via-blush-400 to-lilac-500 px-5 py-4 text-white"
    >
      <span>
        <span className={`block text-xs font-bold sm:text-sm ${left < HOUR ? "animate-pulse" : ""}`}>
          {left < HOUR ? m.countdown.lastHour : m.countdown.soon}
        </span>
        <span className="block text-base font-extrabold sm:text-lg">{fmt(m.countdown.bannerTitle, { album })}</span>
      </span>
      <span className="flex items-center gap-3">
        <span className="font-mono text-3xl font-black tabular-nums sm:text-4xl" aria-live="off">
          {hh}:{mm}:<span key={ss} className="animate-urgent-tick inline-block">{ss}</span>
        </span>
        <span className="hidden text-sm font-bold sm:inline">{m.countdown.bannerCta}</span>
      </span>
    </Link>
  );
}
