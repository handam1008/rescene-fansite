"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * 브라우저에서 "지금 보는 사람" (로그인 여부·운영자·이용 제한).
 * 미리 만들어 두는(ISR) 페이지에서 사람마다 다른 버튼을 그릴 때 씀. 한 화면에서 여러 번 불러도 요청은 한 번
 */
export type Viewer = {
  id: string;
  isAdmin: boolean;
  bannedUntil: string | null;
  banReason: string | null;
  /** 포카 도감: 인증된 수집 장수, 처음 채운 장수, 기여 순위 */
  collectedCount: number;
  contributedCount: number;
  contributorRank: number | null;
};

let pending: Promise<Viewer | null> | null = null;

function loadViewer(): Promise<Viewer | null> {
  if (pending) return pending;
  pending = (async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const { data: p } = await supabase.rpc("my_profile");
    const me = (p ?? {}) as {
      is_admin?: boolean;
      banned_until?: string | null;
      ban_reason?: string | null;
      collected_count?: number;
      contributed_count?: number;
      contributor_rank?: number | null;
    };
    const banned = me.banned_until && new Date(me.banned_until) > new Date() ? me.banned_until : null;
    return {
      id: user.id,
      isAdmin: me.is_admin === true,
      bannedUntil: banned,
      banReason: banned ? (me.ban_reason ?? null) : null,
      collectedCount: me.collected_count ?? 0,
      contributedCount: me.contributed_count ?? 0,
      contributorRank: me.contributor_rank ?? null,
    };
  })().catch(() => null);
  return pending;
}

/** undefined: 아직 확인 중, null: 로그인 안 함 */
export function useViewer(): Viewer | null | undefined {
  const [v, setV] = useState<Viewer | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadViewer().then((r) => alive && setV(r));
    return () => {
      alive = false;
    };
  }, []);
  return v;
}
