"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getCategory } from "@/data/board-categories";
import { levelProgress, levelName } from "@/data/levels";
import { pokedexMemberName } from "@/data/members";
import { cardLabel, setName } from "@/data/pokedex-sets";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { formatBoardDate } from "@/lib/format";
import { PROFILE_COLUMNS } from "@/lib/profile-columns";
import { catalogImageUrl, optimizedImage, postImageUrl } from "@/lib/storage-url";
import { createClient } from "@/lib/supabase/client";
import { useViewer } from "@/lib/viewer";
import { EmptyState } from "./ui";

/*
 * 내 활동 (/me): 내가 쓴 글·올린 사진·영상·댓글·포카 인증 모아 보기 (2026-12-16 회원 건의).
 * 본인 것만 보는 화면이라 페이지는 정적으로 두고, 브라우저가 Supabase 에서 바로 읽음 (서버 사용량 없음).
 * 읽기 권한: 글·댓글은 공개 + 내 숨긴 글도 보임, 포카 인증·출석은 본인 것만 (RLS)
 * 영상은 목록에서 받지 않고 ▶ 표시만 (Supabase 전송량)
 */

const PAGE = 20;
type Tab = "posts" | "media" | "comments" | "cards";

type MyPost = {
  id: number;
  title: string;
  created_at: string;
  category: string | null;
  image_paths: string[] | null;
  video_path: string | null;
  like_count: number | null;
  view_count: number | null;
  hidden_at: string | null;
  comments: { count: number }[];
};
type MyComment = { id: number; post_id: number; content: string; created_at: string; posts: { title: string } | null };
type MyCard = {
  id: number;
  card_id: number;
  status: "approved" | "pending" | "rejected";
  created_at: string;
  photocard_catalog: { album: string; member: string; label: string; image_path: string | null } | null;
};
type Summary = { nickname: string; exp: number; collected: number; posts: number; comments: number; days: number };

export default function MyActivity() {
  const { m } = useI18n();
  const viewer = useViewer();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tab, setTab] = useState<Tab>("posts");

  useEffect(() => {
    if (!viewer) return;
    const supabase = createClient();
    Promise.all([
      supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", viewer.id).maybeSingle(),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", viewer.id),
      supabase.from("comments").select("id", { count: "exact", head: true }).eq("user_id", viewer.id),
      supabase.from("attendance").select("day", { count: "exact", head: true }).eq("user_id", viewer.id),
    ]).then(([p, posts, comments, days]) => {
      const profile = p.data as { nickname?: string | null; exp?: number | null; collected_count?: number | null } | null;
      setSummary({
        nickname: profile?.nickname || m.auth.defaultNickname,
        exp: profile?.exp ?? 0,
        collected: profile?.collected_count ?? 0,
        posts: posts.count ?? 0,
        comments: comments.count ?? 0,
        days: days.count ?? 0,
      });
    });
  }, [viewer, m.auth.defaultNickname]);

  if (viewer === undefined) return <p className="py-10 text-center text-sm text-ink-soft">{m.me.loading}</p>;
  if (viewer === null) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-soft">{m.me.loginNeeded}</p>
        <Link href="/login?next=/me" className="btn mt-4 inline-block bg-lilac-500 px-5 py-2 text-sm font-bold text-white hover:bg-lilac-700">
          {m.me.login}
        </Link>
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "posts", label: m.me.tabPosts },
    { key: "media", label: m.me.tabMedia },
    { key: "comments", label: m.me.tabComments },
    { key: "cards", label: m.me.tabCards },
  ];

  return (
    <div className="space-y-5">
      <SummaryCard summary={summary} />
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-lilac-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm font-semibold ${
              tab === t.key ? "border-lilac-500 text-lilac-700" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* 탭마다 처음 열 때 불러옴. key 로 탭을 바꾸면 새로 */}
      {tab === "posts" && <PostsTab key="posts" userId={viewer.id} />}
      {tab === "media" && <MediaTab key="media" userId={viewer.id} />}
      {tab === "comments" && <CommentsTab key="comments" userId={viewer.id} />}
      {tab === "cards" && <CardsTab key="cards" userId={viewer.id} />}
    </div>
  );
}

