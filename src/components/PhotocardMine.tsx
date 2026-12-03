"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cancelProof } from "@/app/[locale]/photocards/actions";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { formatFullDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { useViewer } from "@/lib/viewer";
import type { CatalogCard, CollectionEntry } from "@/types";
import ProofForm from "./ProofForm";

/**
 * 포카 상세에서 사람마다 다른 부분(내 인증 상태·인증 폼). 카드 정보 자체는 미리 만들어 둔 페이지(ISR)이고
 * 이 부분만 브라우저에서 불러옴 → 방문할 때마다 서버가 다시 그리지 않아 Vercel CPU 를 줄임 (2026-12-03)
 */
export default function PhotocardMine({ card }: { card: CatalogCard }) {
  const { m } = useI18n();
  const viewer = useViewer();
  // undefined: 확인 중, null: 인증 기록 없음
  const [entry, setEntry] = useState<CollectionEntry | null | undefined>(undefined);
  const [proofUrl, setProofUrl] = useState<string | undefined>();

  const load = useCallback(async () => {
    if (!viewer) return;
    const supabase = createClient();
    const { data } = await supabase.from("photocard_collections").select("*").eq("user_id", viewer.id).eq("card_id", card.id).maybeSingle();
    const mine = (data as CollectionEntry | null) ?? null;
    let url: string | undefined;
    if (mine?.status === "pending" && mine.photo_path) {
      const signed = await supabase.storage.from(PROOF_BUCKET).createSignedUrl(mine.photo_path, 600);
      url = signed.data?.signedUrl;
    }
    setProofUrl(url);
    setEntry(mine);
  }, [viewer, card.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const loginHref = `/login?next=/photocards/${card.id}`;
  const ready = viewer === null || (viewer && entry !== undefined);

  return (
    <>
      {ready && !card.image_path && entry?.status !== "approved" && (
        <div className="mt-4 border border-lilac-500 bg-lilac-50 px-4 py-3 text-sm">
          <p className="font-bold text-lilac-700">{m.pokedex.nobodyTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">{m.pokedex.nobodyDesc}</p>
        </div>
      )}

      <div className="card mt-5 p-5">
        {viewer === undefined || (viewer && entry === undefined) ? (
          <div aria-hidden className="h-16" />
        ) : !viewer ? (
          <p className="text-sm">
            <Link href={loginHref} className="font-semibold text-lilac-700 underline">
              {m.pokedex.login}
            </Link>
            {m.pokedex.loginToSubmit}
          </p>
        ) : viewer.bannedUntil && entry?.status !== "approved" ? (
          <p className="border border-blush-400 bg-blush-100 px-4 py-3 text-sm">
            {new Date(viewer.bannedUntil).getFullYear() >= 2999 ? m.board.banForever : fmt(m.board.banUntil, { date: formatFullDateTime(viewer.bannedUntil) })}
            {viewer.banReason && <span className="mt-1 block text-xs text-ink-soft">{fmt(m.board.banReason, { r: viewer.banReason })}</span>}
          </p>
        ) : entry?.status === "approved" ? (
          <div>
            <p className="text-lg font-extrabold text-lilac-700">{m.pokedex.collected}</p>
            <p className="mt-1 text-xs text-ink-soft">{entry.reviewed_at && fmt(m.pokedex.reviewedAt, { date: formatFullDateTime(entry.reviewed_at) })}</p>
          </div>
        ) : entry?.status === "pending" ? (
          <div className="space-y-3">
            <p className="font-bold text-sky-700">{m.pokedex.reviewing}</p>
            {proofUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- 비공개 인증 사진(임시 주소)
              <img src={proofUrl} alt={m.pokedex.myProofAlt} className="max-h-56 border border-lilac-200" />
            )}
            <form
              action={async (formData) => {
                await cancelProof(formData);
                await load();
              }}
            >
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="cardId" value={card.id} />
              <button type="submit" className="text-xs text-ink-soft underline hover:text-ink">
                {m.pokedex.cancelProof}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            {entry?.status === "rejected" && (
              <p className="border border-blush-400 bg-blush-100 px-3 py-2 text-sm">
                {fmt(m.pokedex.rejected, { reason: entry.reject_reason ?? m.pokedex.rejectedDefault })}
              </p>
            )}
            <p className="text-sm font-semibold">{m.pokedex.haveIt}</p>
            <ProofForm userId={viewer.id} card={card} previous={entry ? { id: entry.id, photo_path: entry.photo_path } : undefined} onDone={load} />
            <p className="text-xs text-ink-soft">{m.pokedex.privacyNote}</p>
          </div>
        )}
      </div>
    </>
  );
}
