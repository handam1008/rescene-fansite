import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CardImage from "@/components/CardImage";
import PhotocardMine from "@/components/PhotocardMine";
import PokedexBackLink from "@/components/PokedexBackLink";
import { SupabaseNotice } from "@/components/ui";
import { pokedexMemberName } from "@/data/members";
import { cardLabel, cardSourceUrl, setInfo, setName, sourceName } from "@/data/pokedex-sets";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { getCatalog, getCatalogCard, getNicknames } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.pokedex.title };
}

/*
 * 카드 정보는 미리 만들어 두고(ISR) 1시간마다, 또는 운영자가 카드를 바꿀 때 바로 새로 만듦.
 * 예전엔 방문할 때마다 서버가 다시 그렸음(Vercel CPU, 2026-12-03). 내 인증 상태·폼은 PhotocardMine 이 브라우저에서 그림.
 */
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)
export async function generateStaticParams() {
  return [];
}

export default async function PhotocardPage({ params }: { params: Promise<{ id: string; locale: string }> }) {
  await setRequestLocale(params);
  if (!isSupabaseConfigured) return <SupabaseNotice />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const card = await getCatalogCard(id);
  if (!card) notFound();

  const [names, catalog] = await Promise.all([getNicknames([card.first_contributor, card.image_contributor]), getCatalog()]);
  const firstName = card.first_contributor ? names.get(card.first_contributor) : undefined;
  // 사진이 교체돼 지금 사진을 찍은 사람이 첫 제공자와 다를 때
  const photoName =
    card.image_path && card.image_contributor && card.image_contributor !== card.first_contributor
      ? names.get(card.image_contributor)
      : undefined;
  const { m, locale } = await getI18n();
  const memberName = pokedexMemberName(card.member, locale);
  const setDesc = setInfo(card.album, locale);
  const sourceUrl = cardSourceUrl(card);
  const siblings = catalog.filter((other) => other.album === card.album && other.member === card.member &&
    (other.source || "앨범") === (card.source || "앨범"));
  const compareText = {
    ko: { title: "같은 멤버·세트의 카드 비교", hint: "사진과 버전을 비교하고, 맞는 카드를 눌러 이동하세요. 사진이 없는 카드는 출처 자료로 확인해 주세요.", current: "현재 카드" },
    ja: { title: "同じメンバー・セットのカードを比較", hint: "写真とバージョンを比較し、該当するカードを選んでください。画像がないカードは出典資料で確認してください。", current: "現在のカード" },
    en: { title: "Compare cards from this member and set", hint: "Compare photos and versions, then open the matching card. Use source references for cards without images.", current: "Current card" },
  }[locale];

  return (
    <div className="space-y-5">
      <PokedexBackLink label={m.pokedex.back} />

      <div className="grid gap-6 sm:grid-cols-[minmax(0,280px)_1fr]">
        <div className="mx-auto w-full max-w-[280px]">
          <CardImage card={card} />
          {firstName && (
            <p className="mt-1.5 text-center text-xs text-lilac-700">
              {fmt(m.pokedex.firstBy, { name: firstName })}
            </p>
          )}
          {photoName && <p className="text-center text-xs text-ink-soft">{fmt(m.pokedex.photoBy, { name: photoName })}</p>}
        </div>

        <div>
          <p className="text-sm font-semibold text-lilac-700">
            {card.source && card.source !== "앨범" && <span className="mr-1.5 text-ink-soft">{sourceName(card.source, locale)} ·</span>}
            {setName(card.album, locale)}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">
            {memberName}
            {card.label && <span className="ml-2 text-lg font-semibold text-ink-soft">{cardLabel(card.label, locale)}</span>}
          </h1>

          {(setDesc || sourceUrl) && (
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              {setDesc?.how}
              {sourceUrl && (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-1.5 font-semibold text-lilac-700 underline hover:text-ink">
                  {m.pokedex.sourceSee}
                </a>
              )}
            </p>
          )}

          {siblings.length > 1 && (
            <details className="mt-4 border border-lilac-200 bg-surface p-3">
              <summary className="cursor-pointer text-sm font-semibold text-lilac-700">{compareText.title} ({siblings.length})</summary>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">{compareText.hint}</p>
              <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {siblings.map((other) => (
                  <li key={other.id}>
                    <Link href={`/photocards/${other.id}`} prefetch={false} aria-current={other.id === card.id ? "page" : undefined}
                      className={`block h-full border p-1.5 text-xs hover:bg-lilac-50 ${other.id === card.id ? "border-lilac-500 bg-lilac-50 ring-1 ring-lilac-500" : "border-lilac-200"}`}>
                      <CardImage card={other} />
                      <span className="mt-1 block break-words leading-relaxed">{other.label ? cardLabel(other.label, locale) : "—"}</span>
                      {other.id === card.id && <span className="mt-1 block font-semibold text-lilac-700">{compareText.current}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <PhotocardMine card={card} />
        </div>
      </div>
    </div>
  );
}
