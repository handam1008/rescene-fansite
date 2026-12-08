/*
 * 운영자 인증 확인용 판단 (AdminProofCheck·AdminAiBatch 공용).
 * 2026-12-08 운영자 제보로 두 번 고침:
 *  - lip bomb 원이 카드에 다른 멤버 카드를 추천 → 멤버는 회원이 고른 멤버로 고정
 *  - Glow Up 단체 사진을 PULSE 카드와 "확실히 같다"고 함 → AI 특징값(분위기 비교) 대신 같은 인쇄물 대조(lib/card-verify)로 판정
 * 같은 멤버의 도감 사진 전부와 대조해 일치 점 수가 MATCH_MIN 이상이고 2등보다 MATCH_RATIO 배 이상일 때만 "같은 카드".
 * 아무것도 안 맞으면 같은 멤버·같은 세트의 빈 칸(도감 사진 없음)을 후보로 보여줌
 */
import { pokedexMemberName } from "@/data/members";
import { features, matchCount, MATCH_MIN, MATCH_RATIO } from "@/lib/card-verify";
import { catalogImageUrl } from "@/lib/storage-url";
import { createClient } from "@/lib/supabase/client";

export type CardRef = { id: number; album: string; member: string; label: string; imageUrl: string | null; name: string };
export type Scored = CardRef & { n: number };
export type Judgement = {
  kind: "same" | "other" | "none";
  /** 회원이 고른 카드와의 일치 점 수 (도감 사진이 없으면 null) */
  own: number | null;
  /** 같은 카드로 판정된 카드 (same 이면 고른 카드, other 면 옮길 카드) */
  pick?: Scored;
  /** 2등 일치 점 수 (참고) */
  second: number;
  /** 같은 멤버·같은 세트의 빈 칸 */
  empties: CardRef[];
};

let cache: Promise<Map<number, CardRef>> | null = null;

export function loadCardRefs() {
  cache ??= (async () => {
    const { data } = await createClient().from("photocard_catalog").select("id, album, member, label, image_path");
    return new Map(
      (data ?? []).map((x) => [
        x.id as number,
        {
          id: x.id as number,
          album: x.album as string,
          member: x.member as string,
          label: x.label as string,
          imageUrl: x.image_path ? catalogImageUrl(x.image_path as string) : null,
          name: `${x.album} · ${pokedexMemberName(x.member as string)} · ${x.label}`,
        },
      ]),
    );
  })();
  return cache;
}

export async function judgeProof(photoUrl: string, cardId: number, refs: Map<number, CardRef>): Promise<Judgement> {
  const chosen = refs.get(cardId);
  const empties = chosen ? [...refs.values()].filter((r) => !r.imageUrl && r.id !== cardId && r.member === chosen.member && r.album === chosen.album) : [];
  const q = await features(photoUrl);
  if (!q) throw new Error("photo");
  const pool = [...refs.values()].filter((r) => r.imageUrl && (!chosen || r.member === chosen.member));
  const scored: Scored[] = [];
  for (const r of pool) {
    const f = await features(r.imageUrl!);
    scored.push({ ...r, n: f ? await matchCount(q, f) : 0 });
  }
  scored.sort((a, b) => b.n - a.n);
  const [first, second] = scored;
  const secondN = second?.n ?? 0;
  const own = scored.find((r) => r.id === cardId)?.n ?? null;
  const base = { own, second: secondN, empties };
  if (first && first.n >= MATCH_MIN && first.n >= secondN * MATCH_RATIO) {
    return { ...base, kind: first.id === cardId ? "same" : "other", pick: first };
  }
  return { ...base, kind: "none", second: first?.n ?? 0 };
}
