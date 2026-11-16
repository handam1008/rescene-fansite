import ShareButtons from "@/components/ShareButtons";
import type { Metadata } from "next";
import Link from "next/link";
import ScheduleCalendar from "@/components/ScheduleCalendar";
import ScheduleList from "@/components/ScheduleList";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { getMonthSchedule, getSchedule, kstDateKey } from "@/lib/schedule";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.schedule.title };
}

export default async function SchedulePage({
  params,
  searchParams,
}: LocaleParams & {
  searchParams: Promise<{ month?: string; view?: string }>;
}) {
  await setRequestLocale(params);
  const { month: monthParam, view } = await searchParams;
  const { m } = await getI18n();
  const listView = view === "list";

  // ?month=2026-11 (없거나 잘못되면 이번 달, 한국 시간 기준)
  const [ty, tm] = kstDateKey(new Date()).split("-").map(Number);
  const match = /^(\d{4})-(\d{2})$/.exec(monthParam ?? "");
  const valid = match && Number(match[2]) >= 1 && Number(match[2]) <= 12;
  const year = valid ? Number(match[1]) : ty;
  const month = valid ? Number(match[2]) : tm;

  const href = (next: { month?: string | null; view?: string | null }) => {
    const q = new URLSearchParams();
    const mon = next.month === undefined ? monthParam : next.month;
    const v = next.view === undefined ? view : next.view;
    if (mon) q.set("month", mon);
    if (v === "list") q.set("view", "list");
    const qs = q.toString();
    return qs ? `/schedule?${qs}` : "/schedule";
  };

  return (
    <>
      <PageHeader eyebrow="Schedule" title={m.schedule.title} description={m.schedule.desc} />
      <div className="-mt-3 mb-5 flex flex-wrap items-center gap-2">
        <ShareButtons text={m.schedule.title + " · RESCENE"} />
        <Link href="/today" className="inline-flex items-center border border-lilac-500 bg-lilac-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-lilac-700">
          {m.today.homeLink}
        </Link>
      </div>

      {/* 멤버 개인 일정은 생일 정도라 멤버별로 나누지 않고 한 번에 보여줌 (멤버 페이지에서는 그 멤버 일정만) */}
      <div className="mb-5 flex justify-end">
        <div className="flex border border-lilac-500 text-sm font-semibold" role="tablist" aria-label={m.schedule.viewAria}>
          <Link href={href({ view: null })} aria-current={!listView ? "page" : undefined} className={`px-3 py-1 ${!listView ? "bg-lilac-500 text-white" : "bg-surface text-lilac-700"}`}>
            {m.schedule.calendar}
          </Link>
          <Link href={href({ view: "list" })} aria-current={listView ? "page" : undefined} className={`px-3 py-1 ${listView ? "bg-lilac-500 text-white" : "bg-surface text-lilac-700"}`}>
            {m.schedule.list}
          </Link>
        </div>
      </div>

      {listView ? (
        <ListView />
      ) : (
        <ScheduleCalendar
          year={year}
          month={month}
          events={await getMonthSchedule(year, month)}
          hrefFor={(y, mo) => href({ month: `${y}-${String(mo).padStart(2, "0")}` })}
        />
      )}
    </>
  );
}

async function ListView() {
  const [{ upcoming, past }, { m }] = await Promise.all([getSchedule(undefined, new Date(), true, 200), getI18n()]);
  return (
    <div className="space-y-6">
      <ScheduleList events={upcoming} />
      {past.length > 0 && (
        <details className="group">
          <summary className="btn inline-flex cursor-pointer list-none items-center gap-1 border border-lilac-300 bg-surface px-4 py-2 text-sm font-bold text-lilac-700">
            🕘 {m.schedule.pastToggle} ({past.length})<span className="transition group-open:rotate-180">▾</span>
          </summary>
          <div className="mt-3 opacity-80">
            <ScheduleList events={past} />
          </div>
        </details>
      )}
    </div>
  );
}
