"use server";

import { revalidateLocalized } from "@/lib/revalidate";
import { sharePath } from "@/lib/image";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { removeFiles } from "@/lib/files-server";

// 인증 사진 올리기·신청은 사진 업로드 때문에 브라우저에서 합니다 (components/ProofForm.tsx)

/** 확인 중인 내 인증 취소 (보안 규칙상 본인 것만 지워짐) */
export async function cancelProof(formData: FormData) {
  const id = Number(formData.get("id"));
  const cardId = Number(formData.get("cardId"));
  const supabase = await createClient();
  const { data } = await supabase
    .from("photocard_collections")
    .delete()
    .eq("id", id)
    .eq("status", "pending")
    .select("photo_path, user_id")
    .maybeSingle();
  if (data?.photo_path) await removeFiles(supabase, PROOF_BUCKET, [data.photo_path, sharePath(data.photo_path)], data.user_id);
  revalidateLocalized(`/photocards/${cardId}`);
  revalidateLocalized("/photocards");
}
