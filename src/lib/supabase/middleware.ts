import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

/**
 * 로그인 세션 쿠키를 갱신합니다 (토큰이 곧 만료될 때만, 아래 needsRefresh).
 * rewriteTo 를 주면 그 경로(언어 경로 /ko/... 등)로 몰래 바꿔 보내면서 갱신해요.
 */
export async function updateSession(request: NextRequest, rewriteTo?: URL) {
  const pass = () => (rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request }));
  let response = pass();
  if (!isSupabaseConfigured || !needsRefresh(request)) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getUser() 호출이 만료된 토큰을 갱신합니다. 지우지 마세요.
  await supabase.auth.getUser();

  return response;
}

/** 로그인 쿠키(sb-…-auth-token, 길면 .0 .1 로 나뉨)에서 만료 시각(초). 못 읽으면 null */
function tokenExpiresAt(request: NextRequest): number | null | "none" {
  const parts = request.cookies
    .getAll()
    .filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (parts.length === 0) return "none";
  try {
    let raw = parts.map((c) => c.value).join("");
    if (raw.startsWith("base64-")) {
      const b64 = raw.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      raw = new TextDecoder().decode(Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)));
    }
    const exp = Number((JSON.parse(raw) as { expires_at?: number }).expires_at);
    return Number.isFinite(exp) ? exp : null;
  } catch {
    return null;
  }
}

/**
 * 세션 갱신(Supabase 에 묻기)이 필요한지. Vercel CPU 줄이려고 꼭 필요할 때만 (2026-11-22):
 * 로그인 안 했으면 안 함, 토큰이 10분 넘게 남았으면 안 함. 못 읽으면 안전하게 갱신
 */
function needsRefresh(request: NextRequest): boolean {
  const exp = tokenExpiresAt(request);
  if (exp === "none") return false;
  if (exp === null) return true;
  return exp - Date.now() / 1000 < 600;
}
