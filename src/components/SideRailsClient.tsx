"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { RailPost } from "@/app/api/rails/[locale]/route";
import { getMember, nameOf } from "@/data/members";
import type { ScheduleEvent } from "@/data/schedule";
import { useI18n } from "@/i18n/client";
import { fmt, INTL_LOCALE, type Locale } from "@/i18n/config";
import { eventTitle, getSchedule, kstDateKey } from "@/lib/schedule";
import { MoreLink } from "./ui";

/*
 * 넓은 PC 화면 양옆 사이드바의 바뀌는 부분 (인기글·다가오는 일정). 2026-12-16 서버 → 브라우저로 옮김.
 * 서버에서 그리면 모든 페이지가 이 내용 때문에 30분마다 다시 만들어져서(ISR 쓰기·CPU) 브라우저에서 채움.
 * 사이드바가 보이는 넓은 화면(1280px 이상)에서만 불러옴. 휴대폰은 아무것도 받지 않음.
 */

const WIDE = "(min-width: 1280px)";

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** 왼쪽: 이번 주 인기글 (/api/rails/{언어}, 1시간마다 만들어 둔 JSON) */
export function PopularRail() {
  const { m, locale } = useI18n();
  const wide = useWide();
  const [posts, setPosts] = useState<RailPost[] | null>(null);

  useEffect(() => {
    if (!wide || posts) return;
    let alive = true;
    fetch(`/api/rails/${locale}`)
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((d: { posts?: RailPost[] }) => alive && setPosts(d.posts ?? []))
      .catch(() => alive && setPosts([]));
    return () => {
      alive = false;
    };
  }, [wide, posts, locale]);

  if (!wide || posts === null) return null;
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold whitespace-nowrap">{m.home.popular}</h2>
        <MoreLink href="/board?tab=best">{m.home.more}</MoreLink>
      </div>
      {posts.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">
          {m.home.noPostsBefore}
          <Link prefetch={false} href="/board" className="font-semibold text-lilac-700 underline">
            {m.home.noPostsLink}
          </Link>
          {m.home.noPostsAfter}
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-lilac-100">
          {posts.map((post, i) => (
            <li key={post.id}>
              <Link prefetch={false} href={`/board/${post.id}`} className="flex items-start gap-2 py-2 hover:bg-lilac-50">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center text-xs font-bold ${
                    i < 3 ? "bg-lilac-500 text-white" : "bg-lilac-100 text-lilac-700"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-board block truncate text-sm">
                    {post.title}
                    {post.comments > 0 && <span className="ml-1 text-xs font-bold text-lilac-500">[{post.comments}]</span>}
                  </span>
                  <span className="block truncate text-[11px] text-ink-soft tabular-nums">
                    {post.nickname ?? m.home.unknownUser} · {fmt(m.home.views, { n: post.views })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function shortDate(iso: string, locale: Locale) {
  const p = new Intl.DateTimeFormat(INTL_LOCALE[locale], { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit", weekday: "short" })
    .formatToParts(new Date(iso))
    .reduce<Record<string, string>>((acc, x) => ({ ...acc, [x.type]: x.value }), {});
  return `${p.month}.${p.day} (${p.weekday})`;
}

/** 오른쪽: 다가오는 일정 4개. 일정은 코드(data/schedule.ts)에 있어서 서버에 묻지 않고 방문자 시각으로 바로 계산 */
export function ScheduleRail() {
  const { m, locale } = useI18n();
  const wide = useWide();
  const [events, setEvents] = useState<ScheduleEvent[] | null>(null);

  useEffect(() => {
    if (!wide) return;
    let alive = true;
    getSchedule().then(({ upcoming }) => {
      // 이미 시작한 일정(진행 중인 판매 기간 등)은 빼고, 오늘 이후에 시작하는 일정만
      const today = kstDateKey(new Date());
      if (alive) setEvents(upcoming.filter((e) => kstDateKey(e.date) >= today).slice(0, 4));
    });
    return () => {
      alive = false;
    };
  }, [wide]);

  if (!wide || events === null) return null;
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold whitespace-nowrap">{m.schedule.upcomingTitle}</h2>
        <MoreLink href="/schedule">{m.schedule.all}</MoreLink>
      </div>
      {events.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">{m.schedule.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-lilac-100">
          {events.map((e) => {
            const who = (e.members ?? []).flatMap((slug) => {
              const mem = getMember(slug);
              return mem ? [nameOf(mem, locale)] : [];
            });
            return (
              <li key={e.id}>
                <Link href="/schedule" className="block py-2 hover:bg-lilac-50">
                  <span className="flex justify-between gap-2 text-xs">
                    <span className="font-semibold text-lilac-700 tabular-nums">{shortDate(e.date, locale)}</span>
                    <span className="truncate text-ink-soft">{who.length ? who.join(", ") : m.schedule.group}</span>
                  </span>
                  <span className={`mt-0.5 line-clamp-2 block text-sm ${e.important ? "font-bold" : ""}`}>
                    {e.important && <span className="mr-0.5 text-amber-500">★</span>}
                    {eventTitle(e, locale)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
