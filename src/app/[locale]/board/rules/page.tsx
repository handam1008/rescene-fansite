import type { Metadata } from "next";
import Link from "next/link";
import { BoardRulesFull } from "@/components/BoardRules";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.board.rules };
}

export default async function BoardRulesPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Board" title={m.board.rules} description={m.board.rulesDesc} />
      <BoardRulesFull />
      <p className="mt-6 text-center">
        <Link href="/board" className="text-sm font-semibold text-lilac-700 underline">
          {m.board.backToBoard}
        </Link>
      </p>
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/board/rules 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/board/rules") };
}
