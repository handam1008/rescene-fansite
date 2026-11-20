import type { DailyVote } from "@/components/VoteChecklist";
import type { Locale } from "@/i18n/config";
import { getVotes } from "@/lib/data";
import { localizeVote } from "@/lib/localize";

const kstDay = (d: string | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(d));
const kstTime = (d: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/**
 * 오늘의 투표 체크리스트에 넣을 투표 (마감 빠른 순, 첫 링크가 "투표하러 가기").
 * 진행 중인 투표 + 오늘(한국 시간) 시작하는 투표는 미리 "18:00~" 처럼 시작 시각을 붙여서 보여 줌
 */
export async function getDailyVotes(locale: Locale): Promise<DailyVote[]> {
  const today = kstDay(new Date());
  return (await getVotes())
    .filter((v) => v.status === "ongoing" || (v.status === "upcoming" && !v.startUnknown && kstDay(v.startDate) === today))
    .map((v) => ({ v: localizeVote(v, locale), upcoming: v.status === "upcoming" }))
    .map(({ v, upcoming }) => {
      const title = v.category ? `${v.awardName} · ${v.category}` : v.awardName;
      return {
        id: v.id,
        title: upcoming ? `⏰ ${kstTime(v.startDate)}~ ${title}` : title,
        endDate: v.endDate,
        link: v.links[0],
      };
    });
}
