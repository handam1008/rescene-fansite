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
  /** true 면 홈 맨 위(대문 사진보다 위)에 따로 표시 */
  pin?: boolean;
};

export const news: NewsItem[] = [
  {
    // 추천인 티켓 이벤트 (/event, migration 0049·0054). 맨 위 고정. 12/13 23:59 마감 (11/29 에서 연장, 갤러리 일일 퀘스트 추가)
    id: "2026-birthday-referral-event",
    emoji: "🎟️",
    text: {
      ko: "이벤트 12/13까지 연장! 갤러리에서 추천하고 글만 써도 응모 티켓 🎟️",
      ja: "イベント12/13まで延長！ギャラリーでおすすめ・投稿するだけで応募チケット 🎟️",
      en: "Event extended to Dec 13! Earn tickets by upvoting and posting in the gallery 🎟️",
    },
    note: {
      ko: "리센느 PULSE 앨범 2명 · 하루 추천 5개 1장 · 내 글이 추천 5개 받으면 1장 · 출석 3일 1장 · 친구 초대 2장 · ~12/13",
      ja: "RESCENE『PULSE』アルバム2名・1日5件おすすめで1枚・投稿がおすすめ5件で1枚・3日出席で1枚・友だち招待で2枚・〜12/13",
      en: "RESCENE 'PULSE' album for 2 · 1 ticket for 5 upvotes a day · 1 per 5 upvotes received · 1 per 3 check-ins · 2 per friend · Until Dec 13",
    },
    href: "/event",
    pin: true,
    until: "2026-12-14T00:00:00+09:00",
  },
  {
    // 생일카페 목록: 리마인 팬페이지(remine.ing/cafe) 정리 기준 (2026-11-11 확인). 제나 11/27, 미나미 11/29
    id: "2026-zena-minami-birthday-cafes",
    emoji: "🎂",
    text: {
      ko: "제나(11/27)·미나미(11/29) 생일카페 14곳 열려요!",
      ja: "ジェナ（11/27）・ミナミ（11/29）の誕生日カフェ14か所！",
      en: "14 birthday cafés for Zena (Nov 27) & Minami (Nov 29)!",
    },
    note: {
      ko: "11/21~11/29 · 대부분 홍대(마포), 강남·부산도 · 장소·시간은 목록에서",
      ja: "11/21〜11/29・ほとんどが弘大（麻浦）、江南・釜山も・場所と時間はリストで",
      en: "Nov 21–29 · Mostly Hongdae (Mapo), plus Gangnam & Busan · See the list for places and hours",
    },
    href: "/cafes",
    until: "2026-11-30T00:00:00+09:00",
  },
  {
    // 텐아시아 단독 보도(2026-11-10). 공식 발표 전이라 "보도"로 표시. 공식 공지가 나오면 날짜·장소·예매 갱신
    id: "2027-02-concert-report",
    emoji: "🎤",
    text: {
      ko: "리센느, 내년 2월 서울 단독 콘서트 연다!",
      ja: "RESCENE、来年2月にソウルで単独コンサート開催へ！",
      en: "RESCENE to hold a solo concert in Seoul next February!",
    },
    note: {
      ko: "텐아시아 단독 보도 (공식 발표 전) · 예매는 12월 시작 예상",
      ja: "TENASIA単独報道（公式発表前）・チケット販売は12月開始の見込み",
      en: "Reported by TENASIA (not yet official) · Ticketing expected to open in December",
    },
    href: "https://www.tenasia.co.kr/article/2026111075474",
    until: "2026-12-01T00:00:00+09:00",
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
