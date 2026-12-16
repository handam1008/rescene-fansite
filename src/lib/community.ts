/**
 * 2단계 커뮤니티(게시판·포카 도감) 데이터 조회. Supabase DB에서 읽어옵니다.
 * 쓰기·삭제는 각 페이지 폴더의 actions.ts 와 폼 컴포넌트에 있습니다.
 */
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { PROFILE_COLUMNS } from "@/lib/profile-columns";
import { dateFormatter } from "@/lib/date-formatter";
import type { CatalogCard, CollectionEntry, Post, PostComment, PostSummary } from "@/types";

export const POSTS_PER_PAGE = 20;

export type BoardTab = "all" | "best";

// 목록에서는 본문·신고 상세를 읽지 않음. 글쓴이는 공개 칸만 (0018).
const POST_SUMMARY_COLUMNS = `id, title, created_at, view_count, image_paths, category, video_path, embed_url, member, like_count, hidden_at, profiles(${PROFILE_COLUMNS}), comments(count)`;
const POPULAR_POST_COLUMNS = `id, title, created_at, view_count, profiles(${PROFILE_COLUMNS}), comments(count)`;
// 컬럼 추가 SQL 실행 전의 DB에서도 기존 목록을 유지하기 위한 예외 경로.
const LEGACY_POST_COLUMNS = `*, profiles(${PROFILE_COLUMNS}), comments(count)`;
const missingColumn = (error: { code?: string } | null) => error?.code === "42703" || error?.code === "PGRST204";

export { catalogImageUrl, postImageUrl, postVideoUrl } from "@/lib/storage-url";

