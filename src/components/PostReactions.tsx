"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { reportPost, votePost } from "@/app/[locale]/board/actions";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { REFERRAL_END, type ReferralStatus } from "@/lib/referral";
import { createClient } from "@/lib/supabase/client";
import { FormMessage, inputClass } from "./ui";

/**
 * 글 아래 추천·비추천 버튼과 신고.
 * 본인 글이거나 숨겨진 글이면 숫자만 보여주고 누를 수 없음 (DB 규칙도 같은 걸 막음)
 * 추천·비추천은 한 번 누르면 바꾸거나 취소할 수 없음 (0010).
 * 누르면 서버 응답을 기다리지 않고 숫자를 바로 바꿔 보여줌 (응답이 오면 실제 값으로 맞춰짐)
 */
export default function PostReactions({
  postId,
  likes,
  dislikes,
  myVote,
  reported,
  loggedIn,
  canReact,
  isOwner,
}: {
  postId: number;
  likes: number;
  dislikes: number;
  myVote: number;
  reported: boolean;
  loggedIn: boolean;
  canReact: boolean;
  isOwner: boolean;
}) {
  const { m } = useI18n();
  const [showReport, setShowReport] = useState(false);
  // 친구 초대 이벤트 기간: 추천을 누르면 오늘의 추천 퀘스트 진행도를 잠깐 보여줌
  const [toast, setToast] = useState<string | null>(null);
  const showQuestToast = async () => {
    if (Date.now() >= new Date(REFERRAL_END).getTime()) return;
    try {
      const { data } = await createClient().rpc("my_referral_status");
      const n = (data as ReferralStatus | null)?.today_votes ?? 0;
      if (n < 1 || n > 5) return;
      setToast(n === 5 ? m.event.voteToastDone : fmt(m.event.voteToast, { n, r: 5 - n }));
      setTimeout(() => setToast(null), 4500);
    } catch {}
  };
  const [state, action, pending] = useActionState(reportPost, undefined);
  const loginHref = `/login?next=/board/${postId}`;
  // 글 페이지는 미리 만들어 둔 것이라 서버가 다시 내려주는 값이 옛날 값 → 누른 결과를 이 화면에 직접 보관
  // (예전엔 useOptimistic 이라 응답이 오면 눌렀던 색이 원래 값으로 되돌아갔음)
  const [view, setView] = useState({ myVote, likes, dislikes });
  const applyVote = (value: 1 | -1) =>
    setView((cur) =>
      cur.myVote !== 0
        ? cur
        : { myVote: value, likes: cur.likes + (value === 1 ? 1 : 0), dislikes: cur.dislikes + (value === -1 ? 1 : 0) },
    );
  const voted = view.myVote !== 0;

  const voteButton = (value: 1 | -1) => {
    const active = view.myVote === value;
    const label = value === 1 ? m.board.like : m.board.dislikeShort;
    const count = value === 1 ? view.likes : view.dislikes;
    // 누르기 전에는 두 버튼 모양이 같고, 내가 누른 쪽만 색이 채워짐
    const className = `btn flex w-24 flex-col items-center border-2 py-2 font-bold ${
      active
        ? value === 1
          ? "border-lilac-500 bg-lilac-500 text-white"
          : "border-ink-soft bg-ink-soft text-white"
        : `border-lilac-200 bg-surface hover:bg-lilac-50 ${value === 1 ? "text-lilac-700" : "text-ink-soft"}`
    }`;
    const inner = (
      <>
        <span className="text-lg tabular-nums">{count}</span>
        <span className="text-xs">
          {value === 1 ? "👍" : "👎"} {label}
        </span>
      </>
    );
    // 본인 글·숨긴 글이거나 이미 누른 뒤에는 숫자만 (누른 쪽은 색으로 표시)
    if (!canReact || voted) {
      return <div className={`${className} pointer-events-none ${active ? "" : "opacity-60"}`}>{inner}</div>;
    }
    if (!loggedIn) {
      return (
        <Link href={loginHref} className={className}>
          {inner}
        </Link>
      );
    }
    return (
      <form
        action={async (formData) => {
          const before = view;
          applyVote(value);
          try {
            await votePost(formData);
          } catch (e) {
            setView(before);
            throw e;
          }
          if (value === 1) void showQuestToast();
        }}
      >
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="value" value={value} />
        <button type="submit" aria-pressed={active} className={className}>
          {inner}
        </button>
      </form>
    );
  };

  return (
    <div className="border-t border-lilac-100 px-4 py-5 sm:px-5">
      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-sm rounded-xl bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-4 py-3 text-center text-sm font-bold text-white shadow-lg sm:bottom-6"
        >
          {toast}
          <Link href="/event" className="ml-2 underline">
            {m.event.cardMore}
          </Link>
        </div>
      )}
      <div className="flex justify-center gap-3">
        {voteButton(1)}
        {voteButton(-1)}
      </div>
      <p className="mt-2 text-center text-xs text-ink-soft">
        {isOwner
          ? m.board.ownPost
          : voted
            ? view.myVote === 1
              ? m.board.votedLike
              : m.board.votedDislike
            : canReact && loggedIn
              ? m.board.voteOnce
              : null}
      </p>

      {canReact && (
        <div className="mt-3 text-right text-xs">
          {reported || state?.message ? (
            <span className="text-ink-soft">{m.board.reported}</span>
          ) : !loggedIn ? (
            <Link href={loginHref} className="text-ink-soft underline hover:text-ink">
              {m.board.report}
            </Link>
          ) : (
            <button type="button" onClick={() => setShowReport((v) => !v)} className="text-ink-soft underline hover:text-ink">
              {m.board.report}
            </button>
          )}
        </div>
      )}

      {showReport && !reported && !state?.message && (
        <form action={action} className="mt-2 space-y-2 border border-lilac-200 bg-lilac-50 p-3 text-sm">
          <input type="hidden" name="postId" value={postId} />
          <fieldset>
            <legend className="mb-1.5 font-semibold">{m.board.reportReason}</legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {Object.entries(m.board.reasons).map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5">
                  <input type="radio" name="reason" value={key} required />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <input name="detail" maxLength={200} placeholder={m.board.reportDetail} className={inputClass} />
          <FormMessage error={state?.error} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowReport(false)} className="border border-lilac-200 bg-surface px-3 py-1.5">
              {m.board.cancel}
            </button>
            <button type="submit" disabled={pending} className="border border-ink bg-ink px-3 py-1.5 font-bold text-white">
              {pending ? m.board.reporting : m.board.submitReport}
            </button>
          </div>
          <p className="text-[11px] text-ink-soft">
            {m.board.reportNote}
          </p>
        </form>
      )}
      {state?.message && <p className="mt-2 text-right text-xs text-lilac-700">{state.message}</p>}
    </div>
  );
}
