"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { checkVote, uncheckVote } from "@/app/[locale]/votes/actions";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { sfx } from "@/lib/sfx";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import PushToggle from "./PushToggle";

export type DailyVote = { id: string; title: string; endDate: string; link?: { label: string; url: string } };

const kstToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());

/**
 * 오늘의 투표 체크리스트 (0035 SQL): 진행 중인 투표마다 바로가기 + "했어요" 체크.
 * 체크하면 경험치, 하루라도 체크하면 "투표 n일 연속". 비회원은 바로가기만
 */
export default function VoteChecklist({ votes, showHowTo = true, className = "" }: { votes: DailyVote[]; showHowTo?: boolean; className?: string }) {
  const { m } = useI18n();
  const d = m.daily;
  const [me, setMe] = useState<string | null | undefined>(undefined);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState<{ text: string; bonus?: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getSession();
    const id = auth.session?.user.id ?? null;
    setMe(id);
    if (!id) return;
    const today = kstToday();
    const [{ data: checks }, { data: days }] = await Promise.all([
      supabase.from("vote_checks").select("vote_id").eq("user_id", id).eq("day", today),
      supabase.from("vote_days").select("day, streak").eq("user_id", id).order("day", { ascending: false }).limit(1),
    ]);
    setDone(new Set((checks ?? []).map((c) => String(c.vote_id))));
    const last = days?.[0];
    const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(Date.now() - 86_400_000));
    // 오늘이나 어제 체크했으면 연속 기록이 살아 있음
    setStreak(last && (String(last.day) === today || String(last.day) === yesterday) ? Number(last.streak) || 0 : 0);
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) void load();
  }, [load]);

  if (!isSupabaseConfigured) return null;

  function onCheck(id: string) {
    setBusy(id);
    start(async () => {
      const r = await checkVote(id);
      setBusy(null);
      if (!r.ok) return setMsg({ text: r.error === "banned" ? m.attend.banned : d.error, error: true });
      setDone((prev) => new Set(prev).add(id));
      setStreak(r.streak);
      if (!r.already) {
        try {
          if (r.gained > 5) sfx.win();
          else sfx.correct();
        } catch {}
        setMsg({ text: fmt(d.gained, { n: r.gained }), bonus: r.gained > 5 ? fmt(d.bonus, { n: r.streak }) : undefined });
      }
    });
  }

  function onUncheck(id: string) {
    setBusy(id);
    start(async () => {
      const r = await uncheckVote(id);
      setBusy(null);
      if (!r.ok) return setMsg({ text: d.undoError, error: true });
      setDone((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setStreak(r.streak);
      setMsg({ text: r.lost > 0 ? fmt(d.undoneExp, { n: r.lost }) : d.undone });
    });
  }

  const total = votes.length;
  const doneCount = votes.filter((v) => done.has(v.id)).length;
  const allDone = total > 0 && doneCount === total;
  const daysLeft = (end: string) => {
    const a = new Date(`${kstToday()}T00:00:00+09:00`).getTime();
    const b = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(end))}T00:00:00+09:00`).getTime();
    return Math.round((b - a) / 86_400_000);
  };

  return (
    <section className={`card overflow-hidden ${allDone ? "border-emerald-300" : "border-lilac-400"} ${className}`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${allDone ? "bg-emerald-50" : "bg-gradient-to-r from-lilac-100 to-blush-100"}`}>
        <h2 className="text-lg font-extrabold">{d.title}</h2>
        {me && total > 0 && (
          <span className="flex items-center gap-2 text-sm font-bold">
            <span className={streak > 0 ? "text-amber-600" : "text-ink-soft"}>{streak > 0 ? fmt(d.streak, { n: streak }) : d.streakZero}</span>
            <span className="bg-surface px-2 py-0.5 text-lilac-700 tabular-nums">{fmt(d.progress, { done: doneCount, total })}</span>
          </span>
        )}
      </div>
      <div className="p-4 sm:p-5">
        {total === 0 ? (
          <p className="text-sm text-ink-soft">{d.empty}</p>
        ) : (
          <>
            <p className="text-xs text-ink-soft">{d.desc}</p>
            <ul className="mt-3 space-y-2">
              {votes.map((v) => {
                const left = daysLeft(v.endDate);
                const checked = done.has(v.id);
                return (
                  <li key={v.id} className={`flex flex-wrap items-center gap-2 border p-3 ${checked ? "border-emerald-200 bg-emerald-50/60" : "border-lilac-200 bg-surface"}`}>
                    <div className="min-w-0 flex-1">
                      <p className={`font-bold ${checked ? "text-ink-soft line-through" : ""}`}>{v.title}</p>
                      <p className={`text-xs font-semibold ${left <= 1 ? "text-red-600" : "text-ink-soft"}`}>
                        {left <= 0 ? d.deadlineToday : fmt(d.deadline, { n: left })}
                      </p>
                    </div>
                    {v.link && (
                      <a
                        href={v.link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn border border-lilac-400 bg-surface px-3 py-1.5 text-sm font-bold text-lilac-700 hover:bg-lilac-50"
                      >
                        {d.go}
                      </a>
                    )}
                    {me &&
                      (checked ? (
                        <span className="flex items-center gap-1">
                          <span className="px-2 py-1.5 text-sm font-bold text-emerald-700">{d.done}</span>
                          <button
                            type="button"
                            onClick={() => onUncheck(v.id)}
                            disabled={busy !== null}
                            aria-label={fmt(d.undoLabel, { title: v.title })}
                            className="btn border border-ink-soft/30 bg-surface px-2 py-1 text-xs font-semibold text-ink-soft hover:border-red-300 hover:text-red-600 disabled:opacity-60"
                          >
                            {busy === v.id ? d.checking : d.undo}
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCheck(v.id)}
                          disabled={busy !== null}
                          className="btn border-2 border-lilac-500 bg-lilac-500 px-3 py-1.5 text-sm font-extrabold text-white hover:bg-lilac-700 disabled:opacity-60"
                        >
                          {busy === v.id ? d.checking : d.check}
                        </button>
                      ))}
                  </li>
                );
              })}
            </ul>
            <div role="status" className="mt-2 min-h-5 text-center text-sm font-bold">
              {allDone ? (
                <p className="text-emerald-700">{d.allDone}</p>
              ) : (
                msg && <p className={`animate-battle-pop ${msg.error ? "text-red-600" : "text-lilac-700"}`}>{msg.text}</p>
              )}
              {msg?.bonus && <p className="animate-battle-pop text-amber-600">{msg.bonus}</p>}
            </div>
            {me && <PushToggle className="mt-2" />}
            {me === null && (
              <p className="mt-2 flex flex-wrap items-center justify-between gap-2 bg-lilac-50 px-3 py-2 text-sm">
                <span>{d.login}</span>
                <Link href="/login?next=/votes" className="font-bold text-lilac-700 underline">
                  {d.loginButton}
                </Link>
              </p>
            )}
            <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-soft">
              <span>{d.honest}</span>
              {showHowTo && (
                <Link href="/votes" className="font-semibold text-lilac-700 hover:underline">
                  {d.howTo}
                </Link>
              )}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
