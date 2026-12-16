import ShareButtons from "@/components/ShareButtons";
import type { Metadata } from "next";
import Link from "next/link";
import ScheduleCalendar from "@/components/ScheduleCalendar";
import ScheduleList from "@/components/ScheduleList";
import ScheduleSwitcher from "@/components/ScheduleSwitcher";
import { PageHeader } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { getMonthSchedule, getSchedule, kstDateKey } from "@/lib/schedule";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.schedule.title };
}

// 달력·목록은 코드에 있는 일정으로 그리니 방문마다 다시 그릴 필요 없음 (오늘 표시·지난 일정 흐림은 30분마다 갱신)
export const revalidate = 3600; // 최소 1시간 (2026-12-16 Vercel Hobby 대비)

/** 앞뒤로 미리 그려 두는 달 (그 밖의 달은 목록 보기에서) */
const MONTHS_BEFORE = 3;
const MONTHS_AFTER = 6;

export default async function SchedulePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();

  // 이번 달 (한국 시간 기준)
  const [ty, tm] = kstDateKey(new Date()).split("-").map(Number);
  const ym = (offset: number) => {
    const d = new Date(ty, tm - 1 + offset, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1, key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` };
  };
  const months = Array.from({ length: MONTHS_BEFORE + MONTHS_AFTER + 1 }, (_, i) => ym(i - MONTHS_BEFORE));
  const current = ym(0).key;
  const monthData = await Promise.all(months.map((mo) => getMonthSchedule(mo.year, mo.month)));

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
      <ScheduleSwitcher
        defaultMonth={current}
        months={months.map((mo) => mo.key)}
        labels={{ calendar: m.schedule.calendar, list: m.schedule.list, viewAria: m.schedule.viewAria }}
      >
        {months.map((mo, i) => (
          <div key={mo.key} data-month={mo.key} hidden={mo.key !== current}>
            <ScheduleCalendar
              year={mo.year}
              month={mo.month}
              events={monthData[i]}
              hrefFor={(y, mn) => `/schedule?month=${y}-${String(mn).padStart(2, "0")}`}
            />
          </div>
        ))}
        <div data-view="list" hidden>
          <ListView />
        </div>
      </ScheduleSwitcher>
    </>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/schedule 같은 언어 경로라서 직접 적어 줌 */
export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/schedule") };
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
