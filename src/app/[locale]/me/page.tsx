import type { Metadata } from "next";
import MyActivity from "@/components/MyActivity";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";

/*
 * 내 활동: 내가 쓴 글·올린 사진·댓글·포카 인증 (2026-12-16 회원 건의).
 * 페이지는 정적이고 내용은 MyActivity 가 브라우저에서 불러옴 (사람마다 달라서 서버에서 그리지 않음 → Vercel 사용량 없음).
 * 개인 화면이라 검색에는 올리지 않음
 */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.me.title, robots: { index: false } };
}

export default async function MyActivityPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="My Activity" title={`📝 ${m.me.title}`} description={m.me.desc} />
      <MyActivity />
    </div>
  );
}
