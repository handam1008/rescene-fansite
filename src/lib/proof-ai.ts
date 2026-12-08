/*
 * 운영자 인증 확인용 AI 판단 (AdminProofCheck·AdminAiBatch 공용).
 * 규칙 (운영자 제보 2026-12-08: lip bomb 원이 카드에 다른 멤버 카드를 추천함 → 정답 칸은 도감 사진이 없는 빈 칸이었음):
 * - 멤버는 회원이 고른 멤버로 고정. AI 는 같은 멤버 카드 안에서만 비교·추천
 * - 1등이 2등보다 확실히 앞설 때만 "같은 카드"/"다른 카드" 판단
 * - 애매하면 추천하지 않고, 같은 멤버·같은 세트의 빈 칸(도감 사진 없음)을 후보로 보여줌
 */
import { pokedexMemberName } from "@/data/members";
import { similarity } from "@/lib/card-embed";
import { createClient } from "@/lib/supabase/client";

export type CardRef = { id: number; album: string; member: string; label: string; hasImage: boolean; vec?: string; name: string };
export type Judgement = {
  kind: "same" | "other" | "unclear";
  /** 회원이 고른 카드의 같은 멤버 안 등수(1부터)·점수. 도감 사진이 없으면 null */
  own: { rank: number; s: number } | null;
  /** kind=other 일 때 옮길 카드 */
  pick?: CardRef & { s: number };
  /** 같은 멤버 상위 3장 (참고) */
  top: (CardRef & { s: number })[];
  /** 같은 멤버·같은 세트의 빈 칸 */
  empties: CardRef[];
};

export const CLEAR_GAP = 0.03;
export const SAME_MIN = 0.7;

let cache: Promise<Map<number, CardRef>> | null = null;

export function loadCardRefs() {
  cache ??= (async () => {
    const supabase = createClient();
    const [{ data: e }, { data: c }] = await Promise.all([
      supabase.from("photocard_embeddings").select("card_id, vec"),
      supabase.from("photocard_catalog").select("id, album, member, label, image_path"),
    ]);
    const vecs = new Map((e ?? []).map((x) => [x.card_id as number, x.vec as string]));
    return new Map(
      (c ?? []).map((x) => [
        x.id as number,
        {
          id: x.id as number,
          album: x.album as string,
          member: x.member as string,
          label: x.label as string,
          hasImage: !!x.image_path,
          vec: x.image_path ? vecs.get(x.id as number) : undefined,
          name: `${x.album} · ${pokedexMemberName(x.member as string)} · ${x.label}`,
        },
      ]),
    );
  })();
  return cache;
}

export function judge(v: Float32Array, cardId: number, refs: Map<number, CardRef>): Judgement {
  const chosen = refs.get(cardId);
  const same = [...refs.values()].filter((r) => r.vec && (!chosen || r.member === chosen.member));
  const ranked = same.map((r) => ({ ...r, s: similarity(v, r.vec!) })).sort((a, b) => b.s - a.s);
  const [first, second] = ranked;
  const gap = first && second ? first.s - second.s : first ? 1 : 0;
  const ownIndex = ranked.findIndex((r) => r.id === cardId);
  const own = ownIndex >= 0 ? { rank: ownIndex + 1, s: ranked[ownIndex].s } : null;
  const empties = chosen ? [...refs.values()].filter((r) => !r.hasImage && r.id !== cardId && r.member === chosen.member && r.album === chosen.album) : [];
  const base = { own, top: ranked.slice(0, 3), empties };
  if (first && gap >= CLEAR_GAP && first.s >= SAME_MIN) {
    if (first.id === cardId) return { ...base, kind: "same" };
    return { ...base, kind: "other", pick: first };
  }
  return { ...base, kind: "unclear" };
}