/** 검색어 정리: 검색 문법에 쓰이는 특수문자는 빼고 50자까지 */
export function cleanSearch(q: string | undefined) {
  return (q ?? "").replace(/[,()*%\\"'.:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 50);
}

/** 게시판 목록. tab "best" 는 조회수 높은 순, member 를 주면 그 멤버 게시판 글만, q 를 주면 제목·내용 검색 */
/** 공지로 위에 고정하는 운영자 글 수 */
const MAX_NOTICES = 5;

/**
 * 게시판 목록. "전체글" 탭(검색 아님)에서는 운영자가 공지로 올린 글(is_notice)을 맨 위에 고정하고(notices),
 * 아래 일반 목록에서는 빼서 두 번 보이지 않게 함. 인기글 탭·검색 결과에는 운영자 글도 섞여 나옴.
 */
export async function getPosts(page: number, tab: BoardTab = "all", member?: string, q?: string, category?: string, publicRead = false) {
  const search = cleanSearch(q);
  // publicRead: 쿠키 없이 (미리 만들어 두는 글 보기 페이지 아래 목록용)
  const supabase = publicRead ? createPublicClient() : await createClient();
  const from = (page - 1) * POSTS_PER_PAGE;
  const pinNotices = tab === "all" && !search && !category;
  let columns = POST_SUMMARY_COLUMNS;
  const run = (byViews: boolean) => {
    let query = pinNotices
      ? supabase.from("posts").select(columns, { count: "exact" }).eq("is_notice", false)
      : supabase.from("posts").select(columns, { count: "exact" });
    if (member) query = query.eq("member", member);
    if (category) query = query.eq("category", category);
    if (search) query = query.or(`title.ilike.*${search}*,content.ilike.*${search}*`);
    if (byViews) query = query.order("view_count", { ascending: false });
    return query.order("created_at", { ascending: false }).range(from, from + POSTS_PER_PAGE - 1);
  };

  let result = await run(tab === "best");
  // 컬럼 추가 SQL 전에는 종전 조회로, 조회수 정렬 오류는 최신순으로 대신 표시.
  if (missingColumn(result.error)) {
    columns = LEGACY_POST_COLUMNS;
    result = await run(false);
  } else if (result.error && tab === "best") result = await run(false);
  // 멤버 칸(0003 SQL)이 아직 없으면 멤버 게시판은 빈 목록으로
  if (result.error && member) return { posts: [] as PostSummary[], total: 0, notices: [] as PostSummary[] };
  if (result.error) throw new Error(result.error.message);

  let notices: PostSummary[] = [];
  if (pinNotices) {
    let nq = supabase.from("posts").select(columns).eq("is_notice", true);
    if (member) nq = nq.eq("member", member);
    const { data } = await nq.order("created_at", { ascending: false }).limit(MAX_NOTICES);
    notices = (data ?? []) as unknown as PostSummary[];
  }
  return { posts: (result.data ?? []) as unknown as PostSummary[], total: result.count ?? 0, notices };
}

/**
 * 갤러리 목록(검색어 없을 때) 5분 저장. 글·댓글이 바뀌면 revalidateLocalized 가 "board-list" 태그로 바로 비움.
 * 목록 페이지는 쿼리(?page ?tab ?cat) 때문에 매번 그려지지만, DB 조회는 같은 조건이면 5분에 한 번만 함 (Vercel CPU, 2026-12-03)
 */
export const getPostsCached = unstable_cache(
  (page: number, tab: BoardTab, category: string | undefined) => getPosts(page, tab, undefined, undefined, category, true),
  ["public-board-list-v1"],
  { revalidate: 300, tags: ["board-list"] },
);

/**
 * 이번 주 인기글: 한국 시간 이번 주(월요일 0시부터) 작성된 일반 글만 조회수 높은 순. 부족해도 지난주 글로 채우지 않음.
 * 쿠키 없는 클라이언트를 써서 홈 페이지를 정적으로 유지하고, 실패해도 홈이 깨지지 않게 빈 배열을 돌려줍니다.
 * cache: 홈 본문과 사이드바가 한 화면에서 같이 불러도 DB 조회는 한 번만
 */
const getPopularPostsCached = unstable_cache(async (limit: number, weekStart: string): Promise<PostSummary[]> => {
  try {
    const supabase = createPublicClient();
    const start = new Date(`${weekStart}T00:00:00+09:00`);
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    let byViews = true;
    let columns = POPULAR_POST_COLUMNS;
    const base = () => {
      // 공지 글은 인기글에 올리지 않음
      let query = supabase.from("posts").select(columns).eq("is_notice", false)
        .gte("created_at", start.toISOString()).lt("created_at", end.toISOString());
      if (byViews) query = query.order("view_count", { ascending: false });
      return query.order("created_at", { ascending: false }).limit(limit);
    };

    let recent = await base();
    if (recent.error) {
      // 조회수 컬럼(0002 SQL)이 아직 없으면 최신순으로 대신 보여줌
      byViews = false;
      if (missingColumn(recent.error)) columns = LEGACY_POST_COLUMNS;
      recent = await base();
    }
    if (recent.error) throw recent.error;
    return (recent.data ?? []) as unknown as PostSummary[];
  } catch {
    return [];
  }
}, ["public-week-popular-posts-v1"], { revalidate: 3600 }); // 1시간: 홈·사이드바 JSON(/api/rails) 주기와 맞춤 (10분 → 30분 → 1시간, Vercel Hobby 대비 2026-12-16)
export const getPopularPosts = cache((limit = 5) => {
  // 이번 주 월요일(한국 시간)을 캐시 키에 넣어서 월요일 0시가 지나면 지난주 결과를 재사용하지 않음
  const day = dateFormatter("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return getPopularPostsCached(limit, d.toISOString().slice(0, 10));
});

/** 공유 미리보기용 글 제목·내용·글쓴이 (쿠키 없는 공개 조회라 숨긴 글은 안 나옴) */
export async function getPostPreview(id: number) {
  try {
    const { data } = await createPublicClient()
      .from("posts")
      .select("title, content, profiles(nickname)")
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    const profile = data.profiles as unknown as { nickname: string } | null;
    return { title: data.title as string, content: data.content as string, nickname: profile?.nickname ?? "리마인" };
  } catch {
    return null;
  }
}

/**
 * 글 + 댓글을 로그인 정보 없이 (숨긴 글은 안 나옴). 갤러리 글 보기 페이지를 미리 만들어 둘 때 씀.
 * 내가 누른 추천·신고, 내 글 여부 같은 건 브라우저에서 (components/PostViewerParts)
 */
export async function getPublicPost(id: number) {
  const supabase = createPublicClient();
  const [{ data: post }, { data: comments }] = await Promise.all([
    supabase.from("posts").select(`*, profiles(${PROFILE_COLUMNS})`).eq("id", id).maybeSingle(),
    supabase
      .from("comments")
      .select(`id, parent_id, reply_to, user_id, content, created_at, profiles(${PROFILE_COLUMNS})`)
      .eq("post_id", id)
      .order("created_at", { ascending: true }),
  ]);
  return { post: post as unknown as Post | null, comments: (comments ?? []) as unknown as PostComment[] };
}

export async function getPost(id: number) {
  const supabase = await createClient();
  const [{ data: post }, { data: comments }, mine] = await Promise.all([
    supabase.from("posts").select(`*, profiles(${PROFILE_COLUMNS})`).eq("id", id).maybeSingle(),
    supabase
      .from("comments")
      .select(`id, parent_id, reply_to, user_id, content, created_at, profiles(${PROFILE_COLUMNS})`)
      .eq("post_id", id)
      .order("created_at", { ascending: true }),
    getMyReaction(id),
  ]);
  return {
    post: post as unknown as Post | null,
    comments: (comments ?? []) as unknown as PostComment[],
    ...mine,
  };
}

/** 내가 이 글에 누른 추천(1)/비추천(-1)과 신고 여부. 로그인 전이거나 0007 SQL 전이면 없음 */
async function getMyReaction(postId: number) {
  // 같은 요청 안에서 페이지가 부르는 getCurrentUser 와 로그인 확인을 같이 씀 (Supabase 인증 요청 한 번 줄임)
  const user = await getCurrentUser();
  if (!user) return { myVote: 0, reported: false };
  const supabase = await createClient();
  const [{ data: vote }, { data: report }] = await Promise.all([
    supabase.from("post_votes").select("value").eq("post_id", postId).eq("user_id", user.id).maybeSingle(),
    supabase.from("post_reports").select("id").eq("post_id", postId).eq("user_id", user.id).maybeSingle(),
  ]);
  return { myVote: (vote?.value as number | undefined) ?? 0, reported: !!report };
}

export type ModerationPost = Post & { post_reports: { reason: string; detail: string | null }[] };

/** 운영자: 숨겨진 글과 신고가 들어온 글 (최근 순) */
export async function getModerationQueue(): Promise<ModerationPost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`*, profiles(${PROFILE_COLUMNS}), post_reports(reason, detail)`)
    .or("hidden_at.not.is.null,report_count.gt.0")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as unknown as ModerationPost[];
}

/* ───────────────────────── 포카 도감 ───────────────────────── */

/** 도감 전체 카드. 도감 SQL(0003) 실행 전이면 빈 배열 */
export const getCatalog = unstable_cache(async (): Promise<CatalogCard[]> => {
  const supabase = createPublicClient();
  // "*" : 출처 칸(0004 SQL)이 없어도 동작하도록
  const { data, error } = await supabase.from("photocard_catalog").select("*").order("sort").order("id");
  if (error) return [];
  return sortByMember((data ?? []) as CatalogCard[]);
 }, ["public-photocard-catalog-v1"], { revalidate: 3600, tags: ["photocard-catalog"] }); // 운영자가 바꾸면 revalidatePath 로 바로 갱신됨

/** 앨범은 나온 순서대로 (나중에 등록해도 제자리에). 여기 없는 세트는 처음 나온 순 */
const RELEASE_ORDER = ["Re:Scene", "SCENEDROME", "Glow Up", "Dearest", "lip bomb", "PULSE"];

/** 멤버 순서 (원이 → 리브 → 미나미 → 메이 → 제나 → 단체·유닛 등 나머지) */
const MEMBER_ORDER = ["woni", "liv", "minami", "may", "zena"];

/**
 * 세트 안에서 멤버별로 나란히 (원이 #1·#2… 다음 리브 #1·#2…). 세트 순서는 원래 순서(처음 나온 순) 그대로,
 * 같은 멤버 안에서는 운영자가 정한 순서(sort)대로
 */
function sortByMember(cards: CatalogCard[]) {
  const albumIndex = new Map<string, number>();
  cards.forEach((c) => albumIndex.has(c.album) || albumIndex.set(c.album, RELEASE_ORDER.includes(c.album) ? RELEASE_ORDER.indexOf(c.album) : 100 + albumIndex.size));
  const memberIndex = (m: string) => (MEMBER_ORDER.includes(m) ? MEMBER_ORDER.indexOf(m) : MEMBER_ORDER.length);
  return [...cards].sort(
    (a, b) =>
      albumIndex.get(a.album)! - albumIndex.get(b.album)! || memberIndex(a.member) - memberIndex(b.member) || a.sort - b.sort || a.id - b.id,
  );
}

export const getCatalogCard = unstable_cache(async (id: number): Promise<CatalogCard | null> => {
  const supabase = createPublicClient();
  const { data } = await supabase.from("photocard_catalog").select("*").eq("id", id).maybeSingle();
  return (data as CatalogCard | null) ?? null;
 }, ["public-photocard-card-v1"], { revalidate: 3600, tags: ["photocard-catalog"] }); // 포카 상세 페이지(ISR 1시간)와 맞춤: 짧으면 페이지가 그 주기로 다시 만들어짐. 운영자가 바꾸면 revalidatePath 로 바로 갱신

/* 아래 셋은 공개 데이터라 쿠키 없는 클라이언트로 읽음 (홈 화면을 정적으로 유지). 실패하면 빈 값 */

/** 회원 id → 닉네임 (도감 제공자 표시용) */
export async function getNicknames(ids: (string | null | undefined)[]) {
  const names = new Map<string, string>();
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return names;
  try {
    const { data } = await createPublicClient().from("profiles").select("id, nickname").in("id", unique);
    for (const p of data ?? []) names.set(p.id, p.nickname);
  } catch {}
  return names;
}

export type ContributorRank = { id: string; nickname: string; contributed_count: number; contributor_rank: number };

/** 도감 기여 랭킹 (첫 제공 장수 순). 0006 SQL 전이면 빈 배열 */
export const getContributorRanking = unstable_cache(async (limit = 10): Promise<ContributorRank[]> => {
  try {
    const { data, error } = await createPublicClient()
      .from("profiles")
      .select("id, nickname, contributed_count, contributor_rank")
      .not("contributor_rank", "is", null)
      .order("contributor_rank")
      .limit(limit);
    if (error) return [];
    return (data ?? []) as ContributorRank[];
  } catch {
    return [];
  }
 }, ["public-contributor-ranking-v1"], { revalidate: 3600 }); // 홈에도 나와서 짧으면 홈 전체가 자주 다시 만들어짐

/** 홈 화면 도감 소식: 전체·채워진 장수와 최근 채워진 카드 */
export const getPokedexNews = unstable_cache(async (limit = 5) => {
  try {
    const supabase = createPublicClient();
    const [all, filled, recent] = await Promise.all([
      supabase.from("photocard_catalog").select("id", { count: "exact", head: true }),
      supabase.from("photocard_catalog").select("id", { count: "exact", head: true }).not("image_path", "is", null).neq("image_path", ""),
      supabase.from("photocard_catalog").select("*").not("filled_at", "is", null).order("filled_at", { ascending: false }).limit(limit),
    ]);
    if (all.error || filled.error) return null;
    const cards = (recent.data ?? []) as CatalogCard[];
    const names = await getNicknames(cards.map((c) => c.first_contributor));
    return {
      total: all.count ?? 0,
      filled: filled.count ?? 0,
      recent: cards.map((card) => ({ card, nickname: card.first_contributor ? names.get(card.first_contributor) : undefined })),
    };
  } catch {
    return null;
  }
 }, ["public-pokedex-news-v2"], { revalidate: 3600 }); // 홈에도 나와서 짧으면 홈 전체가 자주 다시 만들어짐

/** 로그인한 사람의 인증 기록 (보안 규칙상 본인 것만 읽힘). card_id → 기록 */
export async function getMyCollections(userId: string | undefined) {
  const map = new Map<number, CollectionEntry>();
  if (!userId) return map;
  const supabase = await createClient();
  const { data } = await supabase.from("photocard_collections").select("*").eq("user_id", userId);
  for (const entry of (data ?? []) as CollectionEntry[]) map.set(entry.card_id, entry);
  return map;
}

/** 비공개 인증 사진을 잠깐(10분) 볼 수 있는 주소. 본인 또는 관리자만 만들 수 있음 */
export async function proofImageUrls(paths: string[]) {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(PROOF_BUCKET).createSignedUrls(paths, 600);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

export type PendingProof = CollectionEntry & {
  profiles: { nickname: string } | null;
  photocard_catalog: CatalogCard | null;
};

/** 관리자: 확인 대기 중인 인증 (오래된 순) */
export async function getPendingProofs(): Promise<PendingProof[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photocard_collections")
    .select("*, profiles(nickname), photocard_catalog(*)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(50);
  if (error) return [];
  return (data ?? []) as unknown as PendingProof[];
}

/* ───────────────────────── 운영자 화면 ───────────────────────── */

/** 운영자 요약: 회원·글·신고·인증 대기 등 개수 (운영자 계정이라 숨긴 글도 셈) */
export async function getAdminSummary() {
  const supabase = await createClient();
  const today = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }) + "T00:00:00+09:00").toISOString();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const head = { count: "exact" as const, head: true };
  const [members, newMembersToday, posts, postsToday, reportedPosts, hiddenPosts, pendingProofs, bannedMembers, filledCards, openInquiries] =
    await Promise.all([
      count(supabase.from("profiles").select("id", head)),
      count(supabase.from("profiles").select("id", head).gte("created_at", today)),
      count(supabase.from("posts").select("id", head)),
      count(supabase.from("posts").select("id", head).gte("created_at", today)),
      count(supabase.from("posts").select("id", head).gt("report_count", 0).is("hidden_at", null)),
      count(supabase.from("posts").select("id", head).not("hidden_at", "is", null)),
      count(supabase.from("photocard_collections").select("id", head).eq("status", "pending")),
      // 이용 제한 정보는 운영자 함수로만 읽음 (0018)
      supabase.rpc("admin_bans").then(({ data }) => (Array.isArray(data) ? data.length : 0)),
      count(supabase.from("photocard_catalog").select("id", head).not("image_path", "is", null)),
      // 0015 SQL 전이면 0
      count(supabase.from("inquiries").select("id", head).is("replied_at", null).is("closed_at", null)),
    ]);
  return { members, newMembersToday, posts, postsToday, reportedPosts, hiddenPosts, pendingProofs, bannedMembers, filledCards, openInquiries };
}

