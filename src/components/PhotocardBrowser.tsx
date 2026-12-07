"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import TitleChip, { ctVariant, pcVariant } from "@/components/TitleChip";
import { contributorTitleFor, nextTitle, titleFor, titleName } from "@/data/titles";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import { useViewer } from "@/lib/viewer";
import { pokedexCategories, type PokedexCategory } from "@/data/pokedex-sets";
import { clearPokedexReturn, readPokedexReturn, savePokedexReturn } from "@/lib/pokedex-return";
import type { CollectionEntry } from "@/types";
import { EmptyState } from "./ui";

/*
 * 포카 도감 카드 목록 (필터·내 수집 현황은 브라우저에서).
 * 페이지 자체는 미리 만들어 두고(ISR) 방문마다 서버가 다시 그리지 않게 해서 Vercel CPU 를 줄임 (2026-11-22).
 * 필터는 주소(?source= &member= &need=image)에도 남겨서 링크로 공유 가능
 */

export type PcCard = {
  id: number;
  member: string;
  source: string;
  hasImage: boolean;
  memberName: string;
  label: string;
  contributor?: string;
  /** 서버에서 그린 카드 이미지 (CardImage) */
  image: ReactNode;
};

export type PcSet = {
  album: string;
  source: string;
  title: string;
  sourceName: string;
  how?: string;
  note?: string;
  link?: string;
  cards: PcCard[];
};

type Filters = { cat: string; source: string; member: string; needImage: boolean };
type SourceTab = { key: string; name: string; category: PokedexCategory };

const CAT_LABEL = {
  album: "catAlbum",
  benefit: "catBenefit",
  fansign: "catFansign",
  seasons: "catSeasons",
  fanmeeting: "catFanmeeting",
  concert: "catConcert",
  md: "catMd",
  collab: "catCollab",
  fanclub: "catFanclub",
  etc: "catEtc",
} as const satisfies Record<PokedexCategory, string>;

const statusBadge: Record<CollectionEntry["status"], { label: "statusApproved" | "statusPending" | "statusRejected"; className: string }> = {
  approved: { label: "statusApproved", className: "bg-lilac-500 text-white" },
  pending: { label: "statusPending", className: "bg-sky-dream-200 text-sky-700" },
  rejected: { label: "statusRejected", className: "bg-blush-200 text-ink" },
};

function readFilters(sources: string[], members: string[]): Filters {
  try {
    const q = new URLSearchParams(window.location.search);
    const source = q.get("source") ?? "";
    const cat = q.get("cat") ?? "";
    const member = q.get("member") ?? "";
    return {
      cat: (pokedexCategories as readonly string[]).includes(cat) ? cat : "",
      source: sources.includes(source) ? source : "",
      member: members.includes(member) ? member : "",
      needImage: q.get("need") === "image",
    };
  } catch {
    return { cat: "", source: "", member: "", needImage: false };
  }
}

function writeFilters(f: Filters) {
  const q = new URLSearchParams();
  if (f.cat) q.set("cat", f.cat);
  if (f.source) q.set("source", f.source);
  if (f.member) q.set("member", f.member);
  if (f.needImage) q.set("need", "image");
  const qs = q.toString();
  try {
    window.history.replaceState(window.history.state, "", qs ? `/photocards?${qs}` : "/photocards");
  } catch {}
}

/** 지금 주소의 ?뒤 (서버에서는 빈 값). useSearchParams 는 미리 만든 페이지에서 Suspense 가 필요해서 대신 씀 */
function useSearchParamsString() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("popstate", cb);
      const id = setInterval(cb, 500);
      return () => {
        window.removeEventListener("popstate", cb);
        clearInterval(id);
      };
    },
    () => window.location.search,
    () => "",
  );
}

