"use client";

import { useEffect, useState } from "react";
import { moveProof } from "@/app/[locale]/admin/actions";
import { embedImage } from "@/lib/card-embed";
import { judge, loadCardRefs, type CardRef, type Judgement } from "@/lib/proof-ai";

/*
 * 운영자 인증 확인 도우미: 회원 인증 사진을 운영자 브라우저의 AI(DINOv2)로 같은 멤버의 도감 사진들과 비교 (lib/proof-ai).
 * 확실하면 같은/다른 카드를 알려 주고, 애매하면 같은 세트의 빈 칸을 옮기기 후보로. 비용 없음, 최종 판단은 운영자가
 */
let queue: Promise<unknown> = Promise.resolve();

function MoveButton({ proofId, card, extra }: { proofId: number; card: CardRef; extra?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-2">
      <span>
        {card.name} {extra && <span className="text-ink-soft">({extra})</span>}
      </span>
      <form action={moveProof}>
        <input type="hidden" name="id" value={proofId} />
        <input type="hidden" name="cardId" value={card.id} />
        <button type="submit" className="border border-lilac-300 bg-surface px-2 py-0.5 font-semibold hover:bg-lilac-50">
          이 카드로 옮기기
        </button>
      </form>
    </li>
  );
}

export default function AdminProofCheck({ proofId, photoUrl, cardId }: { proofId: number; photoUrl: string; cardId: number }) {
  const [j, setJ] = useState<Judgement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    // 한 장씩 차례로 (여러 장을 동시에 돌리면 브라우저가 버벅임)
    queue = queue.then(async () => {
      try {
        const [refs, v] = await Promise.all([loadCardRefs(), embedImage(photoUrl)]);
        if (alive) setJ(judge(v, cardId, refs));
      } catch {
        if (alive) setFailed(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [photoUrl, cardId]);

  const box = (tone: "ok" | "warn" | "info", children: React.ReactNode) => (
    <div
      className={`space-y-1.5 border px-2 py-1.5 text-xs dark:bg-transparent ${
        tone === "ok" ? "border-mint-dream-200 bg-mint-dream-100" : tone === "warn" ? "border-blush-400 bg-blush-100" : "border-lilac-200 bg-lilac-50"
      }`}
    >
      {children}
    </div>
  );
  const pct = (s: number) => `${Math.round(s * 100)}점`;

  if (failed) return box("info", "🤖 AI 검사를 하지 못했어요");
  if (!j) return box("info", "🤖 AI 검사 중… (처음엔 모델을 받느라 조금 걸려요)");

  if (j.kind === "same") return box("ok", <p>🤖 AI 참고(정확하지 않음): 도감 사진과 가장 비슷해요 ({pct(j.own!.s)}, 같은 멤버 카드 중 1등) · 꼭 직접 비교해 주세요</p>);

  if (j.kind === "other" && j.pick)
    return box(
      "warn",
      <>
        <p>🤖 AI 참고(정확하지 않음): 고른 카드보다 이 카드와 더 비슷해 보여요{j.own ? ` (고른 카드 ${pct(j.own.s)})` : ""}</p>
        <ul>
          <MoveButton proofId={proofId} card={j.pick} extra={pct(j.pick.s)} />
        </ul>
      </>,
    );

  return box(
    j.own && j.own.rank > 1 ? "warn" : "info",
    <>
      <p>
        🤖 AI:{" "}
        {j.own
          ? j.own.rank === 1
            ? `고른 카드가 1등(${pct(j.own.s)})이지만 다른 카드와 차이가 작아요. 직접 확인해 주세요.`
            : `고른 카드의 도감 사진과는 달라 보여요 (${pct(j.own.s)}). 도감 사진 중엔 확실히 같은 카드가 없어요.`
          : "고른 카드는 도감 사진이 없는 빈 칸이라 직접 비교는 못 해요. 사진 있는 카드 중 확실히 같은 것도 없어요."}
      </p>
      {j.empties.length > 0 && (
        <>
          <p className="font-semibold">아직 사진이 없는 같은 세트 카드 중 하나일 수 있어요:</p>
          <ul className="space-y-1">
            {j.empties.map((c) => (
              <MoveButton key={c.id} proofId={proofId} card={c} />
            ))}
          </ul>
        </>
      )}
    </>,
  );
}
