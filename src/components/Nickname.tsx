import { getI18n } from "@/i18n/server";
import type { Author } from "@/types";
import AdminBadge from "./AdminBadge";
import TitleBadges from "./TitleBadges";
import { countryName, flagOf } from "@/lib/countries";

/**
 * 닉네임 + 운영자 표시 + 칭호. 목록에서는 이름이 잘리지 않게 칭호를 1개 + "+n" 만,
 * full 이면(글 본문 머리말) 칭호를 전부
 */
export default async function Nickname({ author, className = "", full = false }: { author: Author; className?: string; full?: boolean }) {
  const { m, locale } = await getI18n();
  if (!author) return <span className={className}>{m.home.unknownUser}</span>;

  return (
    <span className={`inline-flex min-w-0 items-center gap-1 ${full ? "flex-wrap gap-y-1" : ""} ${className}`}>
      {author.is_admin && <AdminBadge label={m.auth.admin} />}
      <TitleBadges author={author} locale={locale} max={full ? Infinity : 1} />
      {author.country && flagOf(author.country) && (
        <span className="shrink-0 leading-none" title={countryName(author.country, locale)} aria-label={countryName(author.country, locale)}>
          {flagOf(author.country)}
        </span>
      )}
      {/* full(글 머리말): 칭호가 많아도 이름이 잘리지 않게 줄바꿈 */}
      <span className={full ? "break-all" : "min-w-[2.5em] truncate"} title={author.nickname}>
        {author.nickname}
      </span>
    </span>
  );
}
