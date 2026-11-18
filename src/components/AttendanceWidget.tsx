"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { checkIn, type CheckInState } from "@/app/[locale]/attendance/actions";
import { levelFor } from "@/data/levels";
import TitleChip, { type ChipVariant } from "@/components/TitleChip";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { sfx } from "@/lib/sfx";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Row = { user_id: string; nickname: string; exp: number };

/**
 * 출석 체크 버튼 + 경험치 TOP10 (0031 SQL). 넓은 PC 는 오른쪽 사이드바 아래, 그 밖에는 홈 화면 중간에.
 * 홈은 미리 만들어 둔 화면이라 회원별 상태(오늘 출석했는지)·순위는 브라우저에서 불러옴
 */
export default function AttendanceWidget({ className = "", limit = 10 }: { className?: string; limit?: number }) {
  const { m, locale } = useI18n();
  const a = m.attend;
  const [me, setMe] = useState<string | null | undefined>(undefined);
  const [streak, setStreak] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [result, setResult] = useState<CheckInState>();
  const [pending, start] = useTransition();

  const load = useCallback(async (force = false) => {
    const supabase = createClient();
    // 순위는 5분 동안 브라우저에 기억 (페이지마다·사이드바와 홈에서 두 번씩 묻지 않게). 출석 직후(force)는 새로
    const rk = `rescene-exp-ranking-${limit}`;
    let cached: Row[] | null = null;
    if (!force) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(rk) ?? "null");
        if (saved && Date.now() - saved.at < 300_000) cached = saved.rows;
      } catch {}
    }
    const [{ data: ranking }, { data: auth }] = await Promise.all([
      cached ? Promise.resolve({ data: null }) : supabase.rpc("exp_ranking", { p_limit: limit }),
      supabase.auth.getSession(),
    ]);
    if (cached) setRows(cached);
    else if (Array.isArray(ranking)) {
      const list = ranking.map((r) => ({ user_id: String(r.user_id), nickname: String(r.nickname), exp: Number(r.exp) || 0 }));
      setRows(list);
      try {
        sessionStorage.setItem(rk, JSON.stringify({ at: Date.now(), rows: list }));
      } catch {}
    }
    const id = auth.session?.user.id ?? null;
    setMe(id);
    if (id) {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
      const { data } = await supabase.from("attendance").select("streak").eq("user_id", id).eq("day", today).maybeSingle();
      setStreak(data ? Number(data.streak) || 1 : null);
    }
  }, [limit]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void load();
    // 자동 출석(SitePresence)이 끝나면 다시 불러와서 "출석 완료"·순위 갱신
    const again = () => void load(true);
    window.addEventListener(CHECKED_IN_EVENT, again);
    return () => window.removeEventListener(CHECKED_IN_EVENT, again);
  }, [load]);

  if (!isSupabaseConfigured) return null;

  function onCheckIn() {
    start(async () => {
      const r = await checkIn();
      setResult(r);
      if (r?.ok && !r.already) {
        try {
          if (r.bonus) sfx.win();
          else sfx.correct();
        } catch {}
      }
      await load(true);
    });
  }

  return (
    <section className={`card p-4 ${className}`}>
      <h2 className="font-bold">{a.widgetTitle}</h2>
      <div className="mt-3">
        {me === undefined ? (
          <div className="h-11 animate-pulse bg-lilac-50" />
        ) : me === null ? (
          <Link href="/login?next=/attendance" className="btn block border-2 border-lilac-500 bg-surface py-2.5 text-center text-sm font-bold text-lilac-700 hover:bg-lilac-50">
            {a.widgetLogin}
          </Link>
        ) : streak !== null ? (
          <p className="border-2 border-emerald-300 bg-emerald-50 py-2.5 text-center text-sm font-bold text-emerald-700">
            {fmt(a.homeBannerDone, { n: streak })}
          </p>
        ) : (
          <button
            type="button"
            onClick={onCheckIn}
            disabled={pending}
            className="btn block w-full border-2 border-lilac-500 bg-lilac-500 py-2.5 text-sm font-extrabold text-white hover:bg-lilac-700 disabled:opacity-60"
          >
            {pending ? a.checking : a.widgetCheckIn}
          </button>
        )}
        <div role="status" className="text-center text-xs font-bold">
          {result?.message && <p className="animate-battle-pop mt-1.5 text-lilac-700">{result.message}</p>}
          {result?.bonus && <p className="animate-battle-pop text-amber-600">{result.bonus}</p>}
          {result?.error && <p className="mt-1.5 text-red-600">{result.error}</p>}
        </div>
      </div>

      <p className="mt-1.5 text-[11px] text-ink-soft">{a.autoNote}</p>

      <h3 className="mt-4 text-sm font-bold">{fmt(a.top10, { n: limit })}</h3>
      {rows === null ? (
        <div className="mt-2 h-40 animate-pulse bg-lilac-50" />
      ) : rows.length === 0 ? (
        <p className="mt-2 text-xs text-ink-soft">{a.rankingEmpty}</p>
      ) : (
        <ol className="mt-1.5 divide-y divide-lilac-100 text-sm">
          {rows.map((r, i) => {
            const lv = levelFor(r.exp);
            const isMe = r.user_id === me;
            return (
              <li key={r.user_id} className={`flex items-center gap-1.5 py-1.5 ${isMe ? "bg-lilac-50 font-bold" : ""}`}>
                <span className={`w-5 shrink-0 text-center font-extrabold tabular-nums ${i < 3 ? "text-amber-500" : "text-lilac-700"}`}>{i + 1}</span>
                <TitleChip label={`Lv.${lv.level}`} title={`Lv.${lv.level} ${lv.name[locale]}`} variant={`lv${lv.level}` as ChipVariant} />
                <span className="min-w-0 flex-1 truncate">{r.nickname}</span>
                <span className="shrink-0 text-xs text-ink-soft tabular-nums">{r.exp.toLocaleString()}</span>
              </li>
            );
          })}
        </ol>
      )}
      <Link href="/attendance" className="mt-3 block text-right text-xs font-semibold text-lilac-700 hover:underline">
        {a.widgetMore}
      </Link>
    </section>
  );
}
