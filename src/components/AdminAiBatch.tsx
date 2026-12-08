"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { aiResolveProof } from "@/app/[locale]/admin/actions";
import { pokedexMemberName } from "@/data/members";
import { embedImage, similarity } from "@/lib/card-embed";
import { createClient } from "@/lib/supabase/client";

/*
 * 인증 대기 AI 일괄 처리 (운영자 요청 2026-12-08). 운영자 브라우저의 AI(DINOv2)가 판단:
 * 1) 이미 도감 사진이 있는 카드: 그 사진과 같은 카드(1등이고 2등보다 확실히 앞섬) → 승인
 * 2) 다른 카드와 확실히 같음 → 그 카드로 옮기고 승인 (빈 카드면 도감 이미지로 채워짐)
 * 3) 고른 카드와 다르고 도감에 맞는 카드도 없음 → 새 카드가 필요 → 제보 목록으로 (이름만 정해 승인)
 * 빈 카드 인증처럼 AI 가 확인할 수 없는 건 건드리지 않고 남김
 */
export type BatchProof = { id: number; cardId: number; photoUrl: string; share: boolean; cardHasImage: boolean };

const CLEAR_GAP = 0.03;
// 고른 카드 사진과 이 정도도 안 닮았으면 "다른 카드"로 봄 (DINOv2 시험: 같은 카드 0.77~0.84, 다른 유닛 카드끼리 0.50)
const SAME_MIN = 0.7;

export default function AdminAiBatch({ proofs }: { proofs: BatchProof[] }) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  async function run() {
    if (running) return;
    setRunning(true);
    setLog([]);
    const add = (s: string) => setLog((l) => [...l, s]);
    try {
      const supabase = createClient();
      const [{ data: e }, { data: c }] = await Promise.all([
        supabase.from("photocard_embeddings").select("card_id, vec"),
        supabase.from("photocard_catalog").select("id, album, member, label"),
      ]);
      const names = new Map((c ?? []).map((x) => [x.id as number, `${x.album} · ${pokedexMemberName(x.member as string)} · ${x.label}`]));
      const refs = e ?? [];
      for (const p of proofs) {
        const name = names.get(p.cardId) ?? `#${p.cardId}`;
        try {
          const v = await embedImage(p.photoUrl);
          const ranked = refs.map((r) => ({ id: r.card_id as number, s: similarity(v, r.vec as string) })).sort((a, b) => b.s - a.s);
          const [first, second] = ranked;
          const gap = first && second ? first.s - second.s : 0;
          const own = ranked.find((r) => r.id === p.cardId);

          if (!p.cardHasImage || !own) {
            if (first && first.id !== p.cardId && gap >= CLEAR_GAP && first.s >= SAME_MIN) {
              const r = await aiResolveProof(p.id, "move", first.id);
              add(r === "moved" ? `↪️ ${name} → ${names.get(first.id)} 로 옮기고 승인` : `⚠️ ${name}: 옮기지 못함 (${r === "dup" ? "그 회원이 이미 인증한 카드" : "오류"}) · 직접 확인`);
            } else {
              add(`⏸️ ${name}: 도감 사진이 없는 빈 카드라 AI가 확인할 수 없어요 · 직접 확인`);
            }
            continue;
          }
          if (first.id === p.cardId && gap >= CLEAR_GAP) {
            await aiResolveProof(p.id, "approve");
            add(`✅ ${name}: 같은 카드 → 승인`);
          } else if (first.id !== p.cardId && gap >= CLEAR_GAP && first.s >= SAME_MIN) {
            const r = await aiResolveProof(p.id, "move", first.id);
            add(r === "moved" ? `↪️ ${name} → ${names.get(first.id)} 로 옮기고 승인` : `⚠️ ${name}: 옮기지 못함 (${r === "dup" ? "그 회원이 이미 인증한 카드" : "오류"}) · 직접 확인`);
          } else if (own.s < SAME_MIN && first.s < SAME_MIN) {
            if (!p.share) {
              add(`⏸️ ${name}: 맞는 카드가 없어 보이지만 공개 동의를 안 해서 제보로 못 옮겨요 · 직접 확인`);
            } else {
              const r = await aiResolveProof(p.id, "suggest");
              add(r === "suggested" ? `🆕 ${name}: 도감에 맞는 카드가 없어 제보 목록으로 옮김 (이름만 정해 승인)` : `⚠️ ${name}: 제보로 옮기지 못함 · 직접 확인`);
            }
          } else {
            add(`⏸️ ${name}: 판단이 애매해요 (1등 ${names.get(first.id)} ${Math.round(first.s * 100)}점) · 직접 확인`);
          }
        } catch {
          add(`⚠️ ${name}: AI 검사 실패 · 직접 확인`);
        }
      }
    } finally {
      setRunning(false);
      router.refresh();
    }
  }

  if (!proofs.length) return null;
  return (
    <div className="mb-3 space-y-2 border border-lilac-300 bg-lilac-50 p-3 text-sm dark:bg-transparent">
      <button type="button" onClick={run} disabled={running} className="border border-lilac-500 bg-lilac-500 px-3 py-2 font-semibold text-white disabled:opacity-60">
        {running ? `🤖 처리 중… (${log.length}/${proofs.length})` : `🤖 AI로 한 번에 처리 (${proofs.length}건)`}
      </button>
      <p className="text-xs text-ink-soft">같은 카드면 승인, 다른 카드면 맞는 카드로 옮겨 승인, 도감에 없는 카드면 제보 목록으로 보내요. 애매한 건 그대로 남겨요.</p>
      {log.length > 0 && (
        <ul className="space-y-0.5 text-xs">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
