import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui";
import ShareButtons from "@/components/ShareButtons";
import { mapLinks, upcomingCafes } from "@/data/birthday-cafes";
import { getMember, nameOf } from "@/data/members";
import { getI18n } from "@/i18n/server";
import type { Locale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.cafes.title, description: m.cafes.desc };
}

// 끝난 카페가 저절로 빠지도록 1시간마다 다시 생성
export const revalidate = 3600;

/** "2026-11-27" → "11/27 (금)" (한국어) · "11/27 (Fri)" */
function dayLabel(day: string, locale: Locale) {
  const d = new Date(`${day}T00:00:00+09:00`);
  const md = `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
  const wd = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : locale === "ja" ? "ja-JP" : "en-US", { weekday: "short", timeZone: "Asia/Seoul" }).format(d);
  return `${md} (${wd})`;
}

/** 팬 생일카페 목록 (data/birthday-cafes.ts). 카페마다 네이버·카카오·구글 지도 버튼 */
export default async function CafesPage() {
  const { m, locale } = await getI18n();
  const t = m.cafes;
  const cafes = upcomingCafes();

  return (
    <>
      <PageHeader eyebrow="Birthday Café" title={`🎂 ${t.title}`} description={t.desc} />
      <ShareButtons text={`🎂 ${t.title} · RESCENE`} className="-mt-3 mb-5" />
      {cafes.length === 0 ? (
        <EmptyState>{t.empty}</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {cafes.map((c) => {
            const links = mapLinks(c.mapQuery);
            const members = c.members.map((slug) => getMember(slug)).filter((x) => x !== undefined);
            return (
              <li key={c.id} className="card flex flex-col p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {members.map((mem) => (
                    <span key={mem.slug} className="px-1.5 text-xs font-bold text-ink" style={{ background: mem.color }}>
                      {nameOf(mem, locale)}
                    </span>
                  ))}
                  <span className="ml-auto text-xs font-bold text-lilac-700 tabular-nums">
                    {c.start === c.end ? dayLabel(c.start, locale) : `${dayLabel(c.start, locale)} ~ ${dayLabel(c.end, locale)}`}
                  </span>
                </div>
                <h2 className="mt-2 font-bold break-words">{c.title}</h2>
                <p className="mt-0.5 text-sm font-semibold">📍 {c.place}</p>
                <p className="text-xs break-keep text-ink-soft">{c.address}</p>
                {c.hours && (
                  <p className="mt-1 text-xs text-ink-soft">
                    🕐 {t.hours} {c.hours}
                  </p>
                )}
                <div className="mt-3 grid grid-cols-3 gap-1.5 pt-1 text-center text-xs font-bold">
                  <a href={links.naver} target="_blank" rel="noopener noreferrer" className="border border-[#03c75a] px-1 py-1.5 text-[#03a94d] hover:bg-[#03c75a]/10">
                    {t.naver}
                  </a>
                  <a href={links.kakao} target="_blank" rel="noopener noreferrer" className="border border-[#f2c800] px-1 py-1.5 text-[#8a6d00] hover:bg-[#fee500]/30">
                    {t.kakao}
                  </a>
                  <a href={links.google} target="_blank" rel="noopener noreferrer" className="border border-[#4285f4] px-1 py-1.5 text-[#1a5fd0] hover:bg-[#4285f4]/10">
                    {t.google}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-xs text-ink-soft">
        {t.source}{" "}
        <a href="https://www.remine.ing/cafe" target="_blank" rel="noopener noreferrer" className="underline">
          remine.ing/cafe ↗
        </a>
      </p>
    </>
  );
}
