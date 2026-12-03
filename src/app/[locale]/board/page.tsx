import type { Metadata } from "next";
import BoardList from "@/components/BoardList";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import VoteQuestBar from "@/components/VoteQuestBar";
import { getCategory } from "@/data/board-categories";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { cleanSearch, getPosts, getPostsCached, type BoardTab } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.board.title };
}

// 목록 조건(?page ?tab ?q ?cat)마다 달라서 매번 그림 (DB 조회는 getPostsCached 가 5분 저장, 검색어가 있을 때만 바로 조회)
export const dynamic = "force-dynamic";

export default async function BoardPage({
  params: localeParams,
  searchParams,
}: LocaleParams & {
  searchParams: Promise<{ page?: string; tab?: string; q?: string; cat?: string }>;
}) {
  await setRequestLocale(localeParams);
  const { m } = await getI18n();
  if (!isSupabaseConfigured) {
    return (
      <>
        <PageHeader eyebrow="Board" title={m.board.title} />
        <SupabaseNotice />
      </>
    );
  }

  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const tab: BoardTab = params.tab === "best" ? "best" : "all";
  const q = cleanSearch(params.q);
  const category = getCategory(params.cat)?.key;
  const { posts, total, notices } = q ? await getPosts(page, tab, undefined, q, category, true) : await getPostsCached(page, tab, category);
  const newPath = category ? `/board/new?cat=${category}` : "/board/new";

  return (
    <>
      <PageHeader eyebrow="Gallery" title={m.board.title} description={m.board.desc} />
      {/* 친구 초대 이벤트 기간: 하루 추천 5개 = 응모 티켓 1장 안내 */}
      <VoteQuestBar />
      <BoardList
        posts={posts}
        notices={notices}
        total={total}
        page={page}
        tab={tab}
        // 로그인 안 했으면 글쓰기 페이지가 로그인으로 보내 줌
        writeHref={newPath}
        q={q}
        category={category}
        showCategories
      />
    </>
  );
}