/** 운영자: 비추천을 많이 받은 글 (숨긴 글 포함) */
export async function getMostDislikedPosts(limit = 20): Promise<Post[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`*, profiles(${PROFILE_COLUMNS})`)
    .gt("dislike_count", 0)
    .order("dislike_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as unknown as Post[];
}

export type AdminMember = {
  id: string;
  nickname: string;
  is_admin: boolean;
  collected_count?: number;
  contributed_count?: number;
  contributor_rank?: number | null;
  created_at: string;
  banned_until: string | null;
  ban_reason: string | null;
  posts: { count: number }[];
  comments: { count: number }[];
};

/** 운영자: 회원 목록 (최근 가입 순 50명, 닉네임 검색) */
export async function getMembersForAdmin(q: string): Promise<AdminMember[]> {
  const supabase = await createClient();
  let query = supabase.from("profiles").select(`${PROFILE_COLUMNS}, posts(count), comments(count)`);
  const search = cleanSearch(q);
  if (search) query = query.ilike("nickname", `%${search}%`);
  // 이용 제한 기간·사유는 공개 칸이 아니라서 운영자 함수로 따로 가져와 붙임 (0018)
  const [{ data, error }, { data: bans }] = await Promise.all([
    query.order("created_at", { ascending: false }).limit(50),
    supabase.rpc("admin_bans"),
  ]);
  if (error) return [];
  const banOf = new Map(
    ((bans ?? []) as { id: string; banned_until: string; ban_reason: string | null }[]).map((b) => [b.id, b]),
  );
  return ((data ?? []) as unknown as AdminMember[]).map((m) => ({
    ...m,
    banned_until: banOf.get(m.id)?.banned_until ?? null,
    ban_reason: banOf.get(m.id)?.ban_reason ?? null,
  }));
}
