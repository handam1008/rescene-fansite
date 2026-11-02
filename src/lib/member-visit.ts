"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * 자동 출석 (0031 SQL 의 check_in, 재방문 기록 0030 도 같이 됨).
 * 로그인한 회원이 사이트에 들어오면 하루 한 번 저절로 출석. 같은 브라우저에서 오늘 이미 했으면 다시 보내지 않음.
 * 이용 제한 중이라 출석이 안 되면 방문 기록만 남김
 */
const KEY = "rescene-member-visit";
export const CHECKED_IN_EVENT = "rescene-checked-in";

export type AutoCheckIn = { streak: number; gained: number } | null;

export async function autoCheckIn(): Promise<AutoCheckIn> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const mark = `${userId}:${today}`;
  try {
    if (localStorage.getItem(KEY) === mark) return null;
  } catch {}
  const { data, error } = await supabase.rpc("check_in");
  if (error) {
    const { error: visitError } = await supabase.rpc("record_member_visit");
    if (!visitError) remember(mark);
    return null;
  }
  remember(mark);
  const r = (Array.isArray(data) ? data[0] : null) as { already: boolean; streak: number; gained: number } | null;
  if (!r || r.already) return null;
  window.dispatchEvent(new Event(CHECKED_IN_EVENT));
  return { streak: r.streak, gained: r.gained };
}

function remember(mark: string) {
  try {
    localStorage.setItem(KEY, mark);
  } catch {}
}
