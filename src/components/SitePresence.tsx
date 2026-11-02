"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { recordMemberVisit } from "@/lib/member-visit";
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
    // 페이지를 옮길 때마다 확인하지만 실제로는 회원마다 하루 한 번만 보냄 (로그인 직후도 잡힘)
    void recordMemberVisit();
  }, [pathname]);
  return null;
}
