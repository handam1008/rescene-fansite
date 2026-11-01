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

/** 'With' 발매(11/3 18:00) 뒤 질문 */
const afterRelease: QuickPoll = {
  id: "with-first-impression",
  question: {
    ko: "'With' 첫인상, 몇 점?",
    ja: "『With』の第一印象は何点？",
    en: "First impression of 'With' — your score?",
  },
  options: [
    { key: "s100", emoji: "💯", label: { ko: "100점 만점에 100점", ja: "100点満点", en: "A perfect 100" } },
    { key: "s90", emoji: "😍", label: { ko: "벌써 중독됐어요", ja: "もう中毒です", en: "Already addicted" } },
    { key: "s80", emoji: "🎧", label: { ko: "들을수록 좋아요", ja: "聴くほど好き", en: "Grows on me" } },
    { key: "mv", emoji: "🎬", label: { ko: "뮤비가 미쳤어요", ja: "MVが最高", en: "The MV is insane" } },
    { key: "bside", emoji: "💿", label: { ko: "수록곡이 더 좋아요", ja: "収録曲の方が好き", en: "I prefer a B-side" } },
  ],
};

export const POLL_SWITCH_AT = "2026-11-03T18:00:00+09:00";

/** 지금 보여줄 투표: 'With' 발매 시각이 지나면 자동으로 발매 후 질문 */
export function currentPoll(now: Date = new Date()): QuickPoll {
  return now >= new Date(POLL_SWITCH_AT) ? afterRelease : beforeRelease;
}
