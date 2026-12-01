import type { Metadata } from "next";
import MemberTest from "@/components/MemberTest";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.mtest.metaTitle, description: m.mtest.desc };
}

export default async function MemberTestPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader eyebrow="Member Type Quiz" title={m.mtest.title} description={m.mtest.intro} />
      <MemberTest />
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/member-test 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/member-test") };
}
