import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BirthdayDday } from "@/components/BirthdayWall";
import { PageHeader } from "@/components/ui";
import { birthdayPapers } from "@/data/birthday-papers";
import { getMember, nameOf } from "@/data/members";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.bday.title, description: m.bday.desc, alternates: await localeAlternates("/birthday") };
}

/** 생일 롤링페이퍼 목록: 멤버별 판으로 가는 카드 */
export default async function BirthdayHome({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  return (
    <>
      <PageHeader eyebrow="Birthday Rolling Paper" title={`🎂 ${m.bday.title}`} description={m.bday.desc} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {birthdayPapers.map((p) => {
          const mem = getMember(p.slug);
          if (!mem) return null;
          const name = nameOf(mem, locale);
          return (
            <li key={p.slug}>
              <Link
                href={`/birthday/${p.slug}`}
                className="flex items-center gap-4 rounded-2xl p-4 text-[#3a2d4d] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ background: `linear-gradient(135deg, ${mem.color}, #ffe3ef)` }}
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-4 border-white">
                  <Image src={mem.image} alt={name} fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-extrabold">{fmt(m.bday.paperTitle, { name })}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <BirthdayDday birthday={p.birthday} />
                  </div>
                </div>
                <span className="text-sm font-bold whitespace-nowrap">{m.bday.open} →</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
