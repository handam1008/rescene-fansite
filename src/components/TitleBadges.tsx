import { levelFor } from "@/data/levels";
import { contributorTitleFor, quizFameTitle, quizWeekTitleFor, supporterTitleFor, titleFor, titleName } from "@/data/titles";
import type { Locale } from "@/i18n/config";
import type { Author } from "@/types";
import SupporterBadge from "./SupporterBadge";
import TitleChip, { type ChipVariant } from "./TitleChip";

/**
 * 닉네임 옆 칭호들. 후원 감사 칭호 → 퀴즈 명예의 전당 → 이번 주 퀴즈 순위 → 도감 기여 → 리마인 레벨 → 포카 수집.
 * max 개만 보여주고 나머지는 "+n" (마우스를 올리면 전부 보임). 목록에서는 1개, 글 본문에서는 전부
 */
export default function TitleBadges({ author, locale, max = Infinity }: { author: NonNullable<Author>; locale: Locale; max?: number }) {
  // 운영자는 운영자 칭호(AdminBadge)만 보여주고 레벨·퀴즈·도감·후원 칭호는 빼요
  if (author.is_admin) return null;
  const lv = author.exp ? levelFor(author.exp) : undefined;
  const supporter = supporterTitleFor(author.id);
  const pcVariant = (min: number): ChipVariant => (min >= 50 ? "pc5" : min >= 30 ? "pc4" : min >= 15 ? "pc3" : min >= 5 ? "pc2" : "pc1");
  const ctVariant = (rank: number | null | undefined): ChipVariant => (rank && rank <= 1 ? "ct1" : rank && rank <= 3 ? "ct3" : rank && rank <= 10 ? "ct10" : "ct0");
  type Item = { label: string; full?: string; supporter?: boolean; variant?: ChipVariant };
  const items: (Item | undefined)[] = [
    supporter ? { label: titleName(supporter, locale), supporter: true } : undefined,
    author.quiz_fame ? { label: titleName(quizFameTitle, locale), variant: "qfame" as ChipVariant } : undefined,
    (() => {
      const t = quizWeekTitleFor(author.quiz_rank, author.quiz_rank_week);
      return t && { label: titleName(t, locale), variant: `qw${author.quiz_rank}` as ChipVariant };
    })(),
    (() => {
      const t = contributorTitleFor(author.contributor_rank, author.contributed_count);
      return t && { label: titleName(t, locale), variant: ctVariant(author.contributor_rank) };
    })(),
    lv ? { label: `Lv.${lv.level}`, full: `Lv.${lv.level} ${lv.name[locale]}`, variant: `lv${lv.level}` as ChipVariant } : undefined,
    (() => {
      const t = titleFor(author.collected_count);
      return t && { label: titleName(t, locale), variant: pcVariant(t.min) };
    })(),
  ];
  const list = items.filter((t): t is Item => Boolean(t));
  const shown = list.slice(0, max);
  const rest = list.slice(shown.length);
  return (
    <>
      {shown.map((t) =>
        t.supporter ? (
          <SupporterBadge key={t.label} label={t.label} />
        ) : (
          <TitleChip key={t.label} label={t.label} variant={t.variant!} title={t.full} />
        ),
      )}
      {rest.length > 0 && (
        // 마우스를 올리면 바로 뜨는 말풍선 (브라우저 기본 툴팁은 늦게 떠서)
        <span className="group/more relative shrink-0" tabIndex={0} aria-label={rest.map((t) => t.full ?? t.label).join(", ")}>
          <span className="block cursor-help bg-lilac-100 px-1 text-[10px] leading-4 font-bold text-lilac-700">+{rest.length}</span>
          <span
            role="tooltip"
            className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1 flex -translate-x-1/2 flex-col items-start gap-0.5 border border-lilac-200 bg-white p-1.5 opacity-0 shadow-lg transition group-hover/more:visible group-hover/more:opacity-100 group-focus/more:visible group-focus/more:opacity-100"
          >
            {rest.map((t) =>
              t.supporter ? (
                <SupporterBadge key={t.label} label={t.label} />
              ) : (
                <TitleChip key={t.label} label={t.full ?? t.label} variant={t.variant!} />
              ),
            )}
          </span>
        </span>
      )}
    </>
  );
}
