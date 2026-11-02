import type { Locale } from "@/i18n/config";

/**
 * 리마인 레벨: 경험치(profiles.exp, 0031 SQL)로 정해짐. 위에서부터 낮은 단계 순서.
 * 경험치 얻는 법: 출석 +10(7일 연속마다 +50) · 내 글 추천 +5 · 글쓰기 +5(하루 3개) · 퀴즈 +2(하루 5판)
 *   · 포카 인증 승인 +10 · 빈 도감 카드 처음 채우기 +20 (0032)
 * 기준·이름은 자유롭게 바꿔도 됨 (DB 는 경험치 숫자만 가지고 있음)
 */
export const levels = [
  { level: 1, min: 0, emoji: "🌱", name: { ko: "새싹 리마인", ja: "新芽REMINE", en: "Sprout REMINE" }, className: "bg-mint-dream-200 text-emerald-700" },
  { level: 2, min: 30, emoji: "🌿", name: { ko: "아기 리마인", ja: "ベビーREMINE", en: "Baby REMINE" }, className: "bg-mint-dream-200 text-emerald-700" },
  { level: 3, min: 100, emoji: "💜", name: { ko: "열심 리마인", ja: "がんばりREMINE", en: "Eager REMINE" }, className: "bg-lilac-100 text-lilac-700" },
  { level: 4, min: 300, emoji: "⭐", name: { ko: "찐 리마인", ja: "ガチREMINE", en: "True REMINE" }, className: "bg-lilac-200 text-lilac-700" },
  { level: 5, min: 700, emoji: "🔥", name: { ko: "골수 리마인", ja: "筋金入りREMINE", en: "Diehard REMINE" }, className: "bg-lilac-500 text-white" },
  { level: 6, min: 1500, emoji: "👑", name: { ko: "레전드 리마인", ja: "レジェンドREMINE", en: "Legend REMINE" }, className: "bg-gradient-to-r from-lilac-500 to-blush-400 text-white" },
  { level: 7, min: 3000, emoji: "💎", name: { ko: "리센느 수호자", ja: "RESCENEの守護者", en: "RESCENE Guardian" }, className: "bg-gradient-to-r from-amber-400 to-blush-400 text-white" },
] as const;

export type Level = (typeof levels)[number];

export function levelFor(exp: number | null | undefined): Level {
  const e = exp ?? 0;
  return [...levels].reverse().find((l) => e >= l.min) ?? levels[0];
}

/** 다음 레벨까지: 지금 단계 안에서 몇 % 왔는지, 남은 경험치 (최고 레벨이면 null) */
export function levelProgress(exp: number | null | undefined) {
  const e = exp ?? 0;
  const now = levelFor(e);
  const next = levels.find((l) => l.min > e);
  if (!next) return { now, next: null, pct: 100, left: 0 };
  return { now, next, pct: Math.round(((e - now.min) / (next.min - now.min)) * 100), left: next.min - e };
}

export const levelName = (l: Level, locale: Locale) => l.name[locale];
