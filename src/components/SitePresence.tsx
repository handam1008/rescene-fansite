"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { startSessionTimer } from "@/lib/session-time";
import { trackPage } from "@/lib/site-presence";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** 모든 페이지: 지금 보고 있는 페이지 주소를 실시간 접속자 채널에 알리고, 세션 시간을 잼 (화면에는 아무것도 안 그림) */
export default function SitePresence() {
  const pathname = usePathname();
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    trackPage(pathname || "/");
    startSessionTimer();
  }, [pathname]);
  return null;
}
