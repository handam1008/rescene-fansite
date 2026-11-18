"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt, INTL_LOCALE } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import MilestoneCelebration, { MILESTONE } from "./MilestoneCelebration";

/**
 * 화면 맨 위 왼쪽의 "오늘 · 누적" 방문자 수 (0013 SQL).
 * 한 브라우저는 하루(한국 시간)에 한 번만 셈. 오늘 이미 셌으면 숫자만 가져옴
 */
export default function VisitorCounter() {
  const { m, locale } = useI18n();
  const [stats, setStats] = useState<{ today: number; total: number } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const key = `rescene-visit-${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" })}`;
    let counted = false;
    try {
      counted = localStorage.getItem(key) === "1";
    } catch {
      // 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)는 숫자만 보여줌
      counted = true;
    }
    // 이미 센 브라우저는 5분 동안 숫자를 기억해 둠 (페이지마다 DB 에 묻지 않게)
    if (counted) {
      try {
        const saved = JSON.parse(sessionStorage.getItem("rescene-visit-stats") ?? "null");
        if (saved && Date.now() - saved.at < 300_000) {
          setStats(saved.stats);
          return;
        }
      } catch {}
    }
    let alive = true;
    createClient()
      .rpc(counted ? "visit_stats" : "record_visit")
      .then(({ data, error }) => {
        const row = Array.isArray(data) ? data[0] : null;
        if (!alive || error || !row) return;
        const s = { today: Number(row.today), total: Number(row.total) };
        setStats(s);
        try {
          sessionStorage.setItem("rescene-visit-stats", JSON.stringify({ at: Date.now(), stats: s }));
        } catch {}
        if (!counted) {
          try {
            localStorage.setItem(key, "1");
          } catch {}
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  // 불러오기 전·실패 시에는 자리만 (줄 높이 유지)
  if (!stats) return <span aria-hidden />;

  return (
    <p className="flex items-center gap-2 tabular-nums" aria-label={fmt(m.top.visitorsAria, stats)}>
      <span>
        <span className="font-semibold text-lilac-700">{m.top.today}</span> {stats.today.toLocaleString(INTL_LOCALE[locale])}
      </span>
      <span aria-hidden className="text-lilac-300">|</span>
      <span>
        <span className="font-semibold text-lilac-700">{m.top.total}</span> {stats.total.toLocaleString(INTL_LOCALE[locale])}
      </span>
      {/* 누적 1만 명 기념: 폭죽(브라우저마다 한 번) + 감사 띠 */}
      {stats.total >= MILESTONE && <MilestoneCelebration />}
    </p>
  );
}
