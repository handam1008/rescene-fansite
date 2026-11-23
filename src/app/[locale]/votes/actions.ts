"use server";

import { getVotes } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type VoteCheckResult = { ok: true; already: boolean; streak: number; gained: number } | { ok: false; error: "login" | "banned" | "fail" };

/** 오늘의 투표 체크 (0035 SQL). 지금 진행 중인 투표만 받음 */
export async function checkVote(voteId: string): Promise<VoteCheckResult> {
  const open = (await getVotes()).filter((v) => v.status === "ongoing").map((v) => v.id);
  if (!open.includes(voteId)) return { ok: false, error: "fail" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_vote", { p_vote: voteId });
  if (error) return { ok: false, error: error.message.includes("login") ? "login" : error.message.includes("banned") ? "banned" : "fail" };
  const r = (Array.isArray(data) ? data[0] : null) as { already: boolean; streak: number; gained: number } | null;
  if (!r) return { ok: false, error: "fail" };
  return { ok: true, already: r.already, streak: r.streak, gained: r.gained };
}

export type VoteUncheckResult = { ok: true; streak: number; lost: number } | { ok: false; error: "login" | "fail" };

/** 실수로 누른 오늘의 투표 체크 되돌리기 (0062 SQL). 오늘 체크만, 받은 경험치는 회수 */
export async function uncheckVote(voteId: string): Promise<VoteUncheckResult> {
  if (!/^[a-z0-9-]{1,60}$/.test(voteId)) return { ok: false, error: "fail" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("uncheck_vote", { p_vote: voteId });
  if (error) return { ok: false, error: error.message.includes("login") ? "login" : "fail" };
  const r = (Array.isArray(data) ? data[0] : null) as { streak: number; lost: number } | null;
  if (!r) return { ok: false, error: "fail" };
  return { ok: true, streak: r.streak, lost: r.lost };
}
