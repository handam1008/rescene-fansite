"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { REFERRAL_CLAIMED_EVENT, REFERRAL_END, type ReferralStatus } from "@/lib/referral";
import { SITE_URL } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/client";
import { VoteQuestLine } from "./VoteQuestBar";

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

  return (
    // 테두리: 움직이는 그라데이션 띠 (움직임 줄이기 설정이면 멈춤)
    <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(110deg,#f7c04a,#f0609f,#8d6ae0,#5fb4ec,#f7c04a)] bg-[length:300%_100%] p-[2.5px] shadow-[0_6px_24px_rgba(240,96,159,0.25)] motion-safe:animate-[ticket-border_6s_linear_infinite]">
      <div className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#fffaf0] via-[#fff1f7] to-[#f3eeff] p-4 dark:from-[#2b2230] dark:via-[#2a1c2c] dark:to-[#221b36]">
        {/* 반짝이 장식 */}
        <span aria-hidden className="pointer-events-none absolute top-2 right-24 text-xs text-amber-400 motion-safe:animate-[supporter-twinkle_2.4s_ease-in-out_infinite]">✦</span>
        <span aria-hidden className="pointer-events-none absolute right-6 bottom-16 text-[10px] text-blush-400 motion-safe:animate-[supporter-twinkle_3s_ease-in-out_0.8s_infinite]">✦</span>
        <span aria-hidden className="pointer-events-none absolute top-10 left-1/2 text-[9px] text-[#b79cf0] motion-safe:animate-[supporter-twinkle_2.8s_ease-in-out_1.4s_infinite]">✦</span>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-1 text-lg font-extrabold">
              <span>{pre}</span>
              <span className="bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] bg-clip-text text-4xl leading-none font-black text-transparent">{data.st.tickets}</span>
              <span>{post}</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-soft">{e.cardSub}</p>
            <div className="mt-2 flex items-center gap-2">
              {/* 출석 3일 = 티켓 1장: 채운 칸 표시 */}
              <span className="flex gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`h-2 w-6 rounded-full ${i < step ? "bg-gradient-to-r from-[#f7c04a] to-[#f0609f]" : "bg-lilac-100"}`} />
                ))}
              </span>
              <span className="text-xs text-ink-soft">{fmt(e.attendLine, { d: days, n: 3 - step })}</span>
            </div>
            {/* 갤러리 일일 퀘스트: 하루 추천 5개 = 티켓 1장 */}
            <div className="mt-1.5">
              <VoteQuestLine todayVotes={data.st.today_votes ?? 0} showGo />
            </div>
          </div>
          <Link href="/event" prefetch={false} className="shrink-0 rounded-full bg-surface/80 px-2.5 py-1 text-xs font-bold text-lilac-700 shadow-sm hover:bg-surface">
            {e.cardMore} →
          </Link>
        </div>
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
