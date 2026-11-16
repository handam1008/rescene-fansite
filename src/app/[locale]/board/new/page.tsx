import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PostForm } from "@/components/BoardForms";
import BanNotice from "@/components/BanNotice";
import { BoardRulesSummary } from "@/components/BoardRules";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { getCategory } from "@/data/board-categories";
import { getMember, nameOf } from "@/data/members";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.board.writePost };
}

// 로그인 상태·최신 글을 매번 새로 불러옴
export const dynamic = "force-dynamic";

export default async function NewPostPage({
  params: localeParams,
  searchParams,
}: LocaleParams & {
  searchParams: Promise<{ member?: string; cat?: string; title?: string }>;
}) {
  await setRequestLocale(localeParams);
  if (!isSupabaseConfigured) return <SupabaseNotice />;

  const { locale, m } = await getI18n();
  const params = await searchParams;
  const member = getMember(params.member);
  const category = getCategory(params.cat)?.key ?? "post";
  // 밸런스 게임 "질문 추천" 등에서 제목을 미리 채워 둠
  const title = typeof params.title === "string" ? params.title.slice(0, 100) : undefined;
  const user = await getCurrentUser();
  if (!user) {
    const next = member ? `/board/new?member=${member.slug}` : `/board/new?cat=${category}${title ? `&title=${encodeURIComponent(title)}` : ""}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Board" title={member ? fmt(m.board.memberBoard, { name: nameOf(member, locale) }) : m.board.title} />
      {user.bannedUntil ? (
        <BanNotice until={user.bannedUntil} reason={user.banReason} />
      ) : (
        <>
          <BoardRulesSummary />
          <PostForm userId={user.id} defaultMember={member?.slug} defaultCategory={category} defaultTitle={title} isAdmin={user.isAdmin} />
        </>
      )}
    </div>
  );
}
