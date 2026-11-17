"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Fireworks } from "@/components/MilestoneCelebration";

/**
 * 회원 달성 축하 카드: 브라우저마다 한 번만 (닫거나 12초 뒤 사라짐), UNTIL 이 지나면 저절로 안 보임.
 * 미리 보기: 주소 뒤에 ?legend
 * 다음 축하 때는 ID·NAME·UNTIL 만 바꾸면 됨 (ID 가 바뀌면 다시 한 번 보임)
 */
const ID = "legend-2026-11-17";
const NAME = "미남정원이";
const UNTIL = "2026-11-21T00:00:00+09:00";
const KEY = `rescene-celebrate-${ID}`;

export default function LegendCelebration() {
  const { m } = useI18n();
  const [show, setShow] = useState(false);
  const [fx, setFx] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // 승급 연출 미리 보기(?levelup=)에 가려져서 못 보고 "봤음" 처리되지 않게
    if (q.has("levelup")) return;
    const preview = q.has("legend"); // ?legend 로 다시 보기 (저장 안 함)
    if (!preview) {
      if (Date.now() > new Date(UNTIL).getTime()) return;
      try {
        if (localStorage.getItem(KEY) === "1") return;
        localStorage.setItem(KEY, "1");
      } catch {
        return; // 저장이 안 되는 브라우저에서는 매번 뜨지 않게 아예 생략
      }
    }
    // 첫 화면이 그려진 뒤 살짝 늦게
    // 승급 연출이 먼저 뜨면 그 뒤에 가려지지 않게 조금 더 기다렸다가, 연출이 떠 있으면 닫힐 때까지 미룸
    let t2: ReturnType<typeof setTimeout> | undefined;
    const open = () => {
      if (document.querySelector("[data-levelup]")) {
        t1 = setTimeout(open, 1000);
        return;
      }
      setShow(true);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setFx(true);
      t2 = setTimeout(() => setShow(false), 12000);
    };
    let t1 = setTimeout(open, 2500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (typeof document === "undefined" || (!show && !fx)) return null;
  return createPortal(
    <>
      {fx && <Fireworks onDone={() => setFx(false)} />}
      {show && (
        <div
          role="status"
          className="animate-battle-pop fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-sm rounded-2xl bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] p-[2px] shadow-[0_8px_28px_rgba(141,106,224,0.45)] sm:bottom-6"
        >
          <div className="relative rounded-[14px] bg-surface px-4 py-3 pr-10 text-center">
            <p className="text-base font-extrabold text-lilac-700">{m.top.legendTitle}</p>
            <p className="mt-1 text-sm leading-snug text-ink">{fmt(m.top.legendBody, { name: NAME })}</p>
            <Link
              href="/attendance"
              onClick={() => setShow(false)}
              className="mt-2 inline-block rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-4 py-1.5 text-xs font-bold text-white"
            >
              {m.top.legendCta} 👑
            </Link>
            <button
              type="button"
              onClick={() => setShow(false)}
              aria-label={m.top.close}
              className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-ink-soft hover:bg-lilac-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
