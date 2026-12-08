"use client";

import { useEffect, useState } from "react";
import { moveProof } from "@/app/[locale]/admin/actions";
import { pokedexMemberName } from "@/data/members";
import { embedImage, similarity } from "@/lib/card-embed";
import { createClient } from "@/lib/supabase/client";

/*
 * 운영자 인증 확인 도우미: 회원 인증 사진을 운영자 브라우저의 AI(DINOv2)로 도감 사진 전체와 비교.
 * 회원이 고른 카드가 1등이 아니면 AI 추천 카드로 바로 옮기는 버튼(moveProof)을 보여줌.
 * 비용 없음, 사진은 밖으로 안 나감. 최종 판단은 운영자가
 */
type Ref = { id: number; vec: string; name: string };
type Ranked = Ref & { s: number };
let refs: Promise<Ref[]> | null = null;
let queue: Promise<unknown> = Promise.resolve();

// 1등과 2등의 점수 차 기준 (DINOv2 시험 사진: 맞는 카드가 0.03~0.16 앞섬)
const CLEAR_GAP = 0.03;

function loadRefs() {
  refs ??= (async () => {
    const supabase = createClient();
    const [{ data: e }, { data: c }] = await Promise.all([
      supabase.from("photocard_embeddings").select("card_id, vec"),
      supabase.from("photocard_catalog").select("id, album, member, label"),
    ]);
    const names = new Map((c ?? []).map((x) => [x.id as number, `${x.album} · ${pokedexMemberName(x.member as string)} · ${x.label}`]));
    return (e ?? []).map((x) => ({ id: x.card_id as number, vec: x.vec as string, name: names.get(x.card_id as number) ?? `#${x.card_id}` }));
  })();
  return refs;
}

export default function AdminProofCheck({ proofId, photoUrl, cardId }: { proofId: number; photoUrl: string; cardId: number }) {
  const [ranked, setRanked] = useState<Ranked[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    // 한 장씩 차례로 (여러 장을 동시에 돌리면 브라우저가 버벅임)
    queue = queue.then(async () => {
      try {
        const [list, v] = await Promise.all([loadRefs(), embedImage(photoUrl)]);
        const r = list.map((x) => ({ ...x, s: similarity(v, x.vec) })).sort((a, b) => b.s - a.s);
        if (alive) setRanked(r);
      } catch {
        if (alive) setFailed(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [photoUrl]);

  const box = (tone: "ok" | "warn" | "info", children: React.ReactNode) => (
    <div
      className={`space-y-1.5 border px-2 py-1.5 text-xs dark:bg-transparent ${
        tone === "ok" ? "border-mint-dream-200 bg-mint-dream-100" : tone === "warn" ? "border-blush-400 bg-blush-100" : "border-lilac-200 bg-lilac-50"
      }`}
    >
      {children}
    </div>
  );

  if (failed) return box("info", "🤖 AI 검사를 하지 못했어요");
  if (!ranked) return box("info", "🤖 AI 검사 중… (처음엔 모델을 받느라 조금 걸려요)");
  if (!ranked.length) return box("info", "🤖 비교할 도감 사진이 아직 없어요");

  const [first, second] = ranked;
  const gap = second ? first.s - second.s : 1;
  const ownIndex = ranked.findIndex((r) => r.id === cardId);
  const hasOwn = ownIndex >= 0;
  const pct = (s: number) => `${Math.round(s * 100)}점`;

  if (hasOwn && ownIndex === 0) {
    return box(
      gap >= CLEAR_GAP ? "ok" : "info",
      <p>
        🤖 AI: 고른 카드가 1등이에요 ({pct(first.s)}){gap >= CLEAR_GAP ? " · 같은 카드로 보여요" : ` · 2등 ${second.name}(${pct(second.s)})과 차이가 작아요, 직접 확인`}
      </p>,
    );
  }

  // 고른 카드가 1등이 아님(또는 사진 없는 빈 카드): 추천 3장 + 옮기기
  const picks = ranked.filter((r) => r.id !== cardId).slice(0, 3);
  return box(
    hasOwn ? "warn" : "info",
    <>
      <p>
        🤖 AI:{" "}
        {hasOwn
          ? `고른 카드는 ${ownIndex + 1}등(${pct(ranked[ownIndex].s)})이에요. 아래 카드일 수 있어요.`
          : "도감 사진이 없는 빈 카드라 직접 비교는 못 해요. 이미 있는 카드 중 비슷한 것:"}
      </p>
      <ul className="space-y-1">
        {picks.map((r, i) => (
          <li key={r.id} className="flex flex-wrap items-center gap-2">
            <span>
              {i + 1}. {r.name} <span className="text-ink-soft">({pct(r.s)})</span>
            </span>
            <form action={moveProof}>
              <input type="hidden" name="id" value={proofId} />
              <input type="hidden" name="cardId" value={r.id} />
              <button type="submit" className="border border-lilac-300 bg-surface px-2 py-0.5 font-semibold hover:bg-lilac-50">
                이 카드로 옮기기
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>,
  );
}