function SummaryCard({ summary }: { summary: Summary | null }) {
  const { m, locale } = useI18n();
  if (!summary) return <div className="card h-40 animate-pulse" />;
  const { now, next, pct, left } = levelProgress(summary.exp);
  const stats = [
    { label: m.me.statPosts, value: String(summary.posts) },
    { label: m.me.statComments, value: String(summary.comments) },
    { label: m.me.statCards, value: String(summary.collected) },
    { label: m.me.statDays, value: fmt(m.me.days, { n: summary.days }) },
  ];
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{summary.nickname}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className={`px-2 py-0.5 text-xs font-bold ${now.className}`}>
              {now.emoji} Lv.{now.level} {levelName(now, locale)}
            </span>
            <span className="text-ink-soft tabular-nums">{fmt(m.me.exp, { n: summary.exp.toLocaleString() })}</span>
          </p>
        </div>
        <Link href="/account" className="btn shrink-0 border border-lilac-300 bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-lilac-50">
          {m.me.settings}
        </Link>
      </div>
      <div className="mt-3">
        <div className="h-2 bg-lilac-100">
          <div className="h-2 bg-lilac-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-right text-xs text-ink-soft tabular-nums">
          {next ? fmt(m.me.nextLevel, { n: left.toLocaleString() }) : m.me.maxLevel}
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-4 divide-x divide-lilac-100 border border-lilac-100 text-center">
        {stats.map((s) => (
          <div key={s.label} className="py-2">
            <dt className="text-[11px] text-ink-soft">{s.label}</dt>
            <dd className="text-base font-bold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** 탭 공통: 20개씩 불러오고 "더 보기" */
function usePaged<T>(load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const [items, setItems] = useState<T[]>([]);
  const [state, setState] = useState<"loading" | "idle" | "done" | "error">("loading");
  const fetchMore = useCallback(
    (from: number) => {
      setState("loading");
      load(from, from + PAGE - 1).then(({ data, error }) => {
        if (error) return setState("error");
        const rows = data ?? [];
        setItems((prev) => (from === 0 ? rows : [...prev, ...rows]));
        setState(rows.length < PAGE ? "done" : "idle");
      });
    },
    [load],
  );
  useEffect(() => {
    fetchMore(0);
  }, [fetchMore]);
  return { items, state, more: () => fetchMore(items.length) };
}

function Footer({ state, more }: { state: string; more: () => void }) {
  const { m } = useI18n();
  if (state === "loading") return <p className="py-4 text-center text-sm text-ink-soft">{m.me.loading}</p>;
  if (state === "error") return <p className="py-4 text-center text-sm text-red-600">{m.me.error}</p>;
  if (state === "idle") {
    return (
      <button type="button" onClick={more} className="btn mx-auto mt-3 block border border-lilac-300 bg-surface px-5 py-2 text-sm font-semibold hover:bg-lilac-50">
        {m.me.more}
      </button>
    );
  }
  return null;
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <EmptyState>
      {text}{" "}
      <Link href={href} className="font-semibold text-lilac-700 underline">
        {cta}
      </Link>
    </EmptyState>
  );
}

function PostsTab({ userId }: { userId: string }) {
  const { m, locale } = useI18n();
  const load = useCallback(
    (from: number, to: number) =>
      createClient()
        .from("posts")
        .select("id, title, created_at, category, image_paths, video_path, like_count, view_count, hidden_at, comments(count)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(from, to)
        .returns<MyPost[]>(),
    [userId],
  );
  const { items, state, more } = usePaged<MyPost>(load);
  if (state === "done" && items.length === 0) return <Empty text={m.me.emptyPosts} href="/board/new" cta={m.me.write} />;
  return (
    <div>
      <ul className="card divide-y divide-lilac-100">
        {items.map((p) => {
          const category = p.category && p.category !== "post" ? getCategory(p.category) : undefined;
          const comments = p.comments[0]?.count ?? 0;
          return (
            <li key={p.id}>
              <Link prefetch={false} href={`/board/${p.id}`} className="flex items-center gap-2 px-4 py-3 hover:bg-lilac-50">
                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-1">
                    {category && (
                      <span className="shrink-0 text-xs" title={category.label[locale]}>
                        {category.emoji}
                      </span>
                    )}
                    {p.hidden_at && <span className="shrink-0 bg-ink-soft px-1 text-[10px] leading-4 font-bold text-white">{m.me.hidden}</span>}
                    <span className="font-board truncate text-sm">{p.title}</span>
                    {(p.image_paths?.length ?? 0) > 0 && <span className="shrink-0 text-xs" aria-hidden>🖼</span>}
                    {p.video_path && <span className="shrink-0 text-xs" aria-hidden>🎬</span>}
                    {comments > 0 && <span className="shrink-0 text-xs font-bold text-lilac-500">[{comments}]</span>}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-ink-soft tabular-nums">
                    {formatBoardDate(p.created_at)} · {fmt(m.board.views, { n: p.view_count ?? 0 })} · ♥ {p.like_count ?? 0}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Footer state={state} more={more} />
    </div>
  );
}

/** 사진은 글마다 여러 장일 수 있어서 한 장씩 펼쳐서 격자로. 영상은 ▶ 칸 (영상 파일은 받지 않음) */
function MediaTab({ userId }: { userId: string }) {
  const { m } = useI18n();
  const load = useCallback(
    (from: number, to: number) =>
      createClient()
        .from("posts")
        .select("id, title, created_at, category, image_paths, video_path, like_count, view_count, hidden_at, comments(count)")
        .eq("user_id", userId)
        .or("video_path.not.is.null,image_paths.neq.{}")
        .order("created_at", { ascending: false })
        .range(from, to)
        .returns<MyPost[]>(),
    [userId],
  );
  const { items, state, more } = usePaged<MyPost>(load);
  if (state === "done" && items.length === 0) return <Empty text={m.me.emptyMedia} href="/board/new" cta={m.me.write} />;
  const tiles = items.flatMap((p) => [
    ...(p.video_path ? [{ key: `${p.id}-v`, post: p, image: null as string | null }] : []),
    ...(p.image_paths ?? []).map((path) => ({ key: `${p.id}-${path}`, post: p, image: path as string | null })),
  ]);
  return (
    <div>
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {tiles.map(({ key, post, image }) => (
          <li key={key}>
            <Link prefetch={false} href={`/board/${post.id}`} title={post.title} className="group relative block aspect-square overflow-hidden bg-lilac-50">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 이미지 (Vercel 이미지 최적화로 줄여서)
                <img src={optimizedImage(postImageUrl(image), 384)} alt={post.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
              ) : (
                <span className="flex h-full items-center justify-center bg-ink text-3xl text-white" role="img" aria-label={`${m.me.videoAlt}: ${post.title}`}>
                  ▶
                </span>
              )}
              {post.hidden_at && <span className="absolute top-1 left-1 bg-ink-soft px-1 text-[10px] font-bold text-white">{m.me.hidden}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Footer state={state} more={more} />
    </div>
  );
}

function CommentsTab({ userId }: { userId: string }) {
  const { m } = useI18n();
  const load = useCallback(
    (from: number, to: number) =>
      createClient()
        .from("comments")
        .select("id, post_id, content, created_at, posts(title)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(from, to)
        .returns<MyComment[]>(),
    [userId],
  );
  const { items, state, more } = usePaged<MyComment>(load);
  if (state === "done" && items.length === 0) return <Empty text={m.me.emptyComments} href="/board" cta={m.nav.board} />;
  return (
    <div>
      <ul className="card divide-y divide-lilac-100">
        {items.map((c) => (
          <li key={c.id}>
            <Link prefetch={false} href={`/board/${c.post_id}`} className="block px-4 py-3 hover:bg-lilac-50">
              <span className="line-clamp-2 text-sm break-words whitespace-pre-wrap">{c.content}</span>
              <span className="mt-1 block truncate text-[11px] text-ink-soft">
                {formatBoardDate(c.created_at)} · {c.posts?.title ?? m.me.deletedPost}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Footer state={state} more={more} />
    </div>
  );
}

function CardsTab({ userId }: { userId: string }) {
  const { m, locale } = useI18n();
  const load = useCallback(
    (from: number, to: number) =>
      createClient()
        .from("photocard_collections")
        .select("id, card_id, status, created_at, photocard_catalog(album, member, label, image_path)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(from, to)
        .returns<MyCard[]>(),
    [userId],
  );
  const { items, state, more } = usePaged<MyCard>(load);
  if (state === "done" && items.length === 0) return <Empty text={m.me.emptyCards} href="/photocards" cta={m.me.toPokedex} />;
  const status = {
    approved: { label: m.me.statusApproved, className: "bg-emerald-600 text-white" },
    pending: { label: m.me.statusPending, className: "bg-amber-400 text-ink" },
    rejected: { label: m.me.statusRejected, className: "bg-ink-soft text-white" },
  } as const;
  return (
    <div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {items.map((c) => {
          const card = c.photocard_catalog;
          const name = card ? `${setName(card.album, locale)} · ${pokedexMemberName(card.member, locale)}${card.label ? ` · ${cardLabel(card.label, locale)}` : ""}` : "";
          const s = status[c.status] ?? status.pending;
          return (
            <li key={c.id}>
              <Link prefetch={false} href={`/photocards/${c.card_id}`} className="group block">
                <span className="relative block aspect-[55/85] overflow-hidden border border-lilac-200 bg-lilac-50">
                  {card?.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 이미지 (도감 목록과 같은 384px)
                    <img src={optimizedImage(catalogImageUrl(card.image_path), 384)} alt={name} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center p-1 text-center text-xs font-bold text-ink-soft">{card ? pokedexMemberName(card.member, locale) : "?"}</span>
                  )}
                  <span className={`absolute top-1 left-1 px-1 text-[10px] font-bold ${s.className}`}>{s.label}</span>
                </span>
                <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-ink-soft group-hover:text-ink">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Footer state={state} more={more} />
    </div>
  );
}
