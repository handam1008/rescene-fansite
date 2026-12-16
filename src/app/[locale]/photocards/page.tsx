import ShareButtons from "@/components/ShareButtons";
import type { Metadata } from "next";
import Link from "next/link";
import CardImage from "@/components/CardImage";
import PhotocardBrowser, { type PcSet } from "@/components/PhotocardBrowser";
import PokedexRanking from "@/components/PokedexRanking";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { pokedexMemberName, pokedexMembersFor } from "@/data/members";
import { cardLabel, cardSourceUrl, pokedexSets, pokedexSources, setInfo, setName, sourceName, pokedexCategoryOf } from "@/data/pokedex-sets";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { getCatalog, getContributorRanking, getNicknames } from "@/lib/community";
import { localeAlternates } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { CatalogCard } from "@/types";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.pokedex.title, description: m.pokedex.desc, alternates: await localeAlternates("/photocards") };
}

/*
 * 카드 목록·랭킹은 미리 만들어 두고(ISR, 도감 데이터 캐시 10분), 필터와 내 수집 현황은 브라우저에서 (PhotocardBrowser).
 * 예전엔 내 수집 현황 때문에 방문마다 서버가 다시 그려서 Vercel CPU 를 많이 썼음 (2026-11-22).
 * 운영자가 카드를 바꾸면 admin actions 의 revalidate 로 바로 갱신됨
 */
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

export default async function PhotocardsPage({ params: localeParams }: LocaleParams) {
  await setRequestLocale(localeParams);
  const { m, locale } = await getI18n();
  if (!isSupabaseConfigured) {
    return (
      <>
        <PageHeader eyebrow="Photocard" title={m.pokedex.title} />
        <SupabaseNotice />
      </>
    );
  }

  const [catalog, ranking] = await Promise.all([getCatalog(), getContributorRanking(10)]);
  const contributorNames = await getNicknames(catalog.map((c) => c.first_contributor));

  // 출처 탭: 정해둔 순서대로, 그 외 출처는 뒤에
  const sourceOf = (c: CatalogCard) => c.source ?? "앨범";
  const present = [...new Set(catalog.map(sourceOf))];
  const sources = [...pokedexSources.filter((s) => present.includes(s)), ...present.filter((s) => !pokedexSources.includes(s))];
  const memberList = pokedexMembersFor(locale);
  const missingImages = catalog.filter((c) => !c.image_path).length;

  const groups = new Map<string, CatalogCard[]>();
  for (const c of catalog) groups.set(c.album, [...(groups.get(c.album) ?? []), c]);
  // 출처 탭 순서 → 앨범은 pokedexSets 에 적힌 순서(발매 순) → 나머지는 getCatalog 순서
  const setIndex = new Map([...groups.keys()].map((k, i) => [k, i]));
  const albumOrder = Object.keys(pokedexSets);
  const albumRank = (album: string, source: string) => {
    const i = source === "앨범" ? albumOrder.indexOf(album) : -1;
    return i < 0 ? albumOrder.length : i;
  };
  const orderedSets = [...groups.entries()].sort(
    ([a, ca], [b, cb]) =>
      sources.indexOf(sourceOf(ca[0])) - sources.indexOf(sourceOf(cb[0])) ||
      albumRank(a, sourceOf(ca[0])) - albumRank(b, sourceOf(cb[0])) ||
      setIndex.get(a)! - setIndex.get(b)!,
  );

  const sets: PcSet[] = orderedSets.map(([album, list]) => {
    const meta = setInfo(album, locale);
    const source = sourceOf(list[0]);
    return {
      album,
      source,
      title: setName(album, locale),
      sourceName: sourceName(source, locale),
      how: meta?.how,
      note: meta?.note,
      link: cardSourceUrl(list[0]) ?? undefined,
      cards: list.map((card) => ({
        id: card.id,
        member: card.member,
        source,
        hasImage: !!card.image_path,
        memberName: pokedexMemberName(card.member, locale),
        label: card.label ? cardLabel(card.label, locale) : "",
        contributor: card.first_contributor ? contributorNames.get(card.first_contributor) : undefined,
        image: <CardImage card={card} />,
      })),
    };
  });

  const filled = catalog.length - missingImages;
  const filledPercent = catalog.length ? Math.round((filled / catalog.length) * 100) : 0;

  return (
    <>
      <PageHeader eyebrow="Photocard" title={m.pokedex.title} description={m.pokedex.desc} />
      <ShareButtons text={m.pokedex.title + " · RESCENE"} className="-mt-3 mb-5" />
      <Link prefetch={false} href="/photocards/scan" className="mb-4 block border-2 border-lilac-300 bg-gradient-to-r from-lilac-100 to-blush-100 px-4 py-3 text-center font-bold text-lilac-700 hover:brightness-105 dark:from-transparent dark:to-transparent dark:text-lilac-200">
        {m.pokedex.scanEntry}
      </Link>

      {/* 다 같이 채우는 도감 */}
      <section className="mb-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="card p-5">
          <p className="text-sm font-semibold text-lilac-700">{m.pokedex.together}</p>
          <p className="mt-0.5 text-3xl font-extrabold tabular-nums">
            {filled}{" "}
            <span className="text-base font-semibold text-ink-soft">{fmt(m.pokedex.countOf, { total: catalog.length, percent: filledPercent })}</span>
          </p>
          <div className="mt-3 h-3 bg-lilac-100">
            <div className="h-full bg-gradient-to-r from-lilac-500 to-blush-400" style={{ width: `${filledPercent}%` }} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {missingImages > 0 ? (
              <>
                {m.pokedex.missingBefore}
                <b className="text-ink">{fmt(m.pokedex.missingCount, { n: missingImages })}</b>
                {m.pokedex.missingAfter}
                <Link prefetch={false} href="/photocards?need=image" className="font-semibold text-lilac-700 underline">
                  {m.pokedex.seeEmpty}
                </Link>
              </>
            ) : (
              m.pokedex.allFilled
            )}
          </p>
        </div>
        <div className="card p-5">
          <h2 className="mb-2 font-bold">{m.pokedex.ranking}</h2>
          <PokedexRanking ranking={ranking} />
          <p className="mt-3 border-t border-lilac-100 pt-2 text-[11px] leading-relaxed text-ink-soft">{m.pokedex.rankingNote}</p>
        </div>
      </section>

      <PhotocardBrowser
        sets={sets}
        sources={sources.map((s) => ({ key: s, name: sourceName(s, locale), category: pokedexCategoryOf(s) }))}
        members={memberList.map((x) => ({ slug: x.slug, name: x.name }))}
        total={catalog.length}
        missing={missingImages}
      />
    </>
  );
}
