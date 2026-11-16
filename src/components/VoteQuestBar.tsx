"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { REFERRAL_END, type ReferralStatus } from "@/lib/referral";
import { createClient } from "@/lib/supabase/client";

/** 오늘 추천 수 → 한 줄 (홈 카드·이벤트 페이지가 이미 가진 숫자로 그릴 때) */
export function VoteQuestLine({ todayVotes, showGo = false }: { todayVotes: number; showGo?: boolean }) {
  const { m } = useI18n();
  const e = m.event;
  const done = todayVotes >= 5;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="flex shrink-0 gap-0.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-2 w-3 rounded-full ${i < todayVotes ? "bg-gradient-to-r from-[#5fb4ec] to-[#8d6ae0]" : "bg-lilac-100"}`} />
        ))}
      </span>
      <span className={`min-w-0 flex-1 text-xs ${done ? "font-bold text-emerald-700" : "text-ink-soft"}`}>
        {done ? e.questDone : fmt(e.questLine, { n: Math.min(todayVotes, 5) })}
      </span>
      {showGo && !done && (
        <Link href="/board" prefetch={false} className="shrink-0 text-xs font-bold text-lilac-700 underline">
          {e.questGo} →
        </Link>
      )}
    </div>
  );
}

/**
 * 갤러리 위쪽: 갤러리 일일 퀘스트(하루 추천 5개 = 응모 티켓 1장) 안내.
 * 로그인했으면 오늘 몇 개 했는지, 아니면 안내 문구만. 이벤트가 끝나면 안 보임
 */
export default function VoteQuestBar() {
  const { m } = useI18n();
  const [today, setToday] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (Date.now() >= new Date(REFERRAL_END).getTime()) return;
    setOpen(true);
    const supabase = createClient();
    let alive = true;
    (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const { data } = await supabase.rpc("my_referral_status");
      if (alive && data) setToday((data as ReferralStatus).today_votes ?? 0);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!open) return null;
  return (
    <div className="mb-4 rounded-xl border border-lilac-200 bg-gradient-to-r from-sky-dream-100 via-lilac-50 to-blush-100 px-3 py-2.5">
      <p className="mb-1.5 text-xs font-extrabold text-lilac-700">
        🎟️ {m.event.title} · {m.event.period}
        <Link href="/event" prefetch={false} className="ml-2 font-bold underline">
          {m.event.cardMore} →
        </Link>
      </p>
      <VoteQuestLine todayVotes={today ?? 0} />
      <p className="mt-1 text-xs text-ink-soft">{m.event.boardRecvLine}</p>
    </div>
  );
}
