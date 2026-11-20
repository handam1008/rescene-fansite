import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { supabaseAnonKey, supabaseUrl } from "./env";
import { PROFILE_COLUMNS } from "@/lib/profile-columns";

/** 서버 컴포넌트·서버 액션·라우트 핸들러용 Supabase 클라이언트. 요청마다 새로 만들어야 합니다. */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없습니다. 세션 갱신은 middleware가 맡습니다.
        }
      },
    },
  });
}

/** 로그인한 사용자와 닉네임·관리자 여부·수집 개수. 로그인하지 않았으면 null */
export const getCurrentUser = cache(async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // 공개 프로필 칸 + 이용 제한 기간·사유를 본인용 함수 하나로 읽음 (0058). 함수가 없으면 예전처럼 두 번에 나눠 읽음
  type Me = Record<string, unknown> & { banned_until?: string | null; ban_reason?: string | null };
  let profile: Me | null = null;
  let ban: { banned_until: string | null; ban_reason: string | null } | null = null;
  const { data: one, error: oneError } = await supabase.rpc("my_profile");
  if (!oneError && one) {
    profile = one as Me;
    ban = { banned_until: profile.banned_until ?? null, ban_reason: profile.ban_reason ?? null };
  } else {
    const [{ data: p }, { data: bans }] = await Promise.all([
      supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle(),
      supabase.rpc("my_ban"),
    ]);
    profile = (p as Me | null) ?? null;
    ban = (Array.isArray(bans) ? bans[0] : null) as typeof ban;
  }

  return {
    id: user.id,
    email: user.email,
    nickname: (profile?.nickname as string | undefined) ?? "리마인",
    isAdmin: profile?.is_admin === true,
    collectedCount: (profile?.collected_count as number | undefined) ?? 0,
    contributedCount: (profile?.contributed_count as number | undefined) ?? 0,
    contributorRank: (profile?.contributor_rank as number | null | undefined) ?? null,
    /** 리마인 경험치 (0031) */
    exp: (profile?.exp as number | undefined) ?? 0,
    // 이용 제한 중이면 끝나는 때와 이유 (0010)
    bannedUntil:
      ban?.banned_until && new Date(ban.banned_until) > new Date() ? ban.banned_until : null,
    banReason: ban?.ban_reason ?? null,
  };
});
