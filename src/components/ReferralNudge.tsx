"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { REFERRAL_CLAIMED_EVENT, REFERRAL_END, type ReferralStatus } from "@/lib/referral";
import { createClient } from "@/lib/supabase/client";

/**
 * 친구 초대로 가입했는데 아직 출석 3일을 못 채운 회원에게만 맨 위에 "n일 더 접속하고 응모권 가져가세요!" 표시.
 * 출석·코드 등록이 끝나면 다시 확인함
 */
export default function ReferralNudge() {
  const { m } = useI18n();
  const e = m.event;
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    if (Date.now() >= new Date(REFERRAL_END).getTime()) return;
    const supabase = createClient();
    let alive = true;
    const load = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const { data } = await supabase.rpc("my_referral_status");
      const st = data as ReferralStatus | null;
      if (alive) setDays(st?.referred_by && st.my_days < 3 ? st.my_days : null);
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

  if (days === null) return null;
  return (
    <Link
      href="/event"
      prefetch={false}
      className="btn card flex items-center gap-3 border-2 border-blush-300 bg-gradient-to-r from-blush-100 via-lilac-100 to-sky-100 px-5 py-3.5 text-ink"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base font-extrabold sm:text-lg">{fmt(e.nudge, { n: 3 - days })}</span>
        <span className="mt-0.5 block text-xs font-semibold opacity-85">{fmt(e.nudgeNote, { d: days })}</span>
      </span>
      <span aria-hidden className="shrink-0 font-bold">→</span>
    </Link>
  );
}
