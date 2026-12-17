"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATALOG_FOLDER, LONG_CACHE, shrinkImage, storagePath } from "@/lib/image";
import { catalogImageUrl } from "@/lib/storage-url";
import { createClient } from "@/lib/supabase/client";
import { CATALOG_BUCKET } from "@/lib/supabase/env";
import { buttonClass } from "./ui";
import { fileStore } from "@/lib/files";

/**
 * 관리자: 예전에 올린 도감 사진("cards/" 폴더, 캐시 1시간·최대 1000px)을
 * 작게(최대 700px) 다시 저장하고 1년 캐시로 새 경로에 올린 뒤 카드 경로를 바꿉니다.
 * 제공자 기록은 그대로 둡니다. 중간에 멈춰도 다시 누르면 남은 사진부터 이어서 합니다.
 * (관리자 화면 전용이라 한국어만)
 */
export default function CatalogOptimizeButton({ remaining }: { remaining: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null);

  async function run() {
    if (pending) return;
    if (!confirm(`예전 도감 사진 ${remaining}장을 작게 다시 저장할까요? 끝날 때까지 이 화면을 닫지 마세요.`)) return;
    setPending(true);
    const supabase = createClient();
    const { data: cards } = await supabase
      .from("photocard_catalog")
      .select("id, image_path")
      .not("image_path", "is", null)
      .not("image_path", "like", `${CATALOG_FOLDER}/%`);
    const list = (cards ?? []) as { id: number; image_path: string }[];
    let done = 0;
    let failed = 0;
    setProgress({ done, total: list.length, failed });

    for (const card of list) {
      try {
        const res = await fetch(catalogImageUrl(card.image_path), { cache: "no-store" });
        if (!res.ok) throw new Error("download");
        const blob = await res.blob();
        const original = new File([blob], "card.jpg", { type: blob.type || "image/jpeg" });
        const image = await shrinkImage(original, 700, 0.82);
        const path = storagePath(CATALOG_FOLDER, image);
        const { error } = await fileStore(supabase, CATALOG_BUCKET)
          .upload(path, image, { contentType: image.type, cacheControl: LONG_CACHE });
        if (error) throw error;
        // 다른 사람이 그사이 사진을 바꿨으면 덮어쓰지 않도록 기존 경로가 같을 때만 바꿈
        const { data: updated, error: updateError } = await supabase
          .from("photocard_catalog")
          .update({ image_path: path })
          .eq("id", card.id)
          .eq("image_path", card.image_path)
          .select("id");
        if (updateError || !updated?.length) {
          await fileStore(supabase, CATALOG_BUCKET).remove([path]);
          throw updateError ?? new Error("changed");
        }
        await fileStore(supabase, CATALOG_BUCKET).remove([card.image_path]);
      } catch {
        failed++;
      }
      done++;
      setProgress({ done, total: list.length, failed });
    }
    setPending(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button type="button" onClick={run} disabled={pending || remaining === 0} className={buttonClass}>
        {pending ? "최적화 중…" : "예전 도감 사진 최적화"}
      </button>
      <span className="text-ink-soft">
        {progress
          ? `${progress.done} / ${progress.total}장 완료${progress.failed ? ` (실패 ${progress.failed}장, 다시 누르면 재시도)` : ""}`
          : remaining === 0
            ? "모두 최적화됐어요."
            : `남은 사진 ${remaining}장`}
      </span>
    </div>
  );
}
