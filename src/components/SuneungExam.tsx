"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ShareButtons from "@/components/ShareButtons";
import { pointsOf, SUNEUNG_CLOSES } from "@/data/suneung";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { flagOf } from "@/lib/countries";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Mine = { score?: number; correct?: number; pos?: number; grade?: number | null; total: number };
type Row = { pos: number; nickname: string; country: string | null; score: number; grade: number | null; total: number };

const DRAFT_KEY = "rescene-suneung-draft";
const TICKETS: Record<number, number> = { 1: 5, 2: 3, 3: 1 };
const gradeStyle = (g: number | null | undefined) =>
  g === 1 ? "bg-gradient-to-r from-amber-400 to-blush-400 text-white" : g === 2 ? "bg-lilac-500 text-white" : g === 3 ? "bg-sky-dream-200 text-sky-700" : "bg-lilac-100 text-ink-soft";

/** OMR 답안지 + 내 성적표 + 순위표. 정답은 서버(DB)에서만 채점 */
export default function SuneungExam() {
  const { m } = useI18n();
  const t = m.sn;
  const [me, setMe] = useState<{ id: string } | null | undefined>(undefined);
  const [mine, setMine] = useState<Mine | null>(null);
  const [answers, setAnswers] = useState<number[]>(() => Array(20).fill(0));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState(true);

  const loadRanking = useCallback(async () => {
    const { data } = await createClient().rpc("suneung_ranking", { p_limit: 50 });
    setRows(Array.isArray(data) ? (data as Row[]) : []);
  }, []);

  useEffect(() => {
    setOpen(Date.now() < new Date(SUNEUNG_CLOSES).getTime());
    if (!isSupabaseConfigured) return;
    void loadRanking();
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return setMe(null);
      setMe({ id: user.id });
      const { data: s } = await supabase.rpc("my_suneung");
      if (s) setMine(s as Mine);
    });
    // 풀던 답은 이 기기에 잠깐 기억 (새로고침해도 안 날아가게)
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (Array.isArray(d) && d.length === 20) setAnswers(d);
    } catch {}
  }, [loadRanking]);

  function mark(q: number, c: number) {
    setAnswers((a) => {
      const next = [...a];
      next[q] = next[q] === c ? 0 : c;
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  async function submit() {
    if (pending) return;
    if (answers.some((a) => !a)) return setError(t.needAll);
    if (!window.confirm(t.confirm)) return;
    setPending(true);
    setError(undefined);
    const { error: err } = await createClient().rpc("submit_suneung", { p_answers: answers.join("") });
    if (err) {
      setPending(false);
      const msg = err.message ?? "";
      return setError(msg.includes("already") ? t.already : msg.includes("closed") ? t.closed : msg.includes("banned") ? t.banned : t.error);
    }
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    const { data: s } = await createClient().rpc("my_suneung");
    if (s) setMine(s as Mine);
    setPending(false);
    void loadRanking();
    document.getElementById("sn-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const done = mine?.score != null;
  const markedCount = answers.filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* 성적표 */}
      {done && (
        <section id="sn-result" className="card scroll-mt-28 border-2 border-lilac-400 p-5 text-center">
          <h2 className="font-bold">{t.myTitle}</h2>
          <p className="mt-2 text-5xl font-black text-lilac-700 tabular-nums">{fmt(t.score, { n: mine!.score! })}</p>
          <p className="mt-1 text-sm text-ink-soft">{fmt(t.correct, { n: mine!.correct ?? 0 })}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className={`rounded-full px-4 py-1.5 text-lg font-extrabold ${gradeStyle(mine!.grade)}`}>{mine!.grade ? fmt(t.grade, { n: mine!.grade }) : t.noGrade}</span>
            {mine!.pos && <span className="text-sm font-semibold">{fmt(t.rank, { pos: mine!.pos, total: mine!.total })}</span>}
          </div>
          {mine!.grade && <p className="mt-2 text-sm font-bold text-lilac-700">🎟️ {fmt(t.myTickets, { n: TICKETS[mine!.grade] ?? 0 })}</p>}
          <p className="mt-2 text-xs text-ink-soft">{t.answerLater}</p>
          <ShareButtons text={fmt(t.share, { n: mine!.score! })} path="/suneung" className="mt-4 justify-center" />
        </section>
      )}

      {/* OMR */}
      {!done && (
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">{t.omr}</h2>
            <span className="text-xs font-semibold text-ink-soft tabular-nums">{fmt(t.marked, { n: markedCount })}</span>
          </div>
          <ol className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {answers.map((a, q) => (
              <li key={q} className="flex items-center gap-2">
                <span className="w-7 text-right text-sm font-extrabold tabular-nums">{q + 1}</span>
                <span className="w-9 text-[10px] text-ink-soft">{fmt(t.points, { n: pointsOf(q + 1) })}</span>
                <div className="flex gap-1.5" role="radiogroup" aria-label={`${q + 1}`}>
                  {[1, 2, 3, 4, 5].map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={a === c}
                      disabled={!open || me === null}
                      onClick={() => mark(q, c)}
                      className={`flex h-8 w-6 items-center justify-center rounded-full border text-xs font-bold transition ${
                        a === c ? "border-ink bg-ink text-white" : "border-blush-300 bg-surface text-blush-400 hover:bg-blush-50"
                      } disabled:opacity-50`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
          <div className="mt-4 text-center">
            {!open ? (
              <p className="text-sm text-ink-soft">{t.closed}</p>
            ) : me === null ? (
              <Link href="/login?next=/suneung" className="inline-block rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-6 py-2.5 text-sm font-bold text-white">
                {t.login}
              </Link>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={pending || me === undefined}
                className="rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-8 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {pending ? t.submitting : t.submit}
              </button>
            )}
          </div>
        </section>
      )}

      {/* 순위표 */}
      <section className="card p-4 sm:p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">{t.rankingTitle}</h2>
          {rows && rows.length > 0 && <span className="text-xs text-ink-soft">{fmt(t.total, { n: rows[0].total })}</span>}
        </div>
        {rows === null ? (
          <div className="mt-3 h-24 animate-pulse bg-lilac-50" aria-hidden />
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">{t.rankingEmpty}</p>
        ) : (
          <ol className="mt-3 divide-y divide-lilac-100">
            {rows.map((r) => (
              <li key={r.pos} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-7 text-center font-extrabold text-lilac-500 tabular-nums">{r.pos}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {r.country && flagOf(r.country) && <span className="mr-1">{flagOf(r.country)}</span>}
                  {r.nickname}
                </span>
                {r.grade && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${gradeStyle(r.grade)}`}>{fmt(t.grade, { n: r.grade })}</span>}
                <span className="w-12 text-right font-extrabold text-lilac-700 tabular-nums">{fmt(t.score, { n: r.score })}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
