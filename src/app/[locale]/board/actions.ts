"use server";

import { revalidateLocalized } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/[locale]/auth/actions";
import { reportReasons } from "@/data/moderation";
import { getI18n } from "@/i18n/server";
import { POST_IMAGE_BUCKET, POST_VIDEO_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { removeFiles } from "@/lib/files-server";

// 글 작성은 사진 업로드 때문에 브라우저에서 바로 저장합니다 (components/BoardForms.tsx)

export async function deletePost(formData: FormData) {
  const id = Number(formData.get("id"));
  const supabase = await createClient();

  // RLS 덕분에 본인 글만 지워집니다. 지워진 글의 사진 파일도 함께 삭제
  const { data } = await supabase.from("posts").delete().eq("id", id).select("*").maybeSingle();
  const imagePaths: string[] = data?.image_paths ?? [];
  if (data) {
    // 글쓴이 폴더 안의 파일만 지움 (글에 남의 파일 경로를 적어 지우는 것 방지)
    await removeFiles(supabase, POST_IMAGE_BUCKET, imagePaths, data.user_id);
    if (data.video_path) await removeFiles(supabase, POST_VIDEO_BUCKET, [data.video_path], data.user_id);
  }

  revalidateLocalized("/board");
  revalidateLocalized(`/board/${id}`);
  redirect("/board");
}

/** 글 수정 뒤(브라우저에서 바로 저장함) 미리 만들어 둔 글 보기 페이지를 새로 만들게. 내 글일 때만 */
export async function refreshPost(id: number) {
  if (!Number.isInteger(id) || id < 1) return;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const { data } = await supabase.from("posts").select("user_id").eq("id", id).maybeSingle();
  if (data?.user_id !== auth.user.id) return;
  revalidateLocalized(`/board/${id}`);
  revalidateLocalized("/board");
}

export async function addComment(_prev: FormState, formData: FormData): Promise<FormState> {
  const postId = Number(formData.get("postId"));
  const content = String(formData.get("content") ?? "").trim();
  const { m } = await getI18n();
  if (!content || content.length > 1000) return { error: m.board.errComment };

  // 답글이면 원 댓글 id (같은 글의 최상위 댓글인지는 DB 규칙이 확인)
  const parentId = Number(formData.get("parentId")) || null;
  // 답글에 답한 거면 그 답글 id (같은 원 댓글 밑인지는 DB 규칙이 확인)
  const replyTo = parentId ? Number(formData.get("replyTo")) || null : null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .insert(parentId ? { post_id: postId, content, parent_id: parentId, ...(replyTo ? { reply_to: replyTo } : {}) } : { post_id: postId, content });
  if (error) return { error: m.board.errCommentSave };

  revalidateLocalized(`/board/${postId}`);
  return { message: "" };
}

export async function deleteComment(formData: FormData) {
  const id = Number(formData.get("id"));
  const postId = Number(formData.get("postId"));
  const supabase = await createClient();
  await supabase.from("comments").delete().eq("id", id);
  revalidateLocalized(`/board/${postId}`);
}

/** 추천(1)·비추천(-1). 한 사람당 한 번, 누른 뒤에는 바꾸거나 취소할 수 없음. 본인 글·숨긴 글·이용 제한은 DB 규칙이 막음 */
export async function votePost(formData: FormData) {
  const postId = Number(formData.get("postId"));
  const value = Number(formData.get("value")) === -1 ? -1 : 1;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/board/${postId}`);

  // 이미 누른 글이면 DB 의 unique 규칙에 걸려 그냥 무시됨
  await supabase.from("post_votes").insert({ post_id: postId, value });

  revalidateLocalized(`/board/${postId}`);
  revalidateLocalized("/board");
}

export async function reportPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const postId = Number(formData.get("postId"));
  const reason = String(formData.get("reason") ?? "");
  const detail = String(formData.get("detail") ?? "").trim().slice(0, 200);
  const { m } = await getI18n();
  if (!(reason in reportReasons)) return { error: m.board.errReasonPick };

  const supabase = await createClient();
  const { error } = await supabase.from("post_reports").insert({ post_id: postId, reason, detail: detail || null });
  if (error) {
    return { error: error.code === "23505" ? m.board.errAlreadyReported : m.board.errReport };
  }
  revalidateLocalized(`/board/${postId}`);
  revalidateLocalized("/board");
  return { message: m.board.reportedOk };
}
