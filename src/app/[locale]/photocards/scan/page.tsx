import type { Metadata } from "next";
import PhotocardScan, { type ScanCard } from "@/components/PhotocardScan";
import PokedexBackLink from "@/components/PokedexBackLink";
import { PageHeader } from "@/components/ui";
import { pokedexMembersFor } from "@/data/members";
import { cardLabel, pokedexCategories, pokedexCategoryOf, setName } from "@/data/pokedex-sets";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { getCatalog } from "@/lib/community";
import { localeAlternates } from "@/lib/seo";
import { catalogImageUrl, optimizedImage } from "@/lib/storage-url";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.pokedex.scanTitle, alternates: await localeAlternates("/photocards/scan") };
}

// 카드 목록만 미리 만들어 두고, 사진 올리기·AI 찾기는 브라우저에서 (/api/pokedex/scan)
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

export default async function PhotocardScanPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  const catalog = await getCatalog();
  const cards: ScanCard[] = catalog.map((c) => ({
    id: c.id,
    member: c.member,
    category: pokedexCategoryOf(c.source ?? "앨범"),
    title: `${setName(c.album, locale)}${c.label ? " · " + cardLabel(c.label, locale) : ""}`,
    image: c.image_path ? optimizedImage(catalogImageUrl(c.image_path), 256) : null,
  }));
  const present = new Set(catalog.map((c) => pokedexCategoryOf(c.source ?? "앨범")));
  const catKey = (c: string) => ("cat" + c[0].toUpperCase() + c.slice(1)) as keyof typeof m.pokedex;
  const categories = pokedexCategories.filter((c) => present.has(c)).map((c) => ({ id: c, name: m.pokedex[catKey(c)] as string }));

  return (
    <>
      <div className="mb-3"><PokedexBackLink label={m.pokedex.back} /></div>
      <PageHeader eyebrow="Photocard AI" title={m.pokedex.scanTitle} description={m.pokedex.scanDesc} />
      <PhotocardScan cards={cards} members={pokedexMembersFor(locale)} categories={categories} />
    </>
  );
}
