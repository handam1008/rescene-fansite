import YouTubeLite from "./YouTubeLite";
import { getI18n } from "@/i18n/server";
import { fmt, INTL_LOCALE } from "@/i18n/config";
import { dateFormatter } from "@/lib/date-formatter";
import { getOfficialVideos, OFFICIAL_CHANNEL_URL } from "@/lib/youtube-feed";

/**
 * 홈: 리센느 공식 유튜브 최근 영상 (유튜브 RSS, 1시간마다 새로). 누르면 그 자리에서 재생,
 * 💬 댓글은 그 영상 갤러리 글로 (/api/video-post 가 없으면 만들어 줌)
 */
const NEW_MS = 48 * 3_600_000;

export default async function OfficialVideos({ limit = 6 }: { limit?: number }) {
  const [{ m, locale }, all] = await Promise.all([getI18n(), getOfficialVideos()]);
  const videos = all.slice(0, limit);
  if (videos.length === 0) return null;
  const day = dateFormatter(INTL_LOCALE[locale], { timeZone: "Asia/Seoul", month: "short", day: "numeric" });
  const now = Date.now();

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{m.ov.title}</h2>
        <a href={OFFICIAL_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-semibold text-lilac-500 hover:text-lilac-700">
          {m.ov.channel} ↗
        </a>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3">
        {videos.map((v) => {
          const fresh = now - Date.parse(v.publishedAt) < NEW_MS;
          return (
            <li key={v.id} className="min-w-0">
              <YouTubeLite videoId={v.id} title={v.title} playLabel={fmt(m.ov.play, { title: v.title })} small />
              <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold">{v.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                {fresh && <span className="bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{m.ov.new}</span>}
                {v.short && <span className="border border-lilac-300 px-1.5 py-0.5 text-[10px] font-semibold text-lilac-700">{m.ov.short}</span>}
                <span>{day.format(new Date(v.publishedAt))}</span>
                <a href={`/api/video-post?v=${v.id}`} rel="nofollow" className="ml-auto font-semibold text-lilac-500 hover:text-lilac-700">
                  {m.ov.comments}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
