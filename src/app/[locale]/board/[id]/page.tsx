import type { Metadata } from "next";
import type { PostComment } from "@/types";
import Link from "next/link";
import { notFound } from "next/navigation";
import BoardList from "@/components/BoardList";
import Nickname from "@/components/Nickname";
import { CommentComposer, CommentDelete, CommentReply, PostActionBar, PostReactionsLive } from "@/components/PostViewerParts";
import PostEmbed from "@/components/PostEmbed";
import ShareButtons from "@/components/ShareButtons";
import TranslateButton from "@/components/TranslateButton";
import ViewCounter from "@/components/ViewCounter";
import { SupabaseNotice } from "@/components/ui";
import { getCategory } from "@/data/board-categories";
import { getMember, nameOf } from "@/data/members";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale } from "@/i18n/server";
import { getPostPreview, getPosts, getPublicPost, postImageUrl, postVideoUrl } from "@/lib/community";
import { optimizedImage } from "@/lib/storage-url";
import { parseEmbed } from "@/lib/embed";
import { formatFullDateTime } from "@/lib/format";
import { isTranslationEnabled } from "@/lib/translate";
import { needsTranslation } from "@/lib/translate-detect";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** 글 링크를 공유하면 미리보기에 글 제목과 첫 부분이 뜨게 (숨긴 글은 공개 조회에서 빠져서 기본값) */
export async function generateMetadata({ params }: { params: Promise<{ id: string; locale: string }> }): Promise<Metadata> {
  await setRequestLocale(params);
  const id = Number((await params).id);
  const post = Number.isInteger(id) && id > 0 ? await getPostPreview(id) : null;
  if (!post) return { title: (await getI18n()).m.board.title };
  const description = post.content.replace(/\s+/g, " ").trim().slice(0, 120);
  return {
    title: post.title,
    description,
    openGraph: { title: post.title, description: `${post.nickname} · ${description}` },
  };
}

const smallButton = "btn border border-lilac-200 bg-surface px-3 py-1.5 text-sm hover:bg-lilac-50";

/*
 * 글 보기는 미리 만들어 두고(ISR) 10분마다, 또는 댓글·추천·수정·삭제 때 바로 새로 만듦.
 * 예전엔 방문할 때마다 서버가 다시 그려서 Vercel CPU 를 많이 썼음 (2026-11-22).
 * 로그인한 사람마다 다른 부분(추천 상태·내 글 버튼·댓글 쓰기)은 PostViewerParts 가 브라우저에서 그림.
 * 숨긴 글은 공개 조회에서 빠져서 404 (운영자는 /admin 신고·숨김 목록에서 봄)
 */
export const revalidate = 600;
export async function generateStaticParams() {
  return [];
}

