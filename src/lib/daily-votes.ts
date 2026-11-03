import type { DailyVote } from "@/components/VoteChecklist";
import type { Locale } from "@/i18n/config";
import { getVotes } from "@/lib/data";
import { localizeVote } from "@/lib/localize";

/** 오늘의 투표 체크리스트에 넣을 진행 중인 투표 (마감 빠른 순, 첫 링크가 "투표하러 가기") */
export async function getDailyVotes(locale: Locale): Promise<DailyVote[]> {
  return (await getVotes())
    .filter((v) => v.status === "ongoing")
    .map((v) => localizeVote(v, locale))
    .map((v) => ({
      id: v.id,
      title: v.category ? `${v.awardName} · ${v.category}` : v.awardName,
      endDate: v.endDate,
      link: v.links[0],
    }));
}
