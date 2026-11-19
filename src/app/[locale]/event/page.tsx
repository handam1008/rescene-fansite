import type { Metadata } from "next";
import Link from "next/link";
import ReferralNudge from "@/components/ReferralNudge";
import { ReferralCodeForm, ReferralLink, ShareForm } from "@/components/ReferralPanel";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { VoteQuestLine } from "@/components/VoteQuestBar";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { type ReferralStatus } from "@/lib/referral";
import { SITE_URL } from "@/lib/site-url";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { unstable_cache } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  const image = `${SITE_URL}/api/og/event`;
  return {
    title: m.event.title,
    description: m.event.desc,
    alternates: { canonical: "/event" },
    openGraph: { title: m.event.title, description: m.event.desc, url: `${SITE_URL}/event`, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: m.event.title, description: m.event.desc, images: [image] },
  };
}

export const dynamic = "force-dynamic";

/** 티켓 순위 TOP10: 모두에게 같은 내용이라 5분 동안 캐시 (방문마다 전체 티켓을 다시 계산하지 않게) */
const getReferralBoard = unstable_cache(
  async () => {
    const { data } = await createPublicClient().rpc("referral_board", { p_limit: 10 });
    return Array.isArray(data) ? data : [];
  },
  ["event-referral-board-v1"],
  { revalidate: 300 },
);

/** 추천인 티켓 이벤트 (migration 0049) */
export default async function EventPage({ params, searchParams }: LocaleParams & { searchParams: Promise<{ ref?: string }> }) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  if (!isSupabaseConfigured) return <SupabaseNotice />;
  const e = m.event;
  const { ref } = await searchParams;
  const user = await getCurrentUser();
  const supabase = await createClient();

  const [boardRows, mine] = await Promise.all([
    getReferralBoard(),
    user ? Promise.all([supabase.rpc("my_referral_code"), supabase.rpc("my_referral_status")]) : null,
  ]);
  const board = (Array.isArray(boardRows) ? boardRows : []) as { user_id: string; nickname: string; tickets: number; invited: number }[];
  const code = (mine?.[0].data as string | null) ?? null;
  const status = (mine?.[1].data as ReferralStatus | null) ?? null;

  return (
    <div className="space-y-6">
      <ReferralNudge />
      <PageHeader eyebrow={e.eyebrow} title={e.title} description={e.desc} />

      <section className="card border-amber-300 bg-gradient-to-r from-amber-100 via-blush-100 to-lilac-100 p-5">
        <p className="text-lg font-extrabold">{e.prize}</p>
        <p className="mt-1 text-sm font-semibold text-ink-soft">⏰ {e.period}</p>
      </section>

      {!user && ref && <p className="border-2 border-blush-300 bg-blush-50 px-4 py-3 font-bold">{e.invitedHi}</p>}

      <section className="card p-5">
        <h2 className="font-bold">{e.rulesTitle}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {e.rules.map(([what, n]) => (
            <div key={what} className="border border-lilac-200 bg-lilac-50 p-3 text-center">
              <p className="text-xs font-semibold sm:text-sm">{what}</p>
              <p className="mt-1 text-lg font-extrabold text-lilac-700 sm:text-2xl">🎟️ {n}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ink-soft">
          {e.ruleNotes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>

      {user ? (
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
          {status?.can_claim && <ReferralCodeForm />}
        </section>
      ) : null}

      {user ? (
        <ShareForm url={code ? `${SITE_URL}/event?ref=${code}` : `${SITE_URL}/event`} shared={!!status?.shared} ok={!!status?.share_ok} />
      ) : (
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
      )}

      <section className="card p-5">
        <h2 className="font-bold">🏆 {e.boardTitle}</h2>
        {board.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">{e.boardEmpty}</p>
        ) : (
          <ol className="mt-3 divide-y divide-lilac-100">
            {board.map((b, i) => (
              <li key={b.user_id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-6 text-center font-extrabold text-lilac-500">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{b.nickname}</span>
                <span className="text-xs text-ink-soft">{fmt(e.boardInvited, { n: b.invited })}</span>
                <span className="font-extrabold text-lilac-700">🎟️ {fmt(e.ticketsN, { n: b.tickets })}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
