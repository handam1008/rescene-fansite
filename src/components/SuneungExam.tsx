"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ShareButtons from "@/components/ShareButtons";
import Image from "next/image";
import { SUNEUNG_CLOSES } from "@/data/suneung";
import { suneungIntro, suneungQuestions, type SuneungQuestion } from "@/data/suneung-questions";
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
  // 제출 확인은 화면 안에서 (일부 앱 속 브라우저는 window.confirm 창을 막아서 제출이 안 되던 문제)
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState(true);
  // 마감 뒤 정답 공개 (0063 suneung_answer_key) + 내가 낸 답
  const [key, setKey] = useState<{ q: number; answer: number; points: number }[] | null>(null);
  const [myAnswers, setMyAnswers] = useState<string | null>(null);

  const loadRanking = useCallback(async () => {
    const { data } = await createClient().rpc("suneung_ranking", { p_limit: 50 });
    setRows(Array.isArray(data) ? (data as Row[]) : []);
  }, []);

  useEffect(() => {
    const isOpen = Date.now() < new Date(SUNEUNG_CLOSES).getTime();
    setOpen(isOpen);
    if (!isSupabaseConfigured) return;
    void loadRanking();
    const supabase = createClient();
    if (!isOpen) {
      supabase.rpc("suneung_answer_key").then(({ data }) => {
        if (Array.isArray(data) && data.length === 20) setKey(data as { q: number; answer: number; points: number }[]);
      });
    }
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return setMe(null);
      setMe({ id: user.id });
      const { data: s } = await supabase.rpc("my_suneung");
      if (s) setMine(s as Mine);
      if (!isOpen) {
        const { data: sub } = await supabase.from("suneung_submissions").select("answers").eq("user_id", user.id).maybeSingle();
        if (sub?.answers) setMyAnswers(String(sub.answers));
      }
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
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    setPending(true);
    setError(undefined);
    let err: { message?: string } | null = null;
    try {
      ({ error: err } = await createClient().rpc("submit_suneung", { p_answers: answers.join("") }));
    } catch {
      err = { message: "network" };
    }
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
          {open && <p className="mt-2 text-xs text-ink-soft">{t.answerLater}</p>}
          <ShareButtons text={fmt(t.share, { n: mine!.score! })} path="/suneung" className="mt-4 justify-center" />
        </section>
      )}

      {/* 마감 뒤 정답 공개 */}
      {key && (
        <section className="card p-4 sm:p-5">
          <h2 className="font-bold">{t.keyTitle}</h2>
          {myAnswers && <p className="mt-1 text-xs text-ink-soft">{t.keyMine}</p>}
          <ol className="mt-3 grid grid-cols-4 gap-2 text-center text-sm sm:grid-cols-5">
            {key.map((k) => {
              const my = myAnswers ? Number(myAnswers[k.q - 1]) : 0;
              const ok = my === k.answer;
              return (
                <li key={k.q} className={`border p-2 ${!my ? "border-lilac-200" : ok ? "border-emerald-300 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
                  <p className="text-xs text-ink-soft">{fmt(t.keyQ, { n: k.q, p: k.points })}</p>
                  <p className="text-lg font-extrabold text-lilac-700">{CIRCLED[k.answer - 1]}</p>
                  {my > 0 && <p className={`text-xs font-bold ${ok ? "text-emerald-700" : "text-red-600"}`}>{ok ? "✓" : fmt(t.keyMy, { a: CIRCLED[my - 1] })}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* 문제 + 바로 아래 답 고르기 */}
      {!done && (
        <>
          <section className="card border-lilac-300 p-4 text-center text-sm">
            <p className="font-bold">{suneungIntro.title}</p>
            <p className="mt-2 text-xs text-ink-soft">※ 필적 확인란</p>
            <p className="mt-1 inline-block border border-lilac-300 bg-lilac-50 px-3 py-1.5 font-semibold">{suneungIntro.phrase}</p>
          </section>
          <ol className="space-y-5">
            {suneungQuestions.map((q) => (
              <QuestionCard key={q.n} q={q} picked={answers[q.n - 1]} disabled={!open} onPick={(c) => mark(q.n - 1, c)} pointsLabel={fmt(t.points, { n: q.points })} />
            ))}
          </ol>
          <section className="card sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 p-3 sm:bottom-4">
            {/* 오른쪽 아래 맨 위로 버튼과 겹치지 않게 휴대폰에서는 오른쪽 여백 */}
            <div className="flex items-center justify-between gap-3 pr-14 sm:pr-0">
              <span className="text-sm font-bold tabular-nums">{fmt(t.marked, { n: markedCount })}</span>
              {!open ? (
                <p className="text-sm text-ink-soft">{t.closed}</p>
              ) : me === null ? (
                <Link href="/login?next=/suneung" className="rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-5 py-2 text-sm font-bold text-white">
                  {t.login}
                </Link>
              ) : (
                <div className="flex items-center gap-2">
                  {confirming && (
                    <button type="button" onClick={() => setConfirming(false)} className="px-2 py-2 text-sm font-semibold text-ink-soft">
                      {t.cancel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={submit}
                    disabled={pending || me === undefined}
                    className={`rounded-full px-6 py-2 text-sm font-bold text-white disabled:opacity-50 ${confirming ? "bg-red-500" : "bg-gradient-to-r from-[#8d6ae0] to-[#f0609f]"}`}
                  >
                    {pending ? t.submitting : confirming ? t.confirmYes : t.submit}
                  </button>
                </div>
              )}
            </div>
            {confirming && <p className="mt-2 text-sm font-semibold text-red-600">{t.confirm}</p>}
            {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
          </section>
        </>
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

const CIRCLED = ["①", "②", "③", "④", "⑤"];

/** __밑줄__ 표시를 밑줄로 */
function Marked({ text }: { text: string }) {
  const parts = text.split(/__(.+?)__/g);
  return <>{parts.map((p, i) => (i % 2 ? <u key={i} className="decoration-2 underline-offset-2 font-semibold">{p}</u> : p))}</>;
}

function QuestionCard({ q, picked, disabled, onPick, pointsLabel }: { q: SuneungQuestion; picked: number; disabled: boolean; onPick: (c: number) => void; pointsLabel: string }) {
  const short = q.choices.every((c) => c.length <= 12);
  return (
    <li id={`q${q.n}`} className="card scroll-mt-28 p-4 sm:p-5">
      <p className="text-[15px] leading-relaxed">
        <b className="mr-1 text-lilac-700">{q.n}.</b>
        <Marked text={q.prompt.replace(/^\[20\]\s*/, "")} />
        {q.points === 3 && <span className="ml-1 text-xs font-bold text-ink-soft">[{pointsLabel}]</span>}
      </p>
      {q.box && (
        <div className="mt-3 max-h-[60vh] overflow-y-auto border border-ink/40 bg-surface px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line">
          <Marked text={q.box} />
        </div>
      )}
      {q.image && (
        <Image src={q.image.src} alt={q.image.alt} width={q.image.w} height={q.image.h} sizes="(max-width: 768px) 100vw, 720px" className="mt-3 h-auto w-full border border-ink/30" />
      )}
      {q.table && (
        <table className="mt-3 w-full border-collapse text-center text-sm">
          <thead>
            <tr>
              {q.table.head.map((h) => (
                <th key={h} className="border border-ink/40 bg-lilac-50 py-1.5 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {q.table.rows.map(([album, scent, color]) => (
              <tr key={album}>
                <td className="border border-ink/40 py-1.5 font-semibold" style={color ? { backgroundColor: color, color: color === "#cbd5e1" ? "#2d2347" : "#fff" } : undefined}>{album}</td>
                <td className="border border-ink/40 py-1.5">{scent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {q.bogi && (
        <div className="relative mt-4 border border-ink/40 px-3 pt-4 pb-2.5 text-sm leading-relaxed">
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-surface px-2 text-xs font-semibold">〈보 기〉</span>
          {q.bogi.map((b) => (
            <p key={b} className="mt-1 first:mt-0">
              <Marked text={b} />
            </p>
          ))}
        </div>
      )}
      <div className={`mt-4 ${short ? "grid grid-cols-5 gap-1.5" : "space-y-1.5"}`} role="radiogroup" aria-label={`${q.n}`}>
        {q.choices.map((c, i) => {
          const on = picked === i + 1;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => onPick(i + 1)}
              className={`flex w-full items-start gap-1.5 rounded-lg border px-2.5 py-2 text-left text-sm leading-snug transition disabled:opacity-60 ${
                short ? "justify-center text-center" : ""
              } ${on ? "border-lilac-600 bg-lilac-500 font-semibold text-white" : "border-lilac-200 bg-surface hover:border-lilac-400 hover:bg-lilac-50"}`}
            >
              <span className="shrink-0">{CIRCLED[i]}</span>
              <span className={short ? "" : "min-w-0"}>{c}</span>
            </button>
          );
        })}
      </div>
    </li>
  );
}
