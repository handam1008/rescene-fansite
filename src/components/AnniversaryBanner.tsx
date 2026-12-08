"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { ANNIVERSARY } from "@/data/anniversary";

const DAY = 86_400_000;

/** 데뷔 1000일 카운트다운 카드 (예전 홈 컴백 카드와 같은 모양). 당일엔 축하 문구, 다음 날 자동으로 사라짐 */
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
      <section className="card flex flex-wrap items-center justify-between gap-2 p-5">
        <p className="text-dreamy text-lg font-extrabold">{m.countdown.annivToday}</p>
        <Link href="/board" className="text-sm font-semibold text-lilac-500 hover:underline">
          {m.countdown.annivTodayCta}
        </Link>
      </section>
    );
  }

  const s = Math.floor(left / 1000);
  const units: [string, number][] = [
    [m.countdown.days, Math.floor(s / 86400)],
    [m.countdown.hours, Math.floor((s % 86400) / 3600)],
    [m.countdown.minutes, Math.floor((s % 3600) / 60)],
    [m.countdown.seconds, s % 60],
  ];
  const days = units[0][1];
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{m.countdown.annivSoon}</h2>
        <Link href="/schedule" className="text-sm font-semibold text-lilac-500 hover:underline">
          {m.countdown.annivCta}
        </Link>
      </div>
      <p className="text-dreamy mt-4 text-3xl font-extrabold">{days === 0 ? "D-DAY" : `D-${days}`}</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5" aria-live="off">
        {units.map(([label, value]) => (
          <div key={label} className="bg-lilac-50 py-1.5 text-center">
            <p className="text-base font-bold tabular-nums">{String(value).padStart(2, "0")}</p>
            <p className="text-[10px] text-ink-soft">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
