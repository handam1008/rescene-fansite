"use client";

import { useEffect, useState } from "react";
import { moveProof } from "@/app/[locale]/admin/actions";
import { judgeProof, loadCardRefs, type CardRef, type Judgement } from "@/lib/proof-ai";

/*
 * 운영자 인증 확인 도우미: 회원 인증 사진을 같은 멤버의 도감 사진 전부와 '같은 인쇄물인지' 대조 (lib/proof-ai, lib/card-verify).
 * 같으면 확인, 다른 카드와 같으면 옮기기, 아무것도 안 맞으면 같은 세트의 빈 칸을 후보로. 운영자 브라우저에서, 비용 없음
 */
let queue: Promise<unknown> = Promise.resolve();

/** 같은 사진이 없을 때만: 운영자가 눌러야 인증 사진을 Gemini 에 보내 어떤 카드인지 물어봄 (/api/admin/identify) */
function AskGemini({ proofId, refs }: { proofId: number; refs: Map<number, CardRef> | null }) {
  const [state, setState] = useState<"idle" | "asking" | "error">("idle");
  const [a, setA] = useState<{ match_id: number | null; guess: string; confidence: string } | null>(null);
  async function ask() {
    setState("asking");
    try {
      const res = await fetch("/api/admin/identify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proofId }) });
      if (!res.ok) throw new Error();
      setA(await res.json());
      setState("idle");
    } catch {
      setState("error");
    }
  }
  if (a) {
    const card = a.match_id ? refs?.get(a.match_id) : undefined;
    const conf = a.confidence === "high" ? "확신 높음" : a.confidence === "medium" ? "보통" : "낮음";
    return (
      <div className="space-y-1 border-t border-lilac-200 pt-1.5">
        <p>🔮 Gemini 추정 ({conf}, 틀릴 수 있어요): {a.guess}</p>
        {card && (
          <ul>
            <MoveButton proofId={proofId} card={card} />
          </ul>
        )}
      </div>
    );
  }
  return (
    <button type="button" onClick={ask} disabled={state === "asking"} className="border border-lilac-300 bg-surface px-2 py-0.5 font-semibold hover:bg-lilac-50">
      {state === "asking" ? "🔮 Gemini에게 묻는 중…" : state === "error" ? "🔮 다시 물어보기 (실패)" : "🔮 Gemini에게 어떤 카드인지 물어보기"}
    </button>
  );
}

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
  const [refMap, setRefMap] = useState<Map<number, CardRef> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    // 한 장씩 차례로 (여러 장을 동시에 돌리면 브라우저가 버벅임)
    queue = queue.then(async () => {
      try {
        const refs = await loadCardRefs();
        if (alive) setRefMap(refs);
        const r = await judgeProof(photoUrl, cardId, refs);
        if (alive) setJ(r);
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
  if (failed) return box("info", "🤖 사진 대조를 하지 못했어요");
  if (!j) return box("info", "🤖 도감 사진과 대조 중… (처음엔 도구를 받느라 조금 걸려요)");

  if (j.kind === "same" && j.pick)
    return box("ok", <p>🤖 같은 카드 확인: 도감 사진과 같은 인쇄물이에요 (일치 {j.pick.n}점 · 다른 카드 최고 {j.second}점)</p>);

  if (j.kind === "other" && j.pick)
    return box(
      "warn",
      <>
        <p>
          🤖 다른 카드예요: 아래 카드와 같은 인쇄물이에요 (일치 {j.pick.n}점 · 고른 카드 {j.own ?? "사진 없음"}{j.own !== null ? "점" : ""})
        </p>
        <ul>
          <MoveButton proofId={proofId} card={j.pick} />
        </ul>
      </>,
    );

  return box(
    j.own !== null ? "warn" : "info",
    <>
      <p>
        🤖{" "}
        {j.own !== null
          ? `고른 카드의 도감 사진과 다른 사진이에요 (일치 ${j.own}점). 같은 멤버 도감 사진 중에도 같은 게 없어요 (최고 ${j.second}점).`
          : `고른 카드는 도감 사진이 없는 빈 칸이라 대조할 수 없어요. 같은 멤버 도감 사진 중에 같은 것도 없어요 (최고 ${j.second}점).`}
      </p>
      {j.empties.length > 0 ? (
        <>
          <p className="font-semibold">아직 사진이 없는 같은 세트 카드 중 하나일 수 있어요:</p>
          <ul className="space-y-1">
            {j.empties.map((c) => (
              <MoveButton key={c.id} proofId={proofId} card={c} />
            ))}
          </ul>
        </>
      ) : (
        j.own !== null && <p>도감에 없는 카드일 수 있어요. 버전을 확인해 주세요.</p>
      )}
      <AskGemini proofId={proofId} refs={refMap} />
    </>,
  );
}
