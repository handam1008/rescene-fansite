"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * 단골 회원에게만 보이는 감사 인사 (홈 맨 위).
 * 단골 = 최근 REGULAR_DAYS 일 중 REGULAR_NEED 일 이상 출석한 로그인 회원 (attendance, 본인 기록만 읽음).
 * 기준 숫자는 운영자가 정한 값이라 자유롭게 바꿔도 돼요. 홈은 미리 만들어 둔 화면이라 회원별 상태는 브라우저에서 확인하고,
 * 닫으면 그날은 다시 안 보임 (localStorage, 쓸 수 없는 환경이면 그냥 계속 보임)
 */
const REGULAR_DAYS = 14;
const REGULAR_NEED = 7;
const KEY = "rescene-regular-thanks";

const kstDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

export default function RegularThanks() {
  const { m } = useI18n();
  const a = m.attend;
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    async function check() {
      const today = kstDay(new Date());
      try {
        if (localStorage.getItem(KEY) === today) return;
      } catch {}
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const id = session?.user.id;
      if (!id) return;
      const since = kstDay(new Date(new Date(`${today}T00:00:00+09:00`).getTime() - (REGULAR_DAYS - 1) * 86_400_000));
      const { count } = await supabase.from("attendance").select("day", { count: "exact", head: true }).eq("user_id", id).gte("day", since);
      if (alive) setShow((count ?? 0) >= REGULAR_NEED);
    }
    void check();
    // 자동 출석이 끝나면 오늘 기록까지 넣어서 다시 확인
    const again = () => void check();
    window.addEventListener(CHECKED_IN_EVENT, again);
    return () => {
      alive = false;
      window.removeEventListener(CHECKED_IN_EVENT, again);
    };
  }, []);

  if (!show) return null;

  function close() {
    setShow(false);
    try {
      localStorage.setItem(KEY, kstDay(new Date()));
    } catch {}
  }

  return (
    <section
      aria-label={a.regularTitle}
      className="relative border border-lilac-300 bg-gradient-to-r from-blush-100 via-lilac-100 to-sky-dream-100 px-4 py-3.5 pr-10 sm:px-5"
    >
      <p className="inline-block border border-lilac-500 bg-surface/70 px-1.5 text-[10px] leading-4 font-bold tracking-wide text-lilac-700">{a.regularTag}</p>
      <p className="font-display mt-1.5 text-base font-bold break-words sm:text-lg">{a.regularTitle}</p>
      <p className="mt-0.5 text-sm text-ink-soft">{a.regularBody}</p>
      <button type="button" onClick={close} aria-label={a.regularClose} title={a.regularClose} className="absolute top-2 right-2 px-1.5 py-0.5 text-sm text-ink-soft hover:text-ink">
        ✕
      </button>
    </section>
  );
}
