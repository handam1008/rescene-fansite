import type { Locale } from "@/i18n/config";

/**
 * 홈 화면 원클릭 투표 (0017 SQL). 질문을 바꾸려면 id 를 새로 정하고 질문·보기를 고치면 됨
 * (id 가 바뀌면 표가 0부터 다시 시작). 보기 key 는 30자 이하 영문.
 */
export type QuickPoll = {
  id: string;
  question: Record<Locale, string>;
  options: { key: string; emoji: string; label: Record<Locale, string> }[];
};

/** 컴백 전 질문 */
const beforeRelease: QuickPoll = {
  id: "pulse-expect",
  question: {
    ko: "PULSE 컴백, 제일 기대되는 건?",
    ja: "PULSEカムバック、いちばん楽しみなのは？",
    en: "What are you most excited for in the PULSE comeback?",
  },
  options: [
    { key: "title", emoji: "🎵", label: { ko: "타이틀곡", ja: "タイトル曲", en: "Title track" } },
    { key: "mv", emoji: "🎬", label: { ko: "뮤직비디오", ja: "MV", en: "Music video" } },
    { key: "stage", emoji: "💃", label: { ko: "무대·안무", ja: "ステージ・ダンス", en: "Stages & choreo" } },
    { key: "visual", emoji: "📸", label: { ko: "콘셉트·비주얼", ja: "コンセプト・ビジュアル", en: "Concept & visuals" } },
    { key: "bsides", emoji: "💿", label: { ko: "수록곡", ja: "収録曲", en: "B-sides" } },
  ],
};

/** 'With' 발매(11/3 18:00) 뒤 질문: PULSE 수록곡 5곡 중 최애곡 */
const afterRelease: QuickPoll = {
  id: "pulse-favorite-track",
  question: {
    ko: "PULSE 수록곡 중 내 최애곡은?",
    ja: "PULSEの収録曲で一番好きな曲は？",
    en: "Your favorite track on PULSE?",
  },
  options: [
    { key: "with", emoji: "💜", label: { ko: "With", ja: "With", en: "With" } },
    { key: "finest", emoji: "✨", label: { ko: "Finest Thing", ja: "Finest Thing", en: "Finest Thing" } },
    { key: "insideout", emoji: "🌸", label: { ko: "백화요란", ja: "百花繚乱", en: "Inside Out" } },
    { key: "meme", emoji: "😆", label: { ko: "MEME", ja: "MEME", en: "MEME" } },
    { key: "dragon", emoji: "🐉", label: { ko: "Dragon", ja: "Dragon", en: "Dragon" } },
  ],
};

export const POLL_SWITCH_AT = "2026-11-03T18:00:00+09:00";

/** 지금 보여줄 투표: 'With' 발매 시각이 지나면 자동으로 발매 후 질문 */
export function currentPoll(now: Date = new Date()): QuickPoll {
  return now >= new Date(POLL_SWITCH_AT) ? afterRelease : beforeRelease;
}
