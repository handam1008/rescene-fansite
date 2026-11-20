"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ReferralCodeForm, ReferralLink, ShareForm } from "@/components/ReferralPanel";
import { VoteQuestLine } from "@/components/VoteQuestBar";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import type { ReferralStatus } from "@/lib/referral";
import { SITE_URL } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/client";

/**
 * 이벤트 페이지의 "내 티켓" 부분 (로그인 여부·내 초대 코드·티켓 수).
 * 이 부분만 브라우저에서 불러와서 이벤트 페이지 전체는 미리 만들어 둘 수 있음
 */
export default function EventMine() {
  const { m } = useI18n();
  const e = m.event;
  const [me, setMe] = useState<{ code: string | null; status: ReferralStatus | null } | null | undefined>(undefined);
  const [invited, setInvited] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return setMe(null);
    const [{ data: code }, { data: st }] = await Promise.all([supabase.rpc("my_referral_code"), supabase.rpc("my_referral_status")]);
    setMe({ code: (code as string | null) ?? null, status: (st as ReferralStatus | null) ?? null });
  }, []);

  useEffect(() => {
    setInvited(new URLSearchParams(window.location.search).has("ref"));
    void load();
  }, [load]);

  // 확인 중: 자리만 잡아 둠 (내용이 갑자기 밀리지 않게)
  if (me === undefined) return <section className="card h-40 animate-pulse p-5" aria-hidden />;

  if (me === null) {
    return (
      <>
        {invited && <p className="border-2 border-blush-300 bg-blush-50 px-4 py-3 font-bold">{e.invitedHi}</p>}
        <section className="card p-5 text-center">
          <p className="font-bold">{e.loginTitle}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/signup" className="btn border-2 border-lilac-500 bg-lilac-500 px-5 py-2.5 font-bold text-white">
              {e.signup}
            </Link>
            <Link href="/login?next=/event" className="btn border-2 border-lilac-300 bg-surface px-5 py-2.5 font-bold text-lilac-700">
              {e.login}
            </Link>
          </div>
        </section>
      </>
    );
  }

  const { code, status } = me;
  const reload = () => void load();
  return (
    <>
      <section className="card space-y-4 p-5">
        <h2 className="font-bold">{e.myTitle}</h2>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="border border-lilac-200 p-3">
            <p className="text-xs font-bold text-ink-soft">{e.myTickets}</p>
            <p className="mt-1 text-2xl font-extrabold text-lilac-700">🎟️ {fmt(e.ticketsN, { n: status?.tickets ?? 0 })}</p>
          </div>
          <div className="border border-lilac-200 p-3">
            <p className="text-xs font-bold text-ink-soft">{e.invited}</p>
            <p className="mt-1 text-lg font-extrabold">{fmt(e.invitedN, { n: status?.invited ?? 0, c: status?.confirmed ?? 0 })}</p>
          </div>
        </div>
        {status && <p className="text-sm font-semibold">{fmt(e.attendLine, { d: status.event_days ?? 0, n: 3 - ((status.event_days ?? 0) % 3) })}</p>}
        {status && <VoteQuestLine todayVotes={status.today_votes ?? 0} showGo />}
        {(status?.invited ?? 0) > (status?.confirmed ?? 0) && <p className="text-xs text-ink-soft">⏳ {e.pendingHint}</p>}
        {status?.referred_by && <p className="text-sm font-semibold">💌 {fmt(e.referredBy, { name: status.referred_by, n: Math.min(status.my_days, 3) })}</p>}
        <div className="border-2 border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/40">
          <p className="font-bold">{e.inviteHowTitle}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {e.inviteHow.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>
        {code && <ReferralLink url={`${SITE_URL}/event?ref=${code}`} />}
        <p className="text-xs text-ink-soft">
          💬 {e.helpNote}{" "}
          <Link href="/contact" className="font-bold text-lilac-700 underline">
            {e.helpLink}
          </Link>
        </p>
        {status?.can_claim && <ReferralCodeForm onDone={reload} />}
      </section>
      <ShareForm url={code ? `${SITE_URL}/event?ref=${code}` : `${SITE_URL}/event`} shared={!!status?.shared} ok={!!status?.share_ok} onDone={reload} />
    </>
  );
}
