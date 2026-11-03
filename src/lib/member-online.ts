"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * 로그인한 회원이 화면을 보고 있는 동안 1분마다 "아직 보고 있어요" (0039 SQL).
 * 운영자 통계에 "지금 접속 중인 회원·접속 시간"으로 보임. 비회원은 아무것도 안 보냄
 */
let started = false;

async function beat() {
  if (document.visibilityState !== "visible") return;
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;
  await supabase.rpc("touch_online");
}

export function startOnlineHeartbeat() {
  if (started || typeof document === "undefined") return;
  started = true;
  void beat();
  setInterval(() => void beat(), 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void beat();
  });
}
