"use client";

import { useEffect, useState } from "react";
import { todayBalance } from "@/data/balance";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { pollVoterId } from "@/lib/poll-voter";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import BalanceComments from "./BalanceComments";
import BalanceSuggest from "./BalanceSuggest";
import { FormMessage } from "./ui";

type Row = { choice: string; votes: number };
const SIDES = ["a", "b"] as const;

/**
 * 홈 맨 위 "오늘의 밸런스 게임": 둘 중 하나를 누르면 바로 결과(%)가 보이고, 다시 누르면 바꿈.
 * 표는 원클릭 투표(0017 SQL)의 cast_quick_vote 를 그대로 씀 (질문 id 별로 따로, 로그인 없이 기기당 1표)
 */
export default function BalanceGame() {
  const { m, locale } = useI18n();
  const t = m.balance;
  const [suggestOpen, setSuggestOpen] = useState(false);
  const { question, number } = todayBalance();
  const choiceKey = `rescene-balance-${question.id}`;
  const [mine, setMine] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(choiceKey);
    } catch {}
    setMine(saved);
    setRows(null);
    if (!saved || !isSupabaseConfigured) return;
    let alive = true;
    createClient()
      .rpc("quick_poll_results", { p_poll: question.id })
      .then(({ data }) => {
        if (alive && Array.isArray(data)) setRows(data.map((r) => ({ choice: r.choice, votes: Number(r.votes) })));
      });
    return () => {
      alive = false;
    };
  }, [choiceKey, question.id]);

  if (!isSupabaseConfigured) return null;

  async function vote(side: string) {
    if (pending || side === mine) return;
    setPending(true);
    setError(false);
    const { data, error } = await createClient().rpc("cast_quick_vote", {
      p_poll: question.id,
      p_choice: side,
      p_voter: pollVoterId(),
    });
    setPending(false);
    if (error || !Array.isArray(data)) {
      setError(true);
      return;
    }
    setMine(side);
    setRows(data.map((r) => ({ choice: r.choice, votes: Number(r.votes) })));
    try {
      localStorage.setItem(choiceKey, side);
    } catch {}
  }

  const counts = new Map(rows?.map((r) => [r.choice, r.votes]));
  const total = SIDES.reduce((sum, s) => sum + (counts.get(s) ?? 0), 0);
  const showResults = mine !== null && rows !== null;
  const pct = (s: string) => (total ? Math.round(((counts.get(s) ?? 0) / total) * 100) : 0);

  async function share() {
    if (!mine) return;
    const text = fmt(t.shareText, {
      n: number,
      a: question.a[locale],
      b: question.b[locale],
      mine: question[mine as "a" | "b"][locale],
    });
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 공유 창을 닫았거나 복사가 막힌 경우: 그냥 넘어감
    }
  }

  return (
    <section className="card overflow-hidden p-5">
      <p className="text-xs font-bold text-lilac-700">{fmt(t.label, { n: number })}</p>
      <h2 className="mt-1 text-lg font-extrabold">{t.title}</h2>
      <p className="mt-0.5 text-xs text-ink-soft">{t.hint}</p>

      <div className="relative mt-4 grid grid-cols-2 gap-2 sm:gap-3">
        {SIDES.map((side) => {
          const picked = mine === side;
          const p = pct(side);
          const win = showResults && p > 50;
          return (
            <button
              key={side}
              type="button"
              onClick={() => vote(side)}
              disabled={pending}
              aria-pressed={picked}
              className={`relative flex min-h-[104px] flex-col items-center justify-center overflow-hidden border-2 py-4 text-center transition disabled:opacity-70 sm:min-h-[120px] ${side === "a" ? "pr-6 pl-3 sm:px-6" : "pr-3 pl-6 sm:px-6"} ${
                picked
                  ? side === "a"
                    ? "border-lilac-500 bg-lilac-50"
                    : "border-blush-400 bg-blush-100/60"
                  : side === "a"
                    ? "border-lilac-200 bg-white hover:border-lilac-400"
                    : "border-blush-200 bg-white hover:border-blush-400"
              }`}
            >
              {showResults && (
                <span
                  aria-hidden
                  className={`absolute inset-x-0 bottom-0 transition-[height] duration-500 ${side === "a" ? "bg-lilac-100" : "bg-blush-100"}`}
                  style={{ height: `${p}%` }}
                />
              )}
              <span className="relative text-[15px] leading-snug font-bold sm:text-base">{question[side][locale]}</span>
              {showResults && (
                <span className={`relative mt-2 text-2xl font-extrabold tabular-nums ${win ? (side === "a" ? "text-lilac-700" : "text-[#d9467f]") : "text-ink-soft"}`}>
                  {p}%
                </span>
              )}
              {picked && <span className="relative mt-1 text-xs font-bold text-ink-soft">✓ {t.mine}</span>}
            </button>
          );
        })}
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-[11px] font-extrabold sm:h-9 sm:w-9 sm:text-xs text-white shadow"
        >
          {t.vs}
        </span>
      </div>

      {error && (
        <div role="alert" className="mt-3">
          <FormMessage error={t.error} />
        </div>
      )}
      {showResults && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-ink-soft">{fmt(t.count, { n: total })}</span>
          <span className="flex flex-wrap items-center gap-3">
            {/* 질문 추천: 운영자에게만 보이고, 채택되면 경험치 (0044 SQL) */}
            <button type="button" onClick={() => setSuggestOpen((v) => !v)} aria-expanded={suggestOpen} className="font-semibold text-lilac-700 hover:underline">
              💡 {t.suggest}
            </button>
            <button type="button" onClick={share} className="font-semibold text-lilac-700 hover:underline">
              {copied ? t.copied : `🔗 ${t.share}`}
            </button>
          </span>
        </div>
      )}

      {showResults && suggestOpen && <BalanceSuggest />}

      {/* 바로 아래 한 줄 댓글 (0043 SQL) */}
      <BalanceComments question={question} mine={mine} />
    </section>
  );
}
