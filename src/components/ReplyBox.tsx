"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { CommentForm } from "./BoardForms";

/** 댓글·답글 아래 "답글" 버튼: 누르면 답글 쓰는 칸이 열림 (로그인한 회원만 보임). 답글에 답할 때는 replyTo 에 그 답글 id */
export default function ReplyBox({ postId, parentId, replyTo, name }: { postId: number; parentId: number; replyTo?: number; name: string }) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-xs font-semibold text-lilac-700 hover:underline">
        {open ? m.board.replyCancel : `↳ ${m.board.reply}`}
      </button>
      {open && (
        <div className="mt-2">
          <CommentForm postId={postId} parentId={parentId} replyTo={replyTo} placeholder={fmt(m.board.replyPlaceholder, { name })} onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