export default async function PostPage({ params }: { params: Promise<{ id: string; locale: string }> }) {
  await setRequestLocale(params);
  if (!isSupabaseConfigured) return <SupabaseNotice />;

  const { locale, m } = await getI18n();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const { post, comments } = await getPublicPost(id);
  if (!post) notFound();

  // 멤버 게시판 글이면 그 멤버 게시판으로 묶어서 보여줌
  const member = getMember(post.member);
  const boardPath = member ? `/members/${member.slug}/board` : "/board";
  const boardName = member ? fmt(m.board.memberBoard, { name: nameOf(member, locale) }) : m.board.title;
  const list = await getPosts(1, "all", member?.slug, undefined, undefined, true);

  const newPath = member ? `/board/new?member=${member.slug}` : "/board/new";
  const images = post.image_paths ?? [];
  const category = getCategory(post.category);
  const embed = parseEmbed(post.embed_url);

  // 댓글 → 답글 묶기 (답글은 원 댓글 아래, 시간순)
  const topComments = comments.filter((c) => !c.parent_id);
  const repliesOf = new Map<number, PostComment[]>();
  comments.filter((c) => c.parent_id).forEach((c) => repliesOf.set(c.parent_id!, [...(repliesOf.get(c.parent_id!) ?? []), c]));
  const nameById = new Map(comments.map((c) => [c.id, c.profiles?.nickname ?? m.home.unknownUser]));
  const CommentRow = ({ c, reply = false }: { c: PostComment; reply?: boolean }) => (
    <div className="flex flex-col gap-1 px-4 py-2.5 text-sm sm:flex-row sm:gap-4 sm:px-5">
      {/* 칭호 배지가 길면 닉네임이 다음 줄로 (좁은 칸에서 배지가 본문을 덮고 닉네임이 잘리던 문제) */}
      <span className="flex min-w-0 shrink-0 items-start gap-1 font-semibold sm:w-48">
        {reply && <span aria-hidden className="text-lilac-400">↳</span>}
        <Nickname author={c.profiles} full />
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words whitespace-pre-wrap">
          {reply && c.reply_to && nameById.has(c.reply_to) && <span className="mr-1 font-semibold text-lilac-700">@{nameById.get(c.reply_to)}</span>}
          {c.content}
        </p>
        {isTranslationEnabled && needsTranslation(c.content, locale) && <TranslateButton kind="comment" id={c.id} />}
        <CommentReply
          postId={post.id}
          parentId={reply ? c.parent_id! : c.id}
          replyTo={reply ? c.id : undefined}
          name={c.profiles?.nickname ?? m.home.unknownUser}
        />
      </div>
      <span className="flex shrink-0 items-start gap-2 text-xs text-ink-soft">
        {formatFullDateTime(c.created_at).slice(5)}
        <CommentDelete postId={post.id} commentId={c.id} authorId={c.user_id} />
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      <ViewCounter postId={post.id} />

      <Link href={boardPath} className="inline-block text-lg font-extrabold text-lilac-700">
        {boardName}
      </Link>


      <article className="border-t-2 border-lilac-500 bg-surface">
        {/* 제목 · 글쓴이 정보 */}
        <header className="border-b border-lilac-200 px-4 py-3 sm:px-5">
          {category && category.key !== "post" && !member && (
            <Link href={`/board?cat=${category.key}`} className="mb-1 inline-block text-xs font-bold text-lilac-700 hover:underline">
              {category.emoji} {category.label[locale]}
            </Link>
          )}
          <h1 className="font-board text-lg font-bold break-words sm:text-xl">{post.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-soft">
            <span className="flex min-w-0 flex-wrap items-center gap-y-1">
              <Nickname author={post.profiles} className="font-semibold text-ink" full />
              <span className="mx-1.5 text-lilac-200">|</span>
              <span className="shrink-0">{formatFullDateTime(post.created_at)}</span>
              {post.edited_at && (
                <span className="ml-1.5 shrink-0" title={fmt(m.board.editedAt, { date: formatFullDateTime(post.edited_at) })}>
                  {m.board.edited}
                </span>
              )}
            </span>
            <span>
              {fmt(m.board.views, { n: post.view_count ?? 0 })}
              <span className="mx-1.5 text-lilac-200">|</span>
              {fmt(m.board.likes, { n: post.like_count ?? 0 })}
              <span className="mx-1.5 text-lilac-200">|</span>
              {fmt(m.board.comments, { n: comments.length })}
            </span>
          </div>
        </header>

        {/* 본문: 텍스트로만 출력 (HTML로 해석하지 않음) */}
        <div className="min-h-40 px-4 py-6 sm:px-5">
          {embed && (
            <div className="mb-5">
              <PostEmbed
                embed={embed}
                title={post.title}
                labels={{ play: `▶ ${post.title}`, openX: m.board.openX, openYoutube: m.board.openYoutube }}
              />
            </div>
          )}
          {post.video_path && (
            <video
              src={postVideoUrl(post.video_path)}
              controls
              playsInline
              preload="none"
              className="mx-auto mb-5 block max-h-[80vh] max-w-full bg-black"
            />
          )}
          {images.length > 0 && (
            <div className="mb-5 space-y-3">
              {images.map((path, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 이미지
                <img
                  key={path}
                  src={optimizedImage(postImageUrl(path), 1080, 80)}
                  alt={fmt(m.board.attachAlt, { n: i + 1 })}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="mx-auto block h-auto max-h-[80vh] max-w-full"
                />
              ))}
            </div>
          )}
          <div className="text-[15px] leading-relaxed break-words whitespace-pre-wrap">{post.content}</div>
          {isTranslationEnabled && needsTranslation(`${post.title}\n${post.content}`, locale) && (
            <TranslateButton kind="post" id={post.id} />
          )}
          <ShareButtons text={post.title} className="mt-6" />
        </div>

        <PostReactionsLive postId={post.id} ownerId={post.user_id} likes={post.like_count ?? 0} dislikes={post.dislike_count ?? 0} />

        <div className="flex justify-between gap-2 border-t border-lilac-200 px-4 py-3 sm:px-5">
          <Link href={boardPath} className={smallButton}>
            {m.board.list}
          </Link>
          <PostActionBar postId={post.id} ownerId={post.user_id} boardPath={boardPath} newPath={newPath} />
        </div>
      </article>

      {/* 댓글 */}
      <section className="border-t-2 border-lilac-500 bg-surface">
        <h2 className="border-b border-lilac-200 px-4 py-2.5 text-sm font-bold sm:px-5">
          {m.board.commentsBefore}
          <span className="text-lilac-500">{comments.length}</span>
          {m.board.commentsAfter}
        </h2>
        {comments.length > 0 && (
          <ul>
            {topComments.map((c) => (
              <li key={c.id} className="border-b border-lilac-100">
                <CommentRow c={c} />
                {/* 답글은 원 댓글 바로 아래에 들여 써서 */}
                {(repliesOf.get(c.id) ?? []).map((r) => (
                  <div key={r.id} className="border-t border-lilac-50 bg-lilac-50/60 pl-6 sm:pl-10">
                    <CommentRow c={r} reply />
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
        <div className="bg-lilac-50 px-4 py-3 sm:px-5">
          <CommentComposer postId={post.id} />
        </div>
      </section>

      {/* 디시처럼 글 아래에 목록 */}
      <BoardList
        posts={list.posts}
        notices={list.notices}
        total={list.total}
        page={1}
        tab="all"
        writeHref={newPath}
        basePath={boardPath}
        showMember={!member}
        currentPostId={post.id}
      />
    </div>
  );
}
