import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import VideoGrid from "@/components/VideoGrid";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { toVideoCards } from "@/lib/video-cards";
import { getOfficialVideos, OFFICIAL_CHANNEL_URL } from "@/lib/youtube-feed";
import { localeAlternates } from "@/lib/seo";

/** 영상 목록은 유튜브 RSS (1시간마다). 좋아요·소감 수는 브라우저에서 한 번에 불러옴 */
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.ov.pageTitle, description: m.ov.pageDesc, alternates: await localeAlternates("/videos") };
}

/** 공식영상 탭: 리센느 공식 유튜브 최신 영상 쭉 (최대 15개, 유튜브 피드가 주는 만큼) */
export default async function VideosPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const videos = await getOfficialVideos();
  return (
    <>
      <PageHeader eyebrow="Official Videos" title={`📺 ${m.ov.pageTitle}`} description={m.ov.pageDesc} />
      <div className="mb-4 flex justify-end">
        <a href={OFFICIAL_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-lilac-500 hover:text-lilac-700">
          {m.ov.channel} ↗
        </a>
      </div>
      {videos.length === 0 ? (
        <p className="card p-6 text-sm text-ink-soft">{m.ov.empty_list}</p>
      ) : (
        <VideoGrid videos={toVideoCards(videos, locale)} stats />
      )}
    </>
  );
}
