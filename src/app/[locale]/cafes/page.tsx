import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui";
import ShareButtons from "@/components/ShareButtons";
import CafeList from "@/components/CafeList";
import { upcomingCafes } from "@/data/birthday-cafes";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.cafes.title, description: m.cafes.desc };
}

// 끝난 카페가 저절로 빠지도록 1시간마다 다시 생성
export const revalidate = 3600;

/** 팬 생일카페 목록 (data/birthday-cafes.ts). 카페마다 네이버·카카오·구글 지도 버튼, 가까운 순 정렬 */
export default async function CafesPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  const t = m.cafes;
  const cafes = upcomingCafes();

  return (
    <>
      <PageHeader eyebrow="Birthday Café" title={`🎂 ${t.title}`} description={t.desc} />
      <ShareButtons text={`🎂 ${t.title} · RESCENE`} className="-mt-3 mb-5" />
      {cafes.length === 0 ? (
        <EmptyState>{t.empty}</EmptyState>
      ) : (
        <CafeList cafes={cafes} />
      )}
      <p className="mt-6 text-xs text-ink-soft">
        {t.source}{" "}
        <a href="https://www.remine.ing/cafe" target="_blank" rel="noopener noreferrer" className="underline">
          remine.ing/cafe ↗
        </a>
      </p>
    </>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/cafes 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/cafes") };
}
