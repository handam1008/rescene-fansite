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

  return (
    <section className="card border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-blush-50 to-lilac-50 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-extrabold">{fmt(e.cardTitle, { n: data.st.tickets })}</p>
          <p className="mt-0.5 text-xs font-semibold text-ink-soft">{e.cardSub}</p>
          <p className="mt-1 text-xs text-ink-soft">{fmt(e.attendLine, { d: days, n: 3 - (days % 3) })}</p>
        </div>
        <Link href="/event" prefetch={false} className="shrink-0 text-xs font-bold text-lilac-700 underline">
          {e.cardMore} →
        </Link>
      </div>
      <button type="button" onClick={copy} className="btn mt-3 w-full border-2 border-lilac-500 bg-lilac-500 py-2.5 text-sm font-extrabold text-white hover:bg-lilac-700">
        {copied ? `✅ ${e.copied}` : e.cardCopy}
      </button>
    </section>
  );
}
