"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * 로그인한 회원이 화면을 보고 있는 동안 2분 30초마다 "아직 보고 있어요" (0039 SQL).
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
  // 접속 중 판정은 3분 (0039). Supabase 로그 한도 때문에 2분 30초마다
  setInterval(() => {
    // 다른 탭에 가 있으면 보내지 않음 (돌아오면 아래에서 바로 보냄)
    if (document.visibilityState === "visible") void beat();
  }, 150_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void beat();
  });
}
