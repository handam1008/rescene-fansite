import ShareButtons from "@/components/ShareButtons";
import type { Metadata } from "next";
import VoteCard from "@/components/VoteCard";
import VoteChecklist from "@/components/VoteChecklist";
import LincVoteGuide from "@/components/LincVoteGuide";
import { getDailyVotes } from "@/lib/daily-votes";
import { EmptyState, PageHeader } from "@/components/ui";
import { getVotes } from "@/lib/data";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.votes.title };
}

// 마감 여부가 시간에 따라 바뀌므로 1시간마다 다시 생성
export const revalidate = 3600;

export default async function VotesPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const votes = await getVotes();
  const { m, locale } = await getI18n();
  const daily = await getDailyVotes(locale);

  return (
    <>
      <PageHeader
        eyebrow="Vote"
        title={m.votes.title}
        description={m.votes.desc}
      />
      <ShareButtons text={m.votes.title + " · RESCENE"} className="-mt-3 mb-5" />
      {/* 매일 하는 투표: 바로가기 + 체크 + 연속 기록 */}
      {daily.length > 0 && <VoteChecklist votes={daily} showHowTo={false} className="mb-6" />}
      <LincVoteGuide locale={locale} />
      {votes.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {votes.map((vote) => (
            <VoteCard key={vote.id} vote={vote} />
          ))}
        </div>
      ) : (
        <EmptyState>{m.votes.empty}</EmptyState>
      )}
    </>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/votes 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/votes") };
}
