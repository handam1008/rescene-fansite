import AttendanceWidget from "@/components/AttendanceWidget";
import { PopularRail, ScheduleRail } from "@/components/SideRailsClient";
import { supporters } from "@/data/supporters";
import { getI18n } from "@/i18n/server";

/*
 * 넓은 PC 화면(1280px 이상)에서만 보이는 양옆 사이드바. 스크롤해도 따라옴.
 * 인기글·다가오는 일정은 브라우저에서 채움 (SideRailsClient). 여기서 DB나 현재 시각을 쓰면
 * 레이아웃을 쓰는 모든 페이지가 그 주기로 다시 만들어지므로 서버 쪽은 고정된 내용만 둠 (2026-12-16)
 */

// 사이드바 자체를 sticky 로 (안쪽 상자에 주면 사이드바 높이만큼만 움직일 수 있어서 따라오지 않음)
const railClass = "hidden wide:sticky wide:top-24 wide:block";

// 채널이 있는 곳만 "고마운 분들"에 보여줌 (후원만 한 회원은 칭호만)
const channels = supporters.filter((s): s is typeof s & { url: string } => !!s.url);

export async function LeftRail() {
  const { m } = await getI18n();
  return (
    <aside className={railClass} aria-label={m.common.popularAria}>
      <PopularRail />
      {channels.length > 0 && (
        <section className="card mt-4 p-4">
          <h2 className="font-bold">{m.common.thanksTitle}</h2>
          <p className="mt-1 text-xs text-ink-soft">{m.common.thanksDesc}</p>
          <ul className="mt-2 divide-y divide-lilac-100">
            {channels.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 py-2 text-sm hover:bg-lilac-50">
                  <span className="font-semibold">▶ {s.name}</span>
                  <span className="text-xs text-ink-soft">YouTube ↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}

export async function RightRail() {
  const { m } = await getI18n();
  return (
    <aside className={railClass} aria-label={m.common.upcomingAria}>
      <ScheduleRail />
      {/* 출석 체크 + 경험치 TOP10 (좁은 화면에서는 홈 중간에 따로 나옴) */}
      <AttendanceWidget className="mt-4" />
    </aside>
  );
}
