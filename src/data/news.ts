import type { Locale } from "@/i18n/config";

/**
 * 홈 맨 위 소식 띠 (초동·1위 같은 큰 소식). until 이 지나면 저절로 안 보임.
 * 숫자는 공식 집계가 아니면 "집계 중"이라고 꼭 적기
 */
export type NewsItem = {
  id: string;
  emoji: string;
  text: Record<Locale, string>;
  /** 작게 덧붙이는 말 (출처·집계 중 등) */
  note?: Record<Locale, string>;
  href?: string;
  until: string;
};

export const news: NewsItem[] = [
  {
    id: "pulse-melon-4m",
    emoji: "🎧",
    text: {
      ko: "PULSE 발매 하루 만에 멜론 스트리밍 400만 돌파! 🎉",
      ja: "PULSE、リリース1日でMelonストリーミング400万突破！🎉",
      en: "PULSE passes 4 million Melon streams within a day of release! 🎉",
    },
    note: {
      ko: "멜론 기준 11/4 17:20 누적 418만 · 팬 집계로는 걸그룹 역대 24시간 스트리밍 1위",
      ja: "Melon基準 11/4 17:20 累計418万・ファン集計ではガールズグループ歴代24時間ストリーミング1位",
      en: "4.18M on Melon as of Nov 4, 5:20 PM KST · Fan tallies call it the most for a girl group in 24 hours",
    },
    href: "/guide",
    until: "2026-11-11T00:00:00+09:00",
  },
  {
    id: "with-melon-1",
    emoji: "🏆",
    text: {
      ko: "'With' 발매 2시간 만에 멜론 TOP100 1위! 🎉",
      ja: "『With』リリース2時間でMelon TOP100 1位！🎉",
      en: "'With' hits #1 on Melon TOP100 just 2 hours after release! 🎉",
    },
    note: {
      ko: "11/3 20:00 멜론 TOP100 기준 · 수록곡도 4·6위 · 1위 지키려면 스밍 계속!",
      ja: "11/3 20:00 Melon TOP100基準・収録曲も4・6位・1位キープはストリーミングで！",
      en: "Melon TOP100 as of Nov 3, 8 PM KST · B-sides at #4 and #6 · Keep streaming to stay #1!",
    },
    href: "/guide",
    until: "2026-11-05T00:00:00+09:00",
  },
  {
    id: "pulse-day1-sales",
    emoji: "🎉",
    text: {
      ko: "PULSE 첫날 판매량 13만 장 돌파! 리센느 커리어 하이",
      ja: "PULSE初日販売13万枚突破！RESCENEキャリアハイ",
      en: "PULSE sold over 130K copies on day one — RESCENE's career high!",
    },
    note: {
      ko: "한터차트 집계 중 · 초동은 11/9까지",
      ja: "Hanteo集計中・初動は11/9まで",
      en: "Hanteo count in progress · first week ends Nov 9",
    },
    href: "/comeback",
    until: "2026-11-10T00:00:00+09:00",
  },
];

export function currentNews(now: Date = new Date()) {
  return news.filter((n) => new Date(n.until) > now);
}
