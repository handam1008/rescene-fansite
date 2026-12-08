"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { ANNIVERSARY } from "@/data/anniversary";

const DAY = 86_400_000;

/** 데뷔 1000일 카운트다운 띠: D-n + 시:분:초, 당일엔 축하 띠, 다음 날 자동으로 사라짐 */
export default function AnniversaryBanner() {
  const { m } = useI18n();
  const t = new Date(ANNIVERSARY.date).getTime();
  const from = new Date(ANNIVERSARY.showFrom).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null || now < from || now >= t + DAY) return null;
  const left = t - now;

  if (left <= 0) {
    return (
      <Link
        href="/board"
        className="btn flex flex-wrap items-center justify-between gap-2 border-2 border-lilac-500 bg-gradient-to-r from-lilac-500 to-blush-400 px-5 py-4 font-extrabold text-white"
      >
        <span className="text-lg">{m.countdown.annivToday}</span>
        <span className="text-sm">{m.countdown.annivTodayCta}</span>
      </Link>
    );
  }

  const s = Math.floor(left / 1000);
  const days = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <Link
      href="/schedule"
      className="btn flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-2 border-lilac-400 bg-gradient-to-r from-lilac-500 via-blush-400 to-lilac-300 px-5 py-4 text-white"
    >
      <span>
        <span className="block text-xs font-bold sm:text-sm">💜 {m.countdown.annivSoon}</span>
        <span className="block text-2xl font-black sm:text-3xl">{fmt(m.countdown.annivDays, { n: days })}</span>
      </span>
      <span className="flex items-center gap-3">
        <span className="font-mono text-2xl font-black tabular-nums sm:text-3xl" aria-live="off">
          {days > 0 && `${days}d `}{hh}:{mm}:<span key={ss} className="animate-urgent-tick inline-block">{ss}</span>
        </span>
        <span className="hidden text-sm font-bold sm:inline">{m.countdown.annivCta}</span>
      </span>
    </Link>
  );
}
