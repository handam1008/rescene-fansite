import type { Metadata } from "next";
import QuizBattle from "@/components/QuizBattle";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.battle.title, description: m.battle.desc };
}

export default async function BattlePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Quiz Battle" title={m.battle.title} description={m.battle.desc} />
      <QuizBattle />
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/battle 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/battle") };
}
