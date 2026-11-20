"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 일정 페이지 달 넘기기·달력/목록 전환을 화면 안에서 처리 (페이지를 미리 만들어 둘 수 있게).
 * 서버가 앞뒤 몇 달 치 달력과 목록을 모두 그려 두고(data-month / data-view), 여기서 주소(?month=·?view=)에 맞는 것만 보여 줌.
 * 달력 안의 "/schedule?month=…" 링크는 페이지를 다시 받지 않고 주소만 바꿈. 미리 그려 두지 않은 달은 가장 가까운 달로
 */
export default function ScheduleSwitcher({
  defaultMonth,
  months,
  labels,
  children,
}: {
  defaultMonth: string;
  months: string[];
  labels: { calendar: string; list: string; viewAria: string };
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ month: string; list: boolean }>({ month: defaultMonth, list: false });

  // 주소 → 보여 줄 달·보기
  const fromUrl = () => {
    const q = new URLSearchParams(window.location.search);
    const raw = q.get("month") ?? "";
    let month = /^\d{4}-\d{2}$/.test(raw) ? raw : defaultMonth;
    if (!months.includes(month)) month = month < months[0] ? months[0] : months[months.length - 1];
    return { month, list: q.get("view") === "list" };
  };

  useEffect(() => {
    setState(fromUrl());
    const onPop = () => setState(fromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만 (months·defaultMonth 는 페이지마다 고정)
  }, []);

  // 보이는 칸 바꾸기
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.querySelectorAll<HTMLElement>("[data-month]").forEach((s) => (s.hidden = state.list || s.dataset.month !== state.month));
    el.querySelectorAll<HTMLElement>("[data-view='list']").forEach((s) => (s.hidden = !state.list));
  }, [state]);

  function go(next: { month?: string; list?: boolean }) {
    const s = { month: next.month ?? state.month, list: next.list ?? state.list };
    const q = new URLSearchParams();
    if (s.month !== defaultMonth) q.set("month", s.month);
    if (s.list) q.set("view", "list");
    const qs = q.toString();
    window.history.pushState(null, "", qs ? `/schedule?${qs}` : "/schedule");
    setState(s);
  }

  // 달력의 이전·다음 달 링크를 가로챔
  function onClick(e: React.MouseEvent) {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href") ?? "";
    const m = /^\/schedule\?month=(\d{4}-\d{2})/.exec(href);
    if (!m || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const month = months.includes(m[1]) ? m[1] : m[1] < months[0] ? months[0] : months[months.length - 1];
    go({ month });
    box.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  const tab = (on: boolean) => `px-3 py-1 ${on ? "bg-lilac-500 text-white" : "bg-surface text-lilac-700"}`;
  return (
    <div ref={box} onClick={onClick} className="scroll-mt-32">
      <div className="mb-5 flex justify-end">
        <div className="flex border border-lilac-500 text-sm font-semibold" role="tablist" aria-label={labels.viewAria}>
          <button type="button" role="tab" aria-selected={!state.list} onClick={() => go({ list: false })} className={tab(!state.list)}>
            {labels.calendar}
          </button>
          <button type="button" role="tab" aria-selected={state.list} onClick={() => go({ list: true })} className={tab(state.list)}>
            {labels.list}
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
