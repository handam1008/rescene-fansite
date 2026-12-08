"use client";

import { useEffect, useState } from "react";
import { embedImage, similarity } from "@/lib/card-embed";
import { createClient } from "@/lib/supabase/client";

/*
 * 운영자 인증 확인 도우미: 회원 인증 사진을 운영자 브라우저의 AI(CLIP)로 도감 사진들과 비교해 참고 결과를 보여줌.
 * 비용 없음, 사진은 밖으로 안 나감. 판단은 운영자가 (참고용)
 */
type Ref = { id: number; vec: string; name: string };
let refs: Promise<Ref[]> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function loadRefs() {
  refs ??= (async () => {
    const supabase = createClient();
    const [{ data: e }, { data: c }] = await Promise.all([
      supabase.from("photocard_embeddings").select("card_id, vec"),
      supabase.from("photocard_catalog").select("id, album, member, label"),
    ]);
    const names = new Map((c ?? []).map((x) => [x.id as number, `${x.album} · ${x.member} · ${x.label}`]));
    return (e ?? []).map((x) => ({ id: x.card_id as number, vec: x.vec as string, name: names.get(x.card_id as number) ?? `#${x.card_id}` }));
  })();
  return refs;
}

export default function AdminProofCheck({ photoUrl, cardId }: { photoUrl: string; cardId: number }) {
  const [result, setResult] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    // 한 장씩 차례로 (여러 장을 동시에 돌리면 브라우저가 버벅임)
    queue = queue.then(async () => {
      try {
        const [list, v] = await Promise.all([loadRefs(), embedImage(photoUrl)]);
        const ranked = list.map((r) => ({ ...r, s: similarity(v, r.vec) })).sort((a, b) => b.s - a.s);
        const own = ranked.find((r) => r.id === cardId);
        const best = ranked[0];
        const pct = (s: number) => `${Math.round(s * 100)}점`;
        let out: { tone: "ok" | "warn" | "info"; text: string };
        if (own) {
          if (best && best.id !== cardId && best.s >= 0.8 && best.s > own.s + 0.03) {
            out = { tone: "warn", text: `다른 카드와 더 비슷해요: ${best.name} (${pct(best.s)}, 이 카드 ${pct(own.s)})` };
          } else if (own.s >= 0.85) {
            out = { tone: "ok", text: `도감 사진과 같은 카드로 보여요 (${pct(own.s)})` };
          } else if (own.s >= 0.75) {
            out = { tone: "info", text: `비슷하지만 확실하지 않아요 (${pct(own.s)}) · 직접 확인해 주세요` };
          } else {
            out = { tone: "warn", text: `도감 사진과 달라 보여요 (${pct(own.s)})` };
          }
        } else if (best && best.s >= 0.85) {
          out = { tone: "warn", text: `빈 카드 인증인데, 이미 있는 다른 카드와 같아 보여요: ${best.name} (${pct(best.s)})` };
        } else {
          out = { tone: "info", text: "도감에 사진이 없는 카드라 비교할 대상이 없어요 · 직접 확인해 주세요" };
        }
        if (alive) setResult(out);
      } catch {
        if (alive) setResult({ tone: "info", text: "AI 검사를 하지 못했어요" });
      }
    });
    return () => {
      alive = false;
    };
  }, [photoUrl, cardId]);

  const color = !result
    ? "border-lilac-200 bg-lilac-50"
    : result.tone === "ok"
      ? "border-mint-dream-200 bg-mint-dream-100"
      : result.tone === "warn"
        ? "border-blush-400 bg-blush-100"
        : "border-lilac-200 bg-lilac-50";
  return (
    <p className={`border px-2 py-1.5 text-xs dark:bg-transparent ${color}`}>
      🤖 AI 참고: {result ? result.text : "검사 중… (처음엔 모델을 받느라 조금 걸려요)"}
    </p>
  );
}
