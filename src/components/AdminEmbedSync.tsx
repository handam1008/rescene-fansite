"use client";

import { useEffect, useState } from "react";
import { embedImage, toInt8Base64 } from "@/lib/card-embed";
import { catalogImageUrl } from "@/lib/storage-url";
import { createClient } from "@/lib/supabase/client";

/**
 * 운영자 화면을 열면 AI 포카 찾기용 특징값이 없거나 옛 사진 기준인 도감 카드를 찾아
 * 이 브라우저에서 계산해 저장 (save_card_embedding, 0071). 인증 승인 뒤 화면이 새로 그려질 때마다 다시 확인.
 * 서버(Vercel)에서는 계산하지 않음 → CPU 부담 없음
 */
export default function AdminEmbedSync() {
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    (async () => {
      const supabase = createClient();
      const [{ data: cards }, { data: embs }] = await Promise.all([
        supabase.from("photocard_catalog").select("id, image_path").not("image_path", "is", null),
        supabase.from("photocard_embeddings").select("card_id, image_path"),
      ]);
      const done = new Map((embs ?? []).map((e) => [e.card_id as number, e.image_path as string]));
      const todo = (cards ?? []).filter((c) => done.get(c.id as number) !== c.image_path);
      if (!todo.length) return;
      let n = 0;
      for (const c of todo) {
        if (stop) return;
        setStatus(`AI 찾기용 특징값 계산 중… ${n}/${todo.length}`);
        try {
          const v = await embedImage(catalogImageUrl(c.image_path as string));
          await supabase.rpc("save_card_embedding", { p_card: c.id, p_path: c.image_path, p_vec: toInt8Base64(v) });
        } catch {
          // 사진을 못 받으면 다음에 다시
        }
        n++;
      }
      setStatus(`AI 찾기용 특징값 ${n}장 갱신 완료`);
    })();
    return () => {
      stop = true;
    };
  }, []);

  if (!status) return null;
  return <p className="mb-3 border border-lilac-200 bg-lilac-50 px-3 py-2 text-xs dark:bg-transparent">🤖 {status}</p>;
}
