import type { VideoCard } from "@/components/VideoGrid";
import { INTL_LOCALE, type Locale } from "@/i18n/config";
import { dateFormatter } from "@/lib/date-formatter";
import type { OfficialVideo } from "@/lib/youtube-feed";

/** 올라온 지 이 시간 안이면 NEW */
const NEW_MS = 48 * 3_600_000;

/** 서버에서 날짜 글자까지 만들어 넘김 (방문자 기기 시간대와 상관없이 한국 날짜, 화면 깜빡임 없음) */
export function toVideoCards(videos: OfficialVideo[], locale: Locale): VideoCard[] {
  const day = dateFormatter(INTL_LOCALE[locale], { timeZone: "Asia/Seoul", month: "short", day: "numeric" });
  const now = Date.now();
  return videos.map((v) => ({
    id: v.id,
    title: v.title,
    short: v.short,
    date: v.publishedAt ? day.format(new Date(v.publishedAt)) : "",
    fresh: !!v.publishedAt && now - Date.parse(v.publishedAt) < NEW_MS,
  }));
}
