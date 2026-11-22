import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ShareButtons from "@/components/ShareButtons";
import VideoGrid from "@/components/VideoGrid";
import VideoReactions from "@/components/VideoReactions";
import YouTubeLite from "@/components/YouTubeLite";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale } from "@/i18n/server";
import { toVideoCards } from "@/lib/video-cards";
import { getOfficialVideo, getOfficialVideos } from "@/lib/youtube-feed";
import { localeAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string; id: string }> };

/** 처음 열릴 때 만들어 두고 1시간마다 새로 (좋아요·소감은 브라우저에서) */
// 영상 제목·다른 영상 목록만 서버에서 (좋아요·소감은 브라우저). 6시간마다 (Vercel CPU, 2026-11-22)
export const revalidate = 21600;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await setRequestLocale(params);
  const { id } = await params;
  const video = await getOfficialVideo(id);
  if (!video) return {};
  const { m } = await getI18n();
  return {
    title: video.title,
    description: m.ov.pageDesc,
    alternates: await localeAlternates(`/videos/${id}`),
    openGraph: { images: [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`] },
  };
}

/** 공식영상 하나: 재생 + 좋아요 + 소감, 아래에 다른 영상 */
export default async function VideoPage({ params }: Props) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const { id } = await params;
  const video = await getOfficialVideo(id);
  if (!video) notFound();
  const others = (await getOfficialVideos(21600)).filter((v) => v.id !== id).slice(0, 6);
  const [card] = toVideoCards([video], locale);

  return (
    <div className="space-y-6">
      <Link href="/videos" className="text-sm font-semibold text-lilac-700 hover:underline">
        ← {m.ov.back}
      </Link>
      <article className="card p-4 sm:p-6">
        <div className={video.short ? "mx-auto max-w-sm" : ""}>
          <YouTubeLite videoId={video.id} title={video.title} playLabel={fmt(m.ov.play, { title: video.title })} />
        </div>
        <h1 className="mt-4 text-lg leading-snug font-bold sm:text-xl">{video.title}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
          {card.date && <span>{card.date}</span>}
          {video.short && <span>{m.ov.short}</span>}
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-lilac-500 hover:text-lilac-700">
            {m.ov.watchOnYoutube}
          </a>
        </div>
        <div className="mt-5">
          <VideoReactions videoId={video.id} />
        </div>
        <div className="mt-6">
          <ShareButtons text={video.title} path={`/videos/${video.id}`} />
        </div>
      </article>

      {others.length > 0 && (
        <section className="card p-5">
          <h2 className="font-bold">{m.ov.others}</h2>
          <div className="mt-4">
            <VideoGrid videos={toVideoCards(others, locale)} stats />
          </div>
        </section>
      )}
    </div>
  );
}
