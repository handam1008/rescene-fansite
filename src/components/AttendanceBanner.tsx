"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * 홈 화면 출석 배너. 로그인한 회원은 오늘 출석했는지 확인해서 "완료 · n일 연속" 또는 "출석하기".
 * 비회원도 보이게 (누르면 출석 페이지 → 로그인 안내)
 */
export default function AttendanceBanner() {
  const { m } = useI18n();
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    let alive = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
      const { data } = await supabase.from("attendance").select("streak").eq("user_id", session.user.id).eq("day", today).maybeSingle();
      if (alive && data) setStreak(Number(data.streak) || 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!isSupabaseConfigured) return null;
  const done = streak !== null;
  return (
    <Link
      href="/attendance"
      className={`card btn flex items-center justify-between gap-3 px-5 py-3.5 text-sm font-bold ${
        done ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-lilac-300 bg-gradient-to-r from-lilac-100 to-blush-100 text-lilac-700"
      }`}
    >
      <span>{done ? fmt(m.attend.homeBannerDone, { n: streak }) : m.attend.homeBanner}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}