export default function PhotocardBrowser({
  sets,
  sources,
  members,
  total,
  missing,
}: {
  sets: PcSet[];
  sources: SourceTab[];
  members: { slug: string; name: string }[];
  total: number;
  missing: number;
}) {
  const { m, locale } = useI18n();
  const viewer = useViewer();
  const [filters, setFilters] = useState<Filters>({ cat: "", source: "", member: "", needImage: false });
  const [mine, setMine] = useState<Map<number, CollectionEntry>>(new Map());

  // 주소에 적힌 필터는 화면이 뜬 뒤에 적용 (미리 만든 페이지는 필터 없는 전체 목록).
  // 같은 페이지 안 링크(?need=image)로 주소만 바뀌어도 다시 읽음
  const search = useSearchParamsString();
  useEffect(() => {
    setFilters(readFilters(
      sources.map((s) => s.key),
      members.map((x) => x.slug),
    ));
  }, [sources, members, search]);

  // 카드 상세에서 돌아왔으면 보던 위치로 (필터가 적용돼 목록 길이가 맞춰진 다음 프레임에)
  useEffect(() => {
    const r = readPokedexReturn();
    if (!r || r.url !== window.location.pathname + window.location.search) return;
    // 아직 주소의 필터가 적용되기 전이면 (첫 렌더) 다음 번에
    const want = readFilters(sources.map((x) => x.key), members.map((x) => x.slug));
    if (want.cat !== filters.cat || want.source !== filters.source || want.member !== filters.member || want.needImage !== filters.needImage) return;
    clearPokedexReturn();
    // 이미지·내 수집 현황이 늦게 붙어 높이가 바뀔 수 있어 잠깐 동안 몇 번 맞춤
    const timers = [0, 150, 400, 800].map((ms) => setTimeout(() => window.scrollTo(0, r.y), ms));
    return () => timers.forEach(clearTimeout);
  }, [filters, sources, members]);

  useEffect(() => {
    if (!viewer) return;
    createClient()
      .from("photocard_collections")
      .select("*")
      .eq("user_id", viewer.id)
      .then(({ data }) => {
        const map = new Map<number, CollectionEntry>();
        for (const e of (data ?? []) as CollectionEntry[]) map.set(e.card_id, e);
        setMine(map);
      });
  }, [viewer]);

  const change = (next: Partial<Filters>) => {
    const f = { ...filters, ...next };
    setFilters(f);
    writeFilters(f);
  };

  const allCards = useMemo(() => sets.flatMap((s) => s.cards), [sets]);
  const catOf = useMemo(() => new Map(sources.map((x) => [x.key, x.category])), [sources]);
  const cats = pokedexCategories.filter((c) => sources.some((x) => x.category === c));
  const sourceTabs = filters.cat ? sources.filter((x) => x.category === filters.cat) : sources;
  const visible = sets
    .map((s) => ({
      ...s,
      cards: s.cards.filter(
        (c) => (!filters.cat || catOf.get(s.source) === filters.cat) && (!filters.source || s.source === filters.source) && (!filters.member || c.member === filters.member) && (!filters.needImage || !c.hasImage),
      ),
    }))
    .filter((s) => s.cards.length > 0);

  const approved = allCards.filter((c) => mine.get(c.id)?.status === "approved").length;
  const pendingCount = [...mine.values()].filter((e) => e.status === "pending").length;
  const completed = members.filter((mem) => {
    const theirs = allCards.filter((c) => c.member === mem.slug);
    return theirs.length > 0 && theirs.every((c) => mine.get(c.id)?.status === "approved");
  });
  const myContribution = viewer ? contributorTitleFor(viewer.contributorRank, viewer.contributedCount) : undefined;
  const title = viewer ? titleFor(viewer.collectedCount) : undefined;
  const next = viewer ? nextTitle(viewer.collectedCount) : undefined;

  const chip = (active: boolean) =>
    `block border px-3 py-1 text-sm ${active ? "border-lilac-500 bg-lilac-500 font-semibold text-white" : "border-lilac-200 bg-surface hover:bg-lilac-100"}`;

  return (
    <>
      {/* 내 수집 현황 */}
      <section className="card mb-6 p-4">
        {viewer === undefined ? (
          <div aria-hidden className="h-6" />
        ) : viewer ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="text-sm">
                <span className="text-ink-soft">{m.pokedex.myCollection} </span>
                <b className="tabular-nums">
                  {approved} / {total}
                </b>
                {pendingCount > 0 && <span className="ml-1.5 text-xs text-sky-700">{fmt(m.pokedex.pendingN, { n: pendingCount })}</span>}
              </p>
              <p className="text-sm">
                <span className="text-ink-soft">{m.pokedex.firstFilled} </span>
                <b className="tabular-nums">{fmt(m.pokedex.cards, { n: viewer.contributedCount })}</b>
                {viewer.contributorRank && <span className="ml-1 text-xs text-lilac-700">{fmt(m.pokedex.rankN, { n: viewer.contributorRank })}</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {myContribution && <TitleChip big label={titleName(myContribution, locale)} variant={ctVariant(viewer.contributorRank)} />}
              {title && <TitleChip big label={titleName(title, locale)} variant={pcVariant(title.min)} />}
              {completed.map((mem) => (
                <span key={mem.slug} className="border border-lilac-500 px-2 py-0.5 text-xs font-bold text-lilac-700">
                  {fmt(m.pokedex.complete, { name: mem.name })}
                </span>
              ))}
              {next && (
                <span className="text-xs text-ink-soft">
                  {fmt(m.pokedex.nextTitleBefore, { n: next.remaining })}
                  <b className="text-ink">{titleName(next.title, locale)}</b>
                  {m.pokedex.nextTitleAfter}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm">
            <Link href="/login?next=/photocards" className="font-semibold text-lilac-700 underline">
              {m.pokedex.login}
            </Link>
            {m.pokedex.loginAfter}
          </p>
        )}
        {viewer?.isAdmin && (
          <p className="mt-3 border-t border-lilac-100 pt-3 text-xs">
            {m.pokedex.adminMenu}{" "}
            <Link href="/admin" className="font-semibold text-lilac-700 underline">
              {m.pokedex.adminLink}
            </Link>
          </p>
        )}
      </section>

      {/* 큰 분류 (앨범 / 협업 / 특전 / 굿즈·기타). 고르면 아래 출처 탭이 그 분류 것만 */}
      <nav aria-label={m.pokedex.categoryFilter} className="no-scrollbar -mx-4 mb-2 overflow-x-auto px-4">
        <ul className="flex gap-1.5 whitespace-nowrap">
          {[{ key: "", name: m.pokedex.all }, ...cats.map((c) => ({ key: c, name: m.pokedex[CAT_LABEL[c]] }))].map((c) => (
            <li key={c.key || "all"}>
              <button type="button" onClick={() => change({ cat: c.key, source: "" })} aria-pressed={filters.cat === c.key} className={chip(filters.cat === c.key)}>
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* 출처 탭 (전체 / 앨범 / CU 리센느빵 / 할리스 …) */}
      <div className="mb-2 flex border-b-2 border-lilac-500">
        <div className="no-scrollbar flex overflow-x-auto">
          {[{ key: "", name: m.pokedex.all }, ...sourceTabs].map((t) => (
            <button
              key={t.key || "all"}
              type="button"
              onClick={() => change({ source: t.key })}
              aria-pressed={filters.source === t.key}
              className={`shrink-0 px-4 py-2 text-sm font-bold ${filters.source === t.key ? "bg-lilac-500 text-white" : "text-ink-soft hover:text-ink"}`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-6 space-y-2">
        <nav aria-label={m.pokedex.memberFilter} className="no-scrollbar -mx-4 overflow-x-auto px-4">
          <ul className="flex gap-1.5 whitespace-nowrap">
            {[{ slug: "", name: m.pokedex.allMembers }, ...members].map((f) => (
              <li key={f.slug || "all"}>
                <button type="button" onClick={() => change({ member: f.slug })} aria-pressed={filters.member === f.slug} className={chip(filters.member === f.slug)}>
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        {missing > 0 && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
            <button
              type="button"
              onClick={() => change({ needImage: !filters.needImage })}
              aria-pressed={filters.needImage}
              className={`border px-2.5 py-1 font-semibold ${
                filters.needImage ? "border-lilac-500 bg-lilac-500 text-white" : "border-lilac-500 bg-surface text-lilac-700 hover:bg-lilac-100"
              }`}
            >
              {fmt(m.pokedex.needImage, { n: missing })}
              {filters.needImage && " ✕"}
            </button>
            <span>{m.pokedex.needImageHint}</span>
          </p>
        )}
      </div>

      {total === 0 ? (
        <EmptyState>
          <p className="font-semibold text-ink">{m.pokedex.preparing}</p>
          <p className="mt-1">{m.pokedex.preparingDesc}</p>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState>{m.pokedex.noMatch}</EmptyState>
      ) : (
        <div className="space-y-10">
          {visible.map((set) => {
            const got = set.cards.filter((c) => mine.get(c.id)?.status === "approved").length;
            const setFilled = set.cards.filter((c) => c.hasImage).length;
            return (
              <section key={set.album}>
                <div className="mb-3 border-b-2 border-lilac-500 pb-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-bold">
                      {set.title}
                      {!filters.source && <span className="ml-2 text-xs font-semibold text-lilac-500">{set.sourceName}</span>}
                    </h2>
                    <span className="shrink-0 text-xs text-ink-soft tabular-nums">
                      {fmt(m.pokedex.setFilled, { a: setFilled, b: set.cards.length })}
                      {viewer && <span className="ml-2 text-lilac-700">{fmt(m.pokedex.setMine, { n: got })}</span>}
                    </span>
                  </div>
                  {(set.how || set.link) && (
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                      {set.how}
                      {set.note && <span className="block text-[11px] text-ink-soft/80">※ {set.note}</span>}
                      {set.link && (
                        <a href={set.link} target="_blank" rel="noopener noreferrer" className="ml-1.5 underline hover:text-ink">
                          {m.pokedex.source}
                        </a>
                      )}
                    </p>
                  )}
                </div>
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
                  {set.cards.map((card) => {
                    const entry = mine.get(card.id);
                    const badge = entry ? statusBadge[entry.status] : null;
                    return (
                      <li key={card.id}>
                        <Link href={`/photocards/${card.id}`} prefetch={false} onClick={savePokedexReturn} className="group block">
                          <div className="relative">
                            {card.image}
                            {badge && (
                              <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-bold ${badge.className}`}>{m.pokedex[badge.label]}</span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs font-semibold">{card.memberName}</p>
                          {card.label && <p className="mt-0.5 text-[11px] leading-relaxed break-keep text-ink-soft">{card.label}</p>}
                          {card.contributor && <p className="truncate text-[11px] text-lilac-700">📷 {card.contributor}</p>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
