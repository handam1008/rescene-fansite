"use client";

import { useEffect, useState } from "react";
import { getBirthdayPaper } from "@/data/birthday-papers";
import { getMember, nameOf } from "@/data/members";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import BirthdayLetterFlight, { type FlightNote } from "./BirthdayLetterFlight";

/**
 * 홈 맨 위 생일 띠 (news.ts 의 letters). 누르면 페이지 이동 없이 그 자리에서 롤링페이퍼 쪽지들이 봉투로 날아가는 모션.
 * 아직 안 눌렀으면 띠가 촛불처럼 은은하게 빛나고, 한 번 누르면 빛이 꺼짐 (이 기기에 기억)
 */
export default function BirthdayLettersBanner({ id, slug, emoji, text, note }: { id: string; slug: string; emoji: string; text: string; note?: string }) {
  const { m, locale } = useI18n();
  const t = m.bday;
  const key = `letters-flown:${id}`;
  const [lit, setLit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flight, setFlight] = useState<{ notes: FlightNote[]; total: number } | null>(null);
  const paper = getBirthdayPaper(slug);
  const member = getMember(slug);

  useEffect(() => {
    try {
      setLit(localStorage.getItem(key) !== "1");
    } catch {
      setLit(true);
    }
  }, [key]);

  async function open() {
    if (busy || !paper || !member) return;
    setLit(false);
    try {
      localStorage.setItem(key, "1");
    } catch {}
    setBusy(true);
    const { data, count } = await createClient()
      .from("birthday_messages")
      .select("id, content, color, sticker, profiles(nickname)", { count: "exact" })
      .eq("member", paper.slug)
      .eq("year", paper.year)
      .order("created_at", { ascending: false })
      .limit(18);
    setBusy(false);
    const rows = (data ?? []) as unknown as { id: number; content: string; color: number; sticker: string; profiles: { nickname: string } | null }[];
    setFlight({
      notes: rows.map((r) => ({ id: r.id, content: r.content, color: r.color, sticker: r.sticker, nickname: r.profiles?.nickname ?? m.home.unknownUser })),
      total: count ?? rows.length,
    });
  }

  if (!paper || !member) return null;
  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={`${text} · ${t.flySend}`}
        className={`flex w-full items-center gap-3 border border-l-4 bg-surface px-4 py-3 text-left text-ink transition-colors hover:bg-amber-50/60 dark:hover:bg-white/5 ${
          lit ? "animate-letter-glow border-amber-300 border-l-amber-400" : "border-lilac-200 border-l-lilac-500"
        }`}
      >
        <span className={`text-xl ${lit ? "animate-letter-flicker" : ""}`} aria-hidden>
          {emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold sm:text-base">{text}</span>
          {note && <span className="mt-0.5 block text-xs text-ink-soft">{note}</span>}
        </span>
        <span className={`shrink-0 text-xs font-bold ${lit ? "text-amber-600 dark:text-amber-300" : "text-ink-soft"}`}>{busy ? "…" : lit ? t.flyTap : t.flyReplay}</span>
      </button>
      {flight && (
        <BirthdayLetterFlight
          notes={flight.notes}
          total={flight.total}
          name={nameOf(member, locale)}
          kicker={fmt(t.flyKicker, { en: member.english.toUpperCase(), date: paper.birthday.slice(5).replace("-", ".") })}
          onClose={() => setFlight(null)}
        />
      )}
    </>
  );
}
