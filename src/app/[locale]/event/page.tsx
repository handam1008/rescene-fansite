import type { Metadata } from "next";
import ReferralNudge from "@/components/ReferralNudge";
import EventMine from "@/components/EventMine";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { SITE_URL } from "@/lib/site-url";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { localeAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  const image = `${SITE_URL}/api/og/event`;
  return {
    title: m.event.title,
    description: m.event.desc,
    alternates: await localeAlternates("/event"),
    openGraph: { title: m.event.title, description: m.event.desc, url: `${SITE_URL}/event`, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: m.event.title, description: m.event.desc, images: [image] },
  };
}

// 내 티켓 부분은 브라우저에서 불러오고, 나머지(규칙·순위)는 15분마다 새로 만듦
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

/** 티켓 순위 TOP10: 모두에게 같은 내용이라 5분 동안 캐시 (방문마다 전체 티켓을 다시 계산하지 않게) */
const getReferralBoard = unstable_cache(
  async () => {
    const { data } = await createPublicClient().rpc("referral_board", { p_limit: 10 });
    return Array.isArray(data) ? data : [];
  },
  ["event-referral-board-v1"],
  { revalidate: 3600 },
);

/** 추천인 티켓 이벤트 (migration 0049) */
export default async function EventPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  if (!isSupabaseConfigured) return <SupabaseNotice />;
  const e = m.event;
  const boardRows = await getReferralBoard();
  const board = (Array.isArray(boardRows) ? boardRows : []) as { user_id: string; nickname: string; tickets: number; invited: number }[];

  return (
    <div className="space-y-6">
      <ReferralNudge />
      <PageHeader eyebrow={e.eyebrow} title={e.title} description={e.desc} />

      <section className="card border-amber-300 bg-gradient-to-r from-amber-100 via-blush-100 to-lilac-100 p-5">
        <p className="text-lg font-extrabold">{e.prize}</p>
        <p className="mt-1 text-sm font-semibold text-ink-soft">⏰ {e.period}</p>
      </section>

      {/* 내 티켓·초대 코드·공유 인증은 브라우저에서 불러옴 (페이지는 미리 만들어 둠) */}
      <EventMine />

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
