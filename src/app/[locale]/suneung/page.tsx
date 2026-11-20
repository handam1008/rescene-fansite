import type { Metadata } from "next";
import Image from "next/image";
import ShareButtons from "@/components/ShareButtons";
import SuneungExam from "@/components/SuneungExam";
import { PageHeader } from "@/components/ui";
import { SUNEUNG_PAGES } from "@/data/suneung";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.sn.title, description: m.sn.desc, alternates: { canonical: "/suneung" } };
}

/** 2027학년도 리센느 수능: 문제지(이미지) + OMR·성적·순위(브라우저에서). 페이지는 미리 만들어 둠 */
export default async function SuneungPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  const t = m.sn;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t.eyebrow} title={`📝 ${t.title}`} description={t.desc} />
      <ShareButtons text={t.shareBase} path="/suneung" className="-mt-3" />

      <section className="card border-amber-300 bg-gradient-to-r from-amber-100 via-blush-100 to-lilac-100 p-5 dark:from-amber-950/40 dark:via-blush-900/30 dark:to-lilac-900/30">
        <h2 className="font-bold">{t.rewardTitle}</h2>
        <ul className="mt-2 space-y-1 text-sm font-semibold">
          <li>🥇 {t.reward1}</li>
          <li>🥈 {t.reward2}</li>
          <li>🥉 {t.reward3}</li>
        </ul>
        <p className="mt-2 text-xs text-ink-soft">{t.rewardNote}</p>
      </section>

      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">📖 {t.paper}</h2>
        <div className="space-y-4">
          {SUNEUNG_PAGES.map((n) => (
            <figure key={n} className="overflow-hidden border border-lilac-200 bg-white">
              <Image src={`/suneung/p${n}.webp`} alt={`${t.title} ${fmt(t.page, { n })}`} width={992} height={1403} sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full" priority={n === 1} />
            </figure>
          ))}
        </div>
        <p className="mt-2 text-right text-xs text-ink-soft">{t.credit}</p>
      </section>

      <SuneungExam />
    </div>
  );
}
