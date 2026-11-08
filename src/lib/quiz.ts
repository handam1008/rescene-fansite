/**
 * 리센느 퀴즈 배틀 문제 만들기. 같은 seed 면 누구에게나 같은 문제·같은 보기 순서가 나와서
 * 1대1 대결에서 두 사람이 똑같은 문제를 풉니다 (언어만 각자 화면 언어로).
 * 문제는 공식 앨범 소개로 확인한 PULSE 문제 은행에서 골라요.
 */
import { pulseQuiz } from "@/data/pulse-quiz";
import type { Locale } from "@/i18n/config";

/** 실시간 대기실 채널 이름 (배틀 화면과 홈 배너가 같이 씀) */
// 로컬 테스트 때는 NEXT_PUBLIC_BATTLE_LOBBY 로 다른 채널을 써서 실제 사이트 대기실과 섞이지 않게
export const BATTLE_LOBBY = `${process.env.NEXT_PUBLIC_BATTLE_LOBBY || "battle-lobby-v1"}-pulse-v1`;
/**
 * 대기실 한 사람의 presence 기록 중 가장 최근 것. 상태를 바꾸면 잠깐 옛 기록과 새 기록이 같이 있어서
 * 배열 순서가 아니라 since(시각)로 고름
 */
export function latestMeta<T extends { since?: number }>(metas: T[]): T | undefined {
  return metas.reduce<T | undefined>((a, m) => (!a || (Number(m.since) || 0) >= (Number(a.since) || 0) ? m : a), undefined);
}

export const QUESTION_COUNT = 10;
export const SECONDS_PER_QUESTION = 15;

export type QuizQuestion = { id: string; text: string; options: string[]; answer: number };

/** seed 로 정해지는 난수 (mulberry32) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], r: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}

export function buildQuiz(seed: number, locale: Locale): QuizQuestion[] {
  const r = rng(seed);
  // 언어에 관계없이 같은 문제·보기 순서를 사용해야 실시간 대결이 공정해요.
  return shuffle(pulseQuiz, r).slice(0, QUESTION_COUNT).map((question) => {
    const localized = question[locale];
    const order = shuffle([0, 1, 2, 3], r);
    return {
      id: question.id,
      text: localized[0],
      options: order.map((i) => localized[i + 1]),
      answer: order.indexOf(0),
    };
  });
}

/** 점수 → 칭호 (0~2, 3~4, 5~6, 7~8, 9~10) */
export function gradeIndex(score: number) {
  return Math.min(4, Math.floor(score / 2.5));
}
