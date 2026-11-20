/**
 * 2027학년도 리센느 수능 (/suneung, 0059 SQL). 문제지는 public/suneung/p1~p5.webp (출제자 밥이5이쉬 님 팬 제작).
 * 등급: 1등급 1~10위 · 2등급 11~27위 · 3등급 28~57위 (0060, 참여 250명 기준 수능 비율).
 * 정답은 화면 코드에 두지 않음 (DB suneung_key 에서만 채점). 여기는 배점만.
 */
export const SUNEUNG_CLOSES = "2026-12-14T00:00:00+09:00";
export const SUNEUNG_PAGES = [1, 2, 3, 4, 5];
/** 3점 문항 (나머지는 2점, 총 50점) */
export const THREE_POINT = new Set([2, 5, 8, 9, 12, 14, 15, 16, 17, 18]);
export const pointsOf = (q: number) => (THREE_POINT.has(q) ? 3 : 2);
