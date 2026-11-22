import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import BirthdayWall, { BirthdayDday } from "@/components/BirthdayWall";
import ShareButtons from "@/components/ShareButtons";
import { birthdayPapers, getBirthdayPaper } from "@/data/birthday-papers";
import { getMember, nameOf } from "@/data/members";
import { LOCALES, fmt } from "@/i18n/config";
import { getI18n, setRequestLocale } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string; member: string }> };

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => birthdayPapers.map((p) => ({ locale, member: p.slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const { member } = await params;
  const mem = getMember(member);
  if (!mem) return {};
  const name = nameOf(mem, locale);
  return {
    title: fmt(m.bday.paperTitle, { name }),
    description: fmt(m.bday.share, { name }),
    alternates: await localeAlternates(`/birthday/${member}`),
  };
}

/** 멤버 생일 롤링페이퍼 한 판 (쪽지는 브라우저에서 불러와서 페이지는 미리 만들어 둠) */
export default async function BirthdayPaperPage({ params }: Props) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const { member } = await params;
  const paper = getBirthdayPaper(member);
  const mem = getMember(member);
  if (!paper || !mem) notFound();
  const name = nameOf(mem, locale);
  const date = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(`${paper.birthday}T12:00:00+09:00`));

  return (
    <div className="space-y-6">
      <header
        className="relative overflow-hidden rounded-2xl p-5 sm:p-7"
        style={{ background: `linear-gradient(135deg, ${mem.color} 0%, #ffe3ef 55%, #efe5ff 100%)` }}
      >
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-md sm:h-24 sm:w-24">
            <Image src={mem.image} alt={name} fill sizes="96px" className="object-cover" />
          </div>
          <div className="min-w-0 text-[#3a2d4d]">
            <p className="text-xs font-bold tracking-widest opacity-70">HAPPY BIRTHDAY</p>
            <h1 className="mt-0.5 text-2xl leading-tight font-black sm:text-3xl">🎂 {fmt(m.bday.paperTitle, { name })}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <BirthdayDday birthday={paper.birthday} />
              <span className="text-sm font-semibold">{date}</span>
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#3a2d4d]/80">{fmt(m.bday.paperDesc, { name, date })}</p>
      </header>
      <ShareButtons text={fmt(m.bday.share, { name })} path={`/birthday/${member}`} />
      <BirthdayWall paper={paper} name={name} />
    </div>
  );
}
