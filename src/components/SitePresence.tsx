"use client";

import Link from "next/link";
import { usePathname } from "@/lib/use-pathname";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { autoCheckIn, type AutoCheckIn } from "@/lib/member-visit";
import { startOnlineHeartbeat } from "@/lib/member-online";
import { startSessionTimer } from "@/lib/session-time";
import { trackPage } from "@/lib/site-presence";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * 모든 페이지: 지금 보고 있는 페이지 주소를 실시간 접속자 채널에 알리고, 세션 시간을 재고,
 * 로그인한 회원이면 하루 한 번 자동 출석 (출석되면 잠깐 알림)
 */
export default function SitePresence() {
  const pathname = usePathname();
  const { m } = useI18n();
  const [toast, setToast] = useState<AutoCheckIn>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    trackPage(pathname || "/");
    startSessionTimer();
    startOnlineHeartbeat();
    // 페이지를 옮길 때마다 확인하지만 실제로는 회원마다 하루 한 번만 보냄 (로그인 직후도 잡힘)
    void autoCheckIn().then((r) => r && setToast(r));
  }, [pathname]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;
  return (
    <Link
      href="/attendance"
      role="status"
      className="animate-battle-pop fixed inset-x-4 bottom-24 z-40 mx-auto max-w-sm border-2 border-lilac-500 bg-surface px-4 py-3 text-center text-sm font-bold text-lilac-700 shadow-lg sm:bottom-8"
    >
      {fmt(m.attend.autoToast, { n: toast.gained })}
      {toast.gained > 10 && <span className="block text-amber-600">{fmt(m.attend.bonus, { n: toast.streak })}</span>}
      <span className="block text-xs font-normal text-ink-soft">{fmt(m.attend.homeBannerDone, { n: toast.streak })}</span>
    </Link>
  );
}
