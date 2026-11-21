"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { flagOf } from "@/lib/countries";
import { createClient } from "@/lib/supabase/client";
import { forgetVideoStats, fetchVideoStats } from "@/lib/video-stats";
import AdminBadge from "./AdminBadge";
import { HeartIcon } from "./Icons";

type Comment = {
  id: number;
  user_id: string;
  content: string;
  created_at: string;
  profiles: { nickname: string; is_admin: boolean; country: string | null } | null;
};

const PAGE = 30;

/**
 * 공식영상 상세: 좋아요 버튼 + 소감 (0061 SQL). 읽기는 누구나, 누르기·쓰기는 로그인 회원만.
 */
export default function VideoReactions({ videoId }: { videoId: string }) {
  const { m } = useI18n();
  const t = m.ov;
  const [likes, setLikes] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const [me, setMe] = useState<{ id: string; admin: boolean } | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [liking, setLiking] = useState(false);
  const [error, setError] = useState<string>();

  const loadComments = useCallback(async () => {
    const { data, count } = await createClient()
      .from("video_comments")
      .select("id, user_id, content, created_at, profiles(nickname, is_admin, country)", { count: "exact" })
      .eq("video_id", videoId)
      .order("created_at", { ascending: false })
      .limit(limit);
    setComments((data ?? []) as unknown as Comment[]);
    setTotal(count ?? 0);
  }, [videoId, limit]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  useEffect(() => {
    const supabase = createClient();
    // 로그인 확인이 끝난 뒤에 좋아요 수를 불러야 "내가 눌렀는지"가 맞게 나옴
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      fetchVideoStats([videoId]).then((s) => {
        setLikes(s[videoId]?.likes ?? 0);
        setLiked(s[videoId]?.liked ?? false);
      });
      if (!user) return setMe(null);
      const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
      setMe({ id: user.id, admin: p?.is_admin === true });
    });
  }, [videoId]);

  async function toggleLike() {
    if (!me || liking) return;
    setLiking(true);
    // 먼저 화면에 반영하고, 서버 결과로 맞춤
    setLiked((v) => !v);
    setLikes((n) => (n ?? 0) + (liked ? -1 : 1));
    const { data, error: err } = await createClient().rpc("toggle_video_like", { p_video: videoId });
    setLiking(false);
    forgetVideoStats();
    if (err || !data) {
      setLiked(liked);
      setLikes((n) => (n ?? 0) + (liked ? 1 : -1));
      return;
    }
    const r = data as { liked: boolean; likes: number };
    setLiked(r.liked);
    setLikes(r.likes);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || pending) return;
    setPending(true);
    setError(undefined);
    const { error: err } = await createClient().rpc("add_video_comment", { p_video: videoId, p_content: body });
    setPending(false);
    if (err) {
      const msg = err.message ?? "";
      setError(msg.includes("too fast") ? t.tooFast : msg.includes("too many") ? t.tooMany : msg.includes("banned") ? t.banned : t.postError);
      return;
    }
    setText("");
    forgetVideoStats();
    loadComments();
  }

  async function remove(id: number) {
    if (!window.confirm(t.removeConfirm)) return;
    await createClient().from("video_comments").delete().eq("id", id);
    forgetVideoStats();
    loadComments();
  }

  const loginHref = `/login?next=/videos/${videoId}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {me ? (
          <button
            type="button"
            onClick={toggleLike}
            disabled={liking}
            aria-pressed={liked}
            aria-label={liked ? t.unlikeAria : t.likeAria}
            className={`inline-flex items-center gap-1.5 border px-4 py-2 text-sm font-bold transition ${
              liked ? "border-[#d9467f] bg-blush-100 text-[#d9467f]" : "border-lilac-300 bg-surface text-ink hover:border-[#d9467f] hover:text-[#d9467f]"
            }`}
          >
            <HeartIcon className="h-5 w-5" filled={liked} />
            {likes ?? "…"}
          </button>
        ) : (
          <Link
            href={loginHref}
            title={t.loginToLike}
            className="inline-flex items-center gap-1.5 border border-lilac-300 bg-surface px-4 py-2 text-sm font-bold text-ink hover:border-[#d9467f] hover:text-[#d9467f]"
          >
            <HeartIcon className="h-5 w-5" />
            {likes ?? "…"}
          </Link>
        )}
        {me === null && <span className="text-xs text-ink-soft">{t.loginToLike}</span>}
      </div>

      <div className="mt-6 border-t border-lilac-100 pt-4">
        <h2 className="font-bold">{fmt(t.commentsTitle, { n: total })}</h2>

        {me ? (
          <form onSubmit={submit} className="mt-3 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              className="min-w-0 flex-1 border border-lilac-200 bg-surface px-3 py-2 text-sm focus:border-lilac-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending || !text.trim()}
              className="shrink-0 border border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {pending ? t.posting : t.post}
            </button>
          </form>
        ) : me === null ? (
          <Link href={loginHref} className="mt-3 inline-block text-sm font-semibold text-lilac-700 hover:underline">
            {t.login}
          </Link>
        ) : null}
        {error && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {error}
          </p>
        )}

        {comments.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft">{t.empty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-lilac-100 text-sm">
            {comments.map((c) => (
              <li key={c.id} className="flex items-start gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1 text-xs text-ink-soft">
                    {c.profiles?.is_admin && <AdminBadge label={m.auth.admin} />}
                    {c.profiles?.country && flagOf(c.profiles.country) && <span>{flagOf(c.profiles.country)}</span>}
                    <span className="font-semibold text-ink">{c.profiles?.nickname ?? m.home.unknownUser}</span>
                  </p>
                  <p className="mt-0.5 break-words whitespace-pre-wrap">{c.content}</p>
                </div>
                {me && (me.id === c.user_id || me.admin) && (
                  <button type="button" onClick={() => remove(c.id)} className="shrink-0 text-xs text-ink-soft hover:text-ink">
                    {t.remove}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {total > comments.length && (
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="mt-2 text-sm font-semibold text-lilac-700 hover:underline">
            {t.more}
          </button>
        )}
      </div>
    </div>
  );
}
