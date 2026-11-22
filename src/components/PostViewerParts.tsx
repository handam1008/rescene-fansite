"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminDeletePost, hidePost } from "@/app/[locale]/admin/actions";
import { deleteComment, deletePost } from "@/app/[locale]/board/actions";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { formatFullDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { useViewer } from "@/lib/viewer";
import { CommentForm } from "./BoardForms";
import PostReactions from "./PostReactions";
import ReplyBox from "./ReplyBox";

/*
 * 갤러리 글 보기에서 사람마다 다른 부분 (글 본문·댓글은 미리 만들어 둔 페이지, 이 부분만 브라우저에서).
 * 페이지를 방문할 때마다 서버가 다시 그리지 않게 해서 Vercel CPU 를 줄임 (2026-11-22)
 */

const smallButton = "btn border border-lilac-200 bg-surface px-3 py-1.5 text-sm hover:bg-lilac-50";

/** 추천·비추천·신고: 내가 누른 것은 브라우저에서 확인 */
export function PostReactionsLive({ postId, ownerId, likes, dislikes }: { postId: number; ownerId: string; likes: number; dislikes: number }) {
  const viewer = useViewer();
  const [mine, setMine] = useState<{ myVote: number; reported: boolean } | null>(null);
  useEffect(() => {
    if (!viewer) return;
    const supabase = createClient();
    Promise.all([
      supabase.from("post_votes").select("value").eq("post_id", postId).eq("user_id", viewer.id).maybeSingle(),
      supabase.from("post_reports").select("id").eq("post_id", postId).eq("user_id", viewer.id).maybeSingle(),
    ]).then(([v, r]) => setMine({ myVote: (v.data?.value as number | undefined) ?? 0, reported: !!r.data }));
  }, [viewer, postId]);

  const isOwner = viewer?.id === ownerId;
  const ready = viewer === null || (viewer && mine);
  return (
    <PostReactions
      // 확인이 끝나면 새로 그려서 내가 누른 상태를 반영
      key={ready ? "ready" : "loading"}
      postId={postId}
      likes={likes}
      dislikes={dislikes}
      myVote={mine?.myVote ?? 0}
      reported={mine?.reported ?? false}
      loggedIn={!!viewer}
      canReact={!!ready && !isOwner && !viewer?.bannedUntil}
      isOwner={isOwner}
    />
  );
}

/** 글 아래 오른쪽 버튼: 운영자 숨기기·삭제, 내 글 수정·삭제, 글쓰기 */
export function PostActionBar({ postId, ownerId, boardPath, newPath }: { postId: number; ownerId: string; boardPath: string; newPath: string }) {
  const { m } = useI18n();
  const viewer = useViewer();
  const isOwner = !!viewer && viewer.id === ownerId;
  const writeHref = viewer === null ? `/login?next=${encodeURIComponent(newPath)}` : newPath;
  return (
    <div className="flex gap-2">
      {viewer?.isAdmin && !isOwner && (
        <>
          <form action={hidePost}>
            <input type="hidden" name="id" value={postId} />
            <button type="submit" className={smallButton}>
              {m.board.hide}
            </button>
          </form>
          <form action={adminDeletePost}>
            <input type="hidden" name="id" value={postId} />
            <input type="hidden" name="back" value={boardPath} />
            <button type="submit" className={smallButton}>
              {m.board.adminDelete}
            </button>
          </form>
        </>
      )}
      {isOwner && (
        <>
          <Link href={`/board/${postId}/edit`} className={smallButton}>
            {m.board.edit}
          </Link>
          <form action={deletePost}>
            <input type="hidden" name="id" value={postId} />
            <button type="submit" className={smallButton}>
              {m.board.delete}
            </button>
          </form>
        </>
      )}
      <Link href={writeHref} className={smallButton}>
        {m.board.write}
      </Link>
    </div>
  );
}

/** 댓글 아래 "답글" (로그인했고 이용 제한이 없을 때) */
export function CommentReply(props: { postId: number; parentId: number; replyTo?: number; name: string }) {
  const viewer = useViewer();
  if (!viewer || viewer.bannedUntil) return null;
  return <ReplyBox {...props} />;
}

/** 댓글 지우기 ✕ (내 댓글이거나 운영자) */
export function CommentDelete({ postId, commentId, authorId }: { postId: number; commentId: number; authorId: string }) {
  const { m } = useI18n();
  const viewer = useViewer();
  if (!viewer || (viewer.id !== authorId && !viewer.isAdmin)) return null;
  return (
    <form action={deleteComment}>
      <input type="hidden" name="id" value={commentId} />
      <input type="hidden" name="postId" value={postId} />
      <button type="submit" aria-label={m.board.deleteComment} className="hover:text-ink">
        ✕
      </button>
    </form>
  );
}

/** 댓글 쓰는 칸: 로그인 안 했으면 안내, 이용 제한 중이면 제한 안내 */
export function CommentComposer({ postId }: { postId: number }) {
  const { m } = useI18n();
  const viewer = useViewer();
  if (viewer === undefined) return <div aria-hidden className="h-10" />;
  if (viewer === null) {
    return (
      <p className="text-sm text-ink-soft">
        <Link href={`/login?next=/board/${postId}`} className="font-semibold text-lilac-700 underline">
          {m.board.login}
        </Link>
        {m.board.loginToComment}
      </p>
    );
  }
  if (viewer.bannedUntil) {
    const forever = new Date(viewer.bannedUntil).getFullYear() >= 2999;
    return (
      <p className="border border-blush-400 bg-blush-100 px-4 py-3 text-sm">
        {forever ? m.board.banForever : fmt(m.board.banUntil, { date: formatFullDateTime(viewer.bannedUntil) })}
        {viewer.banReason && <span className="mt-1 block text-xs text-ink-soft">{fmt(m.board.banReason, { r: viewer.banReason })}</span>}
      </p>
    );
  }
  return <CommentForm postId={postId} />;
}
