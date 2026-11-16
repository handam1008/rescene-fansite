import type { Metadata } from "next";
import BoardList from "@/components/BoardList";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import VoteQuestBar from "@/components/VoteQuestBar";
import { getCategory } from "@/data/board-categories";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { cleanSearch, getPosts, type BoardTab } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.board.title };
}

// 로그인 상태·최신 글을 매번 새로 불러옴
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
  const [{ posts, total, notices }, user] = await Promise.all([getPosts(page, tab, undefined, q, category), getCurrentUser()]);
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
        writeHref={user ? newPath : `/login?next=${encodeURIComponent(newPath)}`}
        q={q}
        category={category}
        showCategories
      />
    </>
  );
}
