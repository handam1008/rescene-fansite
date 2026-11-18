"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const CACHE_KEY = "rescene-goal-stats";

/**
 * 홈 맨 아래 사이트 목표 카드: "리센느에게 닿는 날까지".
 * 숫자(회원·해외 회원·생일 쪽지)는 홈이 미리 만든 화면이라 브라우저에서 불러옴. 못 불러오면 숫자 없이 문구만
 */
export default function SiteGoalCard() {
  const { m, locale } = useI18n();
  const g = m.goal;
  const [stats, setStats] = useState<{ members: number; overseas: number; notes: number } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // 숫자는 브라우저에 1시간 기억 (홈을 열 때마다 DB 에 세 번 묻지 않게)
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
      if (c && Date.now() - c.at < 3_600_000) return setStats(c.stats);
    } catch {}
    const sb = createClient();
    Promise.all([
      sb.from("profiles").select("id", { count: "exact", head: true }),
      sb.from("profiles").select("id", { count: "exact", head: true }).not("country", "is", null).neq("country", "KR"),
      sb.from("birthday_messages").select("id", { count: "exact", head: true }),
    ])
      .then(([a, b, c]) => {
        if (a.error || a.count == null) return;
        const s = { members: a.count, overseas: b.count ?? 0, notes: c.count ?? 0 };
        setStats(s);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), stats: s }));
        } catch {}
      })
      .catch(() => {});
  }, []);

  const nf = new Intl.NumberFormat(locale);
  const items = stats
    ? [
        { label: g.members, value: stats.members, emoji: "💜" },
        { label: g.overseas, value: stats.overseas, emoji: "🌏" },
        { label: g.notes, value: stats.notes, emoji: "💌" },
      ]
    : [];

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#efe5ff_0%,#ffe3ef_60%,#fff1c9_100%)] p-5 text-center text-[#3a2d4d] sm:p-7">
      <p className="text-xs font-bold tracking-[0.3em] text-[#8d6ae0]">🎯 {g.eyebrow}</p>
      <h2 className="mt-1 text-2xl font-black sm:text-3xl">{g.title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#3a2d4d]/80">{g.body}</p>
      {items.length > 0 && (
        <ul className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2">
          {items.map((it) => (
            <li key={it.label} className="rounded-xl bg-white/70 px-2 py-2.5">
              <p className="text-xl font-extrabold tabular-nums">
                <span aria-hidden className="mr-0.5 text-base">{it.emoji}</span>
                {nf.format(it.value)}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#3a2d4d]/70">{it.label}</p>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/birthday"
        className="mt-4 inline-block rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-6 py-2 text-sm font-bold text-white shadow-[0_6px_18px_rgba(240,96,159,0.35)]"
      >
        {g.cta} →
      </Link>
    </section>
  );
}
