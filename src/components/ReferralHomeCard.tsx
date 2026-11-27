"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { REFERRAL_CLAIMED_EVENT, REFERRAL_END, type ReferralStatus } from "@/lib/referral";
import { SITE_URL } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/client";

/** 홈: 로그인한 회원에게 내 응모 티켓 수와 '초대 링크 복사' 버튼 (친구 초대 이벤트 기간에만) */
export default function ReferralHomeCard() {
  const { m } = useI18n();
  const e = m.event;
  const [data, setData] = useState<{ code: string; st: ReferralStatus } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (Date.now() >= new Date(REFERRAL_END).getTime()) return;
    const supabase = createClient();
    let alive = true;
    const load = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const [{ data: code }, { data: st }] = await Promise.all([supabase.rpc("my_referral_code"), supabase.rpc("my_referral_status")]);
      if (alive && typeof code === "string" && st) setData({ code, st: st as ReferralStatus });
    };
    load();
    window.addEventListener(CHECKED_IN_EVENT, load);
    window.addEventListener(REFERRAL_CLAIMED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(CHECKED_IN_EVENT, load);
      window.removeEventListener(REFERRAL_CLAIMED_EVENT, load);
    };
  }, []);

  if (!data) return null;
  const url = `${SITE_URL}/event?ref=${data.code}`;
  const days = data.st.event_days ?? 0;

  async function copy() {
    try {
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        await navigator.share({ text: e.shareText, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const [pre, post] = e.cardTitle.split("{n}");
  const step = days % 3; // 다음 출석 티켓까지 채운 칸 (0~2)
  const votes = Math.min(data.st.today_votes ?? 0, 5);
  // 받은 추천 (0066): 11/27 부터 하루에 받은 추천 5개마다 1장, 하루 최대 2장
  const recvToday = Math.min(data.st.today_received ?? 0, 10);
  const recvMax = recvToday >= 10;

  return (
    // 테두리: 움직이는 그라데이션 띠 (움직임 줄이기 설정이면 멈춤)
    <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(110deg,#f7c04a,#f0609f,#8d6ae0,#5fb4ec,#f7c04a)] bg-[length:300%_100%] p-[2.5px] shadow-[0_6px_24px_rgba(240,96,159,0.25)] motion-safe:animate-[ticket-border_6s_linear_infinite]">
      <div className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#fffaf0] via-[#fff1f7] to-[#f3eeff] p-4 dark:from-[#2b2230] dark:via-[#2a1c2c] dark:to-[#221b36]">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-baseline gap-1 text-lg font-extrabold">
            <span>{pre}</span>
            <span className="bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] bg-clip-text text-4xl leading-none font-black text-transparent dark:from-[#ff8cc0] dark:to-[#c4b0ff]">{data.st.tickets}</span>
            <span>{post}</span>
          </p>
          <Link href="/event" prefetch={false} className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-lilac-700 shadow-sm ring-1 ring-lilac-200">
            {e.cardMore} →
          </Link>
        </div>

        {/* 티켓 받는 방법 3가지: 한 줄에 하나씩, 진행도와 보상을 바로 보이게 */}
        <p className="mt-3 mb-1.5 text-xs font-extrabold text-ink-soft">{e.waysTitle}</p>
        <ul className="space-y-2">
          <Way
            icon="👍"
            title={e.wayVote}
            reward={e.reward1}
            sub={votes >= 5 ? e.wayVoteDone : fmt(e.wayVoteSub, { n: votes })}
            done={votes >= 5}
            filled={votes}
            total={5}
            action={
              votes < 5 ? (
                <Link href="/board" prefetch={false} className="shrink-0 rounded-lg bg-lilac-500 px-2.5 py-1.5 text-xs font-bold text-white">
                  {e.questGo}
                </Link>
              ) : null
            }
            highlight
          />
          <Way
            icon="✍️"
            title={e.wayRecv}
            reward={e.reward1}
            sub={recvMax ? e.wayRecvMax : fmt(e.wayRecvSub, { n: recvToday })}
            done={recvMax}
            filled={recvToday}
            total={10}
            action={
              recvMax ? null : (
                <Link href="/board/new" prefetch={false} className="shrink-0 rounded-lg bg-lilac-500 px-2.5 py-1.5 text-xs font-bold text-white">
                  {e.writePost}
                </Link>
              )
            }
          />
          <Way icon="📅" title={e.wayAttend} reward={e.reward1} sub={fmt(e.wayAttendSub, { n: 3 - step })} filled={step} total={3} />
          <Way icon="💌" title={e.wayInvite} reward={e.reward2} sub={e.wayInviteSub} />
        </ul>

        <button
          type="button"
          onClick={copy}
          className="relative mt-3 w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#f0609f] via-[#b46ee6] to-[#8d6ae0] py-3 text-sm font-extrabold text-white shadow-[0_4px_14px_rgba(180,110,230,0.45)] transition hover:brightness-110 active:scale-[0.99]"
        >
          <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent motion-safe:animate-[admin-shine_3s_ease-in-out_infinite]" />
          <span className="relative">{copied ? `✅ ${e.copied}` : e.cardCopy}</span>
        </button>
      </div>
    </section>
  );
}

/** 티켓 받는 방법 한 줄: 아이콘 · 제목 · 진행 칸 · 보상(+1장) · 버튼 */
function Way({
  icon,
  title,
  sub,
  reward,
  filled,
  total,
  done = false,
  action,
  highlight = false,
}: {
  icon: string;
  title: string;
  sub: string;
  reward: string;
  filled?: number;
  total?: number;
  done?: boolean;
  action?: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <li
      className={`flex items-center gap-3 rounded-xl bg-surface/90 px-3 py-2.5 ring-1 ${highlight ? "ring-2 ring-[#8d6ae0]/50" : "ring-lilac-200"}`}
    >
      <span aria-hidden className="text-xl leading-none">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-extrabold">
          {title}
          <span className="rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-1.5 py-px text-[11px] font-black text-white">{reward}</span>
        </p>
        {total ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {/* 진행 칸: 빈 칸도 바탕과 구분되게 글자색을 옅게 깐 색 */}
            <span className="flex shrink-0 gap-1" aria-hidden>
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`h-1.5 ${total > 5 ? "w-2.5" : "w-4"} rounded-full ${i < (filled ?? 0) ? "bg-gradient-to-r from-[#f7c04a] to-[#f0609f]" : "bg-ink/15"}`} />
              ))}
            </span>
            <span className={`text-xs ${done ? "font-bold text-emerald-700" : "text-ink-soft"}`}>{sub}</span>
          </div>
        ) : (
          <p className="mt-0.5 text-xs text-ink-soft">{sub}</p>
        )}
      </div>
      {action}
    </li>
  );
}
