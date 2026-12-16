import Link from "next/link";
import NewMark from "./NewMark";
import NoticeShine, { NoticeTitleShine } from "./NoticeShine";
import { boardCategories, getCategory } from "@/data/board-categories";
import { getMember, nameOf } from "@/data/members";
import { fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { getI18n } from "@/i18n/server";
import { POSTS_PER_PAGE, postImageUrl, type BoardTab } from "@/lib/community";
import { optimizedImage } from "@/lib/storage-url";
import { parseEmbed } from "@/lib/embed";
import { formatBoardDate } from "@/lib/format";
import { translateTitles } from "@/lib/translate";
import type { PostSummary } from "@/types";
import Nickname from "./Nickname";

const DAY = 24 * 60 * 60 * 1000;

function boardHref(basePath: string, tab: BoardTab, page = 1, q = "", cat = "") {
  const params = new URLSearchParams();
  if (cat) params.set("cat", cat);
  if (tab !== "all") params.set("tab", tab);
  if (page > 1) params.set("page", String(page));
  if (q) params.set("q", q);
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function ImageIcon({ label }: { label: string }) {
  return (
    <svg aria-label={label} viewBox="0 0 16 16" className="inline-block h-3.5 w-3.5 shrink-0 text-lilac-500">
      <path
        fill="currentColor"
        d="M2 3h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm0 1v6.3l3-3 3 3 2-2 4 4V4H2Zm9 1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"
      />
    </svg>
  );
}

function VideoIcon({ label }: { label: string }) {
  return (
    <svg aria-label={label} viewBox="0 0 16 16" className="inline-block h-3.5 w-3.5 shrink-0 text-lilac-500">
      <path fill="currentColor" d="M2 3h9a1 1 0 0 1 1 1v2l3-2v8l-3-2v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

/** [멤버] 말머리 + 제목 + 사진 아이콘 + 새 글 표시 + [댓글 수] */
function PostTitle({
  post,
  now,
  showMember,
  m,
  locale,
  translated,
}: {
  /** 자동 번역된 제목 (있으면 이걸 보여주고, 마우스를 올리면 원래 제목) */
  translated?: string;
  post: PostSummary;
  now: number;
  showMember: boolean;
  m: Messages;
  locale: Locale;
}) {
  const comments = post.comments[0]?.count ?? 0;
  const isNew = now - new Date(post.created_at).getTime() < DAY;
  const member = showMember ? getMember(post.member) : undefined;
  const category = post.category && post.category !== "post" ? getCategory(post.category) : undefined;
  return (
    <span className="flex min-w-0 items-center gap-1">
      {category && (
        <span className="shrink-0 text-xs font-bold text-lilac-700" title={category.label[locale]}>
          {category.emoji}
        </span>
      )}
      {post.hidden_at && <span className="shrink-0 bg-ink-soft px-1 text-[10px] leading-4 font-bold text-white">{m.board.hidden}</span>}
      {member && <span className="shrink-0 text-xs font-bold text-lilac-700">[{nameOf(member, locale)}]</span>}
      <span className="font-board truncate" title={translated ? post.title : undefined}>
        {translated ?? post.title}
      </span>
      {(post.image_paths?.length ?? 0) > 0 && <ImageIcon label={m.board.photoAria} />}
      {(post.video_path || post.embed_url) && <VideoIcon label={m.board.videoAria} />}
      {isNew && <NewMark postId={post.id} label={m.board.newAria} />}
      {comments > 0 && <span className="shrink-0 text-xs font-bold text-lilac-500">[{comments}]</span>}
    </span>
  );
}

/** 그림·클립·창작: 사진·영상 카드 격자 */
function GalleryGrid({ posts, m, titles }: { posts: PostSummary[]; m: Messages; titles: Map<number, string> }) {
  return (
    <ul className="grid grid-cols-2 gap-2 border-b border-lilac-200 bg-surface p-2 sm:grid-cols-3 lg:grid-cols-4">
      {posts.map((post) => {
        const image = post.image_paths?.[0];
        const embed = parseEmbed(post.embed_url);
        const comments = post.comments[0]?.count ?? 0;
        const category = getCategory(post.category);
        return (
          <li key={post.id}>
            <Link prefetch={false} href={`/board/${post.id}`} className="group block border border-lilac-100 bg-surface hover:border-lilac-400">
              <div className="relative aspect-square overflow-hidden bg-lilac-50">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 이미지
                  <img src={optimizedImage(postImageUrl(image), 384)} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                ) : post.video_path ? (
                  // 목록에서는 영상을 받지 않음 (미리보기만 해도 영상 일부를 내려받아 전송량이 큼)
                  <span className="flex h-full items-center justify-center bg-ink text-4xl text-white" aria-hidden>
                    ▶
                  </span>
                ) : embed?.kind === "youtube" ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 유튜브 썸네일
                  <img src={`https://i.ytimg.com/vi/${embed.id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : embed?.kind === "x" ? (
                  <span className="flex h-full items-center justify-center bg-ink text-4xl font-black text-white" aria-hidden>
                    𝕏
                  </span>
                ) : (
                  <span className="flex h-full items-center justify-center text-4xl" aria-hidden>
                    {category?.emoji ?? "📝"}
                  </span>
                )}
                {(post.video_path || embed) && (
                  <span className="absolute right-1.5 bottom-1.5 bg-ink/70 px-1.5 py-0.5 text-[11px] font-bold text-white" aria-label={m.board.videoAria}>
                    ▶
                  </span>
                )}
                {post.hidden_at && <span className="absolute top-1.5 left-1.5 bg-ink-soft px-1 text-[10px] font-bold text-white">{m.board.hidden}</span>}
              </div>
              <div className="px-2 py-1.5">
                <p className="font-board truncate text-sm font-semibold">
                  {titles.get(post.id) ?? post.title}
                  {comments > 0 && <span className="ml-1 text-xs font-bold text-lilac-500">[{comments}]</span>}
                </p>
                <p className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-ink-soft">
                  <Nickname author={post.profiles} className="min-w-0" />
                  <span className="shrink-0 tabular-nums">♥ {post.like_count ?? 0}</span>
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Pagination({ page, lastPage, href, m }: { page: number; lastPage: number; href: (page: number) => string; m: Messages }) {
  if (lastPage <= 1) return null;
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const end = Math.min(start + 9, lastPage);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const linkClass = "flex h-8 min-w-8 items-center justify-center px-1.5 hover:bg-lilac-100";

  return (
    <nav aria-label={m.board.pages} className="mt-4 flex flex-wrap items-center justify-center gap-0.5 text-sm">
      {start > 1 && (
        <>
          <Link prefetch={false} href={href(1)} className={linkClass} aria-label={m.board.first}>«</Link>
          <Link prefetch={false} href={href(start - 1)} className={linkClass} aria-label={m.board.prev10}>‹</Link>
        </>
      )}
      {pages.map((p) =>
        p === page ? (
          <span key={p} aria-current="page" className={`${linkClass} border border-lilac-500 font-bold text-lilac-700`}>
            {p}
          </span>
        ) : (
          <Link prefetch={false} key={p} href={href(p)} className={`${linkClass} text-ink-soft`}>
            {p}
          </Link>
        ),
      )}
      {end < lastPage && (
        <>
          <Link prefetch={false} href={href(end + 1)} className={linkClass} aria-label={m.board.next10}>›</Link>
          <Link prefetch={false} href={href(lastPage)} className={linkClass} aria-label={m.board.last}>»</Link>
        </>
      )}
    </nav>
  );
}

/**
 * 디시인사이드 스타일 게시판 목록.
 * PC: 번호 | 제목 | 글쓴이 | 작성일 | 조회 표 / 휴대폰: 제목 한 줄 + 정보 한 줄
 */
export default async function BoardList({
  posts,
  total,
  page,
  tab,
  writeHref,
  basePath = "/board",
  showMember = true,
  currentPostId,
  q = "",
  notices = [],
  category,
  showCategories = false,
}: {
  /** 갤러리 카테고리로 거르기 (없으면 전체) */
  category?: string;
  /** 위에 카테고리 고르는 줄 표시 (갤러리 메인 목록에서만) */
  showCategories?: boolean;
  posts: PostSummary[];
  /** 운영자 글: 맨 위에 공지로 고정 */
  notices?: PostSummary[];
  total: number;
  page: number;
  tab: BoardTab;
  writeHref: string;
  /** 탭·페이지 링크의 기준 주소 (멤버 게시판이면 /members/woni/board) */
  basePath?: string;
  /** 제목 앞에 [멤버] 말머리 표시 (멤버 게시판에서는 끔) */
  showMember?: boolean;
  /** 글 보기 화면 아래 목록에서 지금 보는 글 강조 */
  currentPostId?: number;
  /** 검색어 (제목·내용) */
  q?: string;
}) {
  const { m, locale } = await getI18n();
  const now = Date.now();
  const lastPage = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
  const tabs: { key: BoardTab; label: string }[] = [
    { key: "all", label: m.board.tabAll },
    { key: "best", label: m.board.tabBest },
  ];
  // 다른 언어로 쓴 제목은 화면 언어로 (한 번 번역한 제목은 서버에 저장돼서 다시 번역하지 않음)
  const titles = await translateTitles([...notices, ...posts], locale);
  const cat = category ?? "";
  const asGallery = Boolean(getCategory(category)?.gallery);
  const rowClass = (id: number) => (id === currentPostId ? "bg-lilac-100 font-semibold" : "hover:bg-lilac-50");

  return (
    <div>
      {showCategories && (
        <nav aria-label={m.board.categoryAria} className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {[{ key: "", emoji: "🌈", label: m.board.catAll }, ...boardCategories.map((c) => ({ key: c.key, emoji: c.emoji, label: c.label[locale] }))].map((c) => (
            <Link prefetch={false}
              key={c.key || "all"}
              href={boardHref(basePath, tab, 1, q, c.key)}
              aria-current={c.key === cat ? "page" : undefined}
              className={`shrink-0 border px-3 py-1.5 text-sm font-bold whitespace-nowrap ${
                c.key === cat ? "border-lilac-500 bg-lilac-500 text-white" : "border-lilac-200 bg-surface text-ink-soft hover:border-lilac-400 hover:text-ink"
              }`}
            >
              {c.emoji} {c.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="flex items-end justify-between border-b-2 border-lilac-500">
        <div className="flex">
          {tabs.map((t) => (
            <Link prefetch={false}
              key={t.key}
              href={boardHref(basePath, t.key, 1, q, cat)}
              aria-current={t.key === tab ? "page" : undefined}
              className={`px-4 py-2 text-sm font-bold ${
                t.key === tab ? "bg-lilac-500 text-white" : "text-ink-soft hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <div className="mb-1.5 flex items-center gap-3">
          <Link prefetch={false} href="/board/rules" className="text-xs text-ink-soft underline hover:text-ink">
            {m.board.rules}
          </Link>
          <Link prefetch={false}
            href={writeHref}
            className="btn border border-lilac-500 bg-lilac-500 px-3 py-1.5 text-sm font-bold text-white hover:bg-lilac-700"
          >
            {m.board.write}
          </Link>
        </div>
      </div>

      {q && (
        <p className="flex items-center justify-between border-b border-lilac-200 bg-lilac-50 px-3 py-2 text-sm">
          <span className="font-semibold">{fmt(m.board.searchResult, { q, n: total })}</span>
          <Link prefetch={false} href={boardHref(basePath, tab, 1, "", cat)} className="text-xs text-ink-soft underline hover:text-ink">
            {m.board.searchCancel}
          </Link>
        </p>
      )}

      {posts.length === 0 && notices.length === 0 ? (
        <p className="border-b border-lilac-200 bg-surface py-16 text-center text-sm text-ink-soft">
          {q ? m.board.noResults : category ? m.board.galleryEmpty : m.board.empty}
        </p>
      ) : asGallery ? (
        <GalleryGrid posts={posts} m={m} titles={titles} />
      ) : (
        <>
          {/* PC: 표 */}
          <table className="hidden w-full table-fixed border-b border-lilac-200 bg-surface text-sm sm:table">
            <thead className="border-b border-lilac-200 bg-lilac-50 text-xs text-ink-soft">
              <tr>
                <th scope="col" className="w-16 py-2 font-medium">{m.board.colNo}</th>
                <th scope="col" className="py-2 font-medium">{m.board.colTitle}</th>
                <th scope="col" className="w-40 py-2 font-medium">{m.board.colAuthor}</th>
                <th scope="col" className="w-20 py-2 font-medium">{m.board.colDate}</th>
                <th scope="col" className="w-16 py-2 font-medium">{m.board.colViews}</th>
                <th scope="col" className="w-14 py-2 font-medium">{m.board.colLikes}</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((post) => (
                <tr key={`notice-${post.id}`} className={`border-b border-lilac-100 ${post.id === currentPostId ? "bg-lilac-100" : "bg-lilac-50 hover:bg-lilac-100"}`}>
                  <td className="py-2 text-center">
                    <NoticeShine postId={post.id}><span className="bg-lilac-500 px-1.5 py-0.5 text-[11px] font-bold text-white">{m.board.notice}</span></NoticeShine>
                  </td>
                  <td className="py-2 pr-3 font-bold">
                    <Link prefetch={false} href={`/board/${post.id}`} className="block hover:underline">
                      <NoticeTitleShine postId={post.id}>
                        <PostTitle post={post} now={now} showMember={showMember} m={m} locale={locale} translated={titles.get(post.id)} />
                      </NoticeTitleShine>
                    </Link>
                  </td>
                  <td className="py-2 text-center">
                    <Nickname author={post.profiles} className="max-w-full justify-center" />
                  </td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{formatBoardDate(post.created_at)}</td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{post.view_count ?? 0}</td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{post.like_count ?? 0}</td>
                </tr>
              ))}
              {posts.map((post) => (
                <tr key={post.id} className={`border-b border-lilac-100 last:border-0 ${rowClass(post.id)}`}>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{post.id}</td>
                  <td className="py-2 pr-3">
                    <Link prefetch={false} href={`/board/${post.id}`} className="block hover:underline">
                      <PostTitle post={post} now={now} showMember={showMember} m={m} locale={locale} translated={titles.get(post.id)} />
                    </Link>
                  </td>
                  <td className="py-2 text-center">
                    <Nickname author={post.profiles} className="max-w-full justify-center" />
                  </td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{formatBoardDate(post.created_at)}</td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{post.view_count ?? 0}</td>
                  <td className="py-2 text-center text-xs text-ink-soft tabular-nums">{post.like_count ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* 휴대폰: 두 줄 목록 */}
          <ul className="border-b border-lilac-200 bg-surface sm:hidden">
            {notices.map((post) => (
              <li key={`notice-${post.id}`} className={`border-b border-lilac-100 ${post.id === currentPostId ? "bg-lilac-100" : "bg-lilac-50"}`}>
                <Link prefetch={false} href={`/board/${post.id}`} className="block px-3 py-2.5">
                  <span className="flex items-center gap-1.5 text-[15px] font-bold">
                    <NoticeShine postId={post.id}><span className="shrink-0 bg-lilac-500 px-1.5 py-0.5 text-[11px] text-white">{m.board.notice}</span></NoticeShine>
                    <NoticeTitleShine postId={post.id}>
                      <PostTitle post={post} now={now} showMember={showMember} m={m} locale={locale} translated={titles.get(post.id)} />
                    </NoticeTitleShine>
                  </span>
                </Link>
              </li>
            ))}
            {posts.map((post) => (
              <li key={post.id} className={`border-b border-lilac-100 last:border-0 ${rowClass(post.id)}`}>
                <Link prefetch={false} href={`/board/${post.id}`} className="block px-3 py-2.5">
                  <span className="text-[15px]">
                    <PostTitle post={post} now={now} showMember={showMember} m={m} locale={locale} translated={titles.get(post.id)} />
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-ink-soft">
                    <Nickname author={post.profiles} />
                    <span className="shrink-0">{formatBoardDate(post.created_at)}</span>
                    <span className="shrink-0">{fmt(m.board.views, { n: post.view_count ?? 0 })}</span>
                    {(post.like_count ?? 0) > 0 && <span className="shrink-0">{fmt(m.board.likes, { n: post.like_count ?? 0 })}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <Pagination page={page} lastPage={lastPage} href={(p) => boardHref(basePath, tab, p, q, cat)} m={m} />

      {/* 검색 (제목·내용). 글 보기 화면 아래 목록에서는 숨김 */}
      {currentPostId === undefined && (
        <form action={basePath} className="mx-auto mt-4 flex max-w-md gap-1.5" role="search">
          {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
          {cat && <input type="hidden" name="cat" value={cat} />}
          <input
            name="q"
            defaultValue={q}
            maxLength={50}
            placeholder={m.board.searchPlaceholder}
            aria-label={m.board.searchAria}
            className="min-w-0 flex-1 border border-lilac-200 bg-surface px-3 py-1.5 text-sm outline-none focus:border-lilac-500"
          />
          <button type="submit" className="shrink-0 border border-lilac-500 bg-lilac-500 px-4 py-1.5 text-sm font-bold text-white">
            {m.board.search}
          </button>
        </form>
      )}
    </div>
  );
}
