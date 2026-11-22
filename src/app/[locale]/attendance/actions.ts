"use server";

import { revalidateLocalized } from "@/lib/revalidate";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";

export type CheckInState = { ok?: boolean; already?: boolean; message?: string; bonus?: string; error?: string } | undefined;

/** 출석하기 (0031 SQL 의 check_in). 경험치는 DB 가 계산 */
export async function checkIn(): Promise<CheckInState> {
  const { m } = await getI18n();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in");
  if (error) return { error: error.message.includes("banned") ? m.attend.banned : m.attend.error };
  const r = (Array.isArray(data) ? data[0] : null) as { already: boolean; streak: number; gained: number } | null;
  if (!r) return { error: m.attend.error };
  // 홈 출석 위젯은 브라우저에서 불러오니 홈은 다시 만들 필요 없음 (Vercel CPU)
  revalidateLocalized("/attendance");
  if (r.already) return { ok: true, already: true, message: m.attend.already };
  return {
    ok: true,
    message: fmt(m.attend.gained, { n: r.gained }),
    bonus: r.gained > 10 ? fmt(m.attend.bonus, { n: r.streak }) : undefined,
  };
}
