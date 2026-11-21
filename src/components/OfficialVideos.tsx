import { getI18n } from "@/i18n/server";
import { toVideoCards } from "@/lib/video-cards";
import { getOfficialVideos } from "@/lib/youtube-feed";
import { MoreLink } from "./ui";
import VideoGrid from "./VideoGrid";

/** 홈: 리센느 공식 유튜브 최근 영상 몇 개 (유튜브 RSS, 1시간마다). 누르면 공식영상 탭의 그 영상으로 */
export default async function OfficialVideos({ limit = 6 }: { limit?: number }) {
  const [{ m, locale }, all] = await Promise.all([getI18n(), getOfficialVideos()]);
  if (all.length === 0) return null;
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{m.ov.title}</h2>
        <MoreLink href="/videos">{m.ov.all}</MoreLink>
      </div>
      <div className="mt-4">
        <VideoGrid videos={toVideoCards(all.slice(0, limit), locale)} />
      </div>
    </section>
  );
}
