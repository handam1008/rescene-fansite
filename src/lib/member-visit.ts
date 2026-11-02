"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * 회원 재방문 기록 (0030 SQL): 로그인한 회원이면 오늘(한국 시간) 왔다고 하루 한 번만 알림.
 * 같은 브라우저에서 오늘 이미 알렸으면 다시 보내지 않음 (회원 id·날짜로 기억)
 */
const KEY = "rescene-member-visit";

export async function recordMemberVisit() {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) return;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const mark = `${userId}:${today}`;
  try {
    if (localStorage.getItem(KEY) === mark) return;
  } catch {}
  const { error } = await supabase.rpc("record_member_visit");
  if (error) return;
  try {
    localStorage.setItem(KEY, mark);
  } catch {}
}
