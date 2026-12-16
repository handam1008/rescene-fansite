import type { Metadata } from "next";
import Link from "next/link";
import TodayActions from "@/components/TodayActions";
import { PageHeader } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { SITE_URL } from "@/lib/site-url";
import { getTodayCard } from "@/lib/today";
import { localeAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  // 이 페이지 링크를 공유하면 미리보기에 오늘 카드가 뜨게
  const image = `/today/card?lang=${locale}`;
  return {
    title: m.today.title,
    description: m.today.desc,
    openGraph: { title: m.today.title, description: m.today.desc, images: [{ url: image, width: 1080, height: 1350 }] },
    twitter: { card: "summary_large_image", images: [image] },
    alternates: await localeAlternates("/today"),
  };
}

// 일정·투표는 코드에 있는 데이터라 방문마다 다시 그릴 필요 없음. 자정이 지나도 최대 10분 안에 새 날짜로
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

/** 오늘의 리센느: 카드 이미지를 보고, 저장하고, X·카톡에 바로 올리기 */
export default async function TodayPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const card = await getTodayCard(locale);
  // 날짜를 주소에 넣어서 어제 카드가 캐시에서 나오지 않게
  const imageUrl = `/today/card?lang=${locale}&d=${card.dateKey}`;

  const lines = [fmt(m.today.postText, { date: card.dateLabel })];
  if (card.comeback && card.comeback.big.startsWith("D")) lines.push(fmt(m.today.postDday, { album: card.comeback.album, dday: card.comeback.big }));
  lines.push("", m.today.postMore, `${SITE_URL}/today`, "", "#RESCENE #리센느");

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader eyebrow="Today" title={m.today.title} description={m.today.desc} />
      {/* eslint-disable-next-line @next/next/no-img-element -- 직접 만든 카드 이미지 */}
      <img src={imageUrl} alt={m.today.cardAlt} width={1080} height={1350} className="mb-4 h-auto w-full border border-lilac-200 bg-surface" />
      <TodayActions imageUrl={imageUrl} fileName={`rescene-today-${card.dateKey}.png`} postText={lines.join("\n")} />
      <div className="mt-6 grid gap-2">
        <Link href="/cheer" className="btn border border-lilac-300 bg-surface py-2.5 text-center text-sm font-bold text-lilac-700 hover:bg-lilac-50">
          {m.cheer.homeLink}
        </Link>
      </div>
    </div>
  );
}
