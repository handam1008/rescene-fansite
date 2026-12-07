/**
 * 포카 도감 목록 → 카드 상세 → (인증 등록) → 목록으로 돌아올 때 보던 위치 유지 (회원 건의, 2026-12-06).
 * 목록에서 카드를 누를 때 필터 주소와 스크롤 위치를 sessionStorage 에 적어 두고,
 * 상세의 "도감으로" 링크와 목록이 그걸 읽어 같은 필터·같은 위치로 돌려놓음.
 */
const KEY = "rescene-pokedex-return";

export type PokedexReturn = { url: string; y: number };

export function savePokedexReturn() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ url: window.location.pathname + window.location.search, y: window.scrollY }));
  } catch {}
}

export function readPokedexReturn(): PokedexReturn | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return v && typeof v.url === "string" && v.url.startsWith("/photocards") && typeof v.y === "number" ? v : null;
  } catch {
    return null;
  }
}

export function clearPokedexReturn() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
