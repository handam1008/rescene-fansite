import type { Locale } from "@/i18n/config";

/**
 * 홈 맨 위 소식 띠. until 이 지나면 저절로 안 보임 (생략하면 계속 표시).
 * 숫자는 공식 집계가 아니면 "집계 중"이라고 꼭 적기
 */
export type NewsItem = {
  id: string;
  emoji: string;
  text: Record<Locale, string>;
  /** 작게 덧붙이는 말 (출처·집계 중 등) */
  note?: Record<Locale, string>;
  href?: string;
  until?: string;
};

export const news: NewsItem[] = [
  {
    // 초동 최종 602,686장: 팬 계정(onrescene) 집계 이미지 기준 (2026-11-10 01:18 KST)
    id: "pulse-first-week-60",
    emoji: "💿",
    text: {
      ko: "리센느 'PULSE' 초동 60만 장 돌파! 🎉",
      ja: "RESCENE『PULSE』初動60万枚突破！🎉",
      en: "RESCENE 'PULSE' tops 600K first-week sales! 🎉",
    },
    note: {
      ko: "초동(11/3~11/9) 602,686장 · 11/10 01:18 팬 집계 기준 · 자체 최고 기록",
      ja: "初動（11/3〜11/9）602,686枚・11/10 01:18 ファン集計基準・自己最高記録",
      en: "602,686 copies, Nov 3–9 · Fan tally as of Nov 10, 1:18 AM KST · New career high",
    },
    href: "/guide",
    until: "2026-11-16T00:00:00+09:00",
  },

  {
    id: "2026-11-06-service-recovery",
    emoji: "📢",
    text: {
      ko: "사이트 이용에 불편을 드려 죄송합니다",
      ja: "サイトのご利用にご不便をおかけし、申し訳ございません",
      en: "We apologize for the disruption to the site",
    },
    note: {
      ko: "11/6 서버 장애·Vercel Pro 전환 및 복구 안내 · 후원은 자율이며 이용에 차별이 없습니다",
      ja: "11/6 障害・Vercel Proへの移行と復旧のお知らせ · 支援は任意で、利用に差はありません",
      en: "Nov 6 outage, Vercel Pro upgrade and recovery · Donations are optional and do not affect access",
    },
    href: "/notices/2026-11-06-service-recovery",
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
];

export function currentNews(now: Date = new Date()) {
  return news.filter((n) => !n.until || new Date(n.until) > now);
}
