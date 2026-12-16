import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * 로그인 상태(세션 쿠키 갱신)가 필요한 경로: 서버가 로그인 정보를 읽어 그리는 화면만.
 * 나머지는 세션을 건드리지 않아 가볍게 지나감.
 * 포카 도감·갤러리 글처럼 미리 만들어 두는(ISR) 화면은 내 상태를 브라우저가 따로 확인하고(lib/viewer.ts getSession 이 토큰도 갱신)
 * 서버는 로그인 정보를 쓰지 않아서 뺌 (2026-12-16, 방문마다 Supabase 로그인 확인 → Vercel CPU 절약)
 */
const SESSION_PATHS = ["/login", "/signup", "/auth", "/admin", "/account", "/notifications", "/forgot-password", "/board/new"];
const SESSION_PATTERNS = [/^\/board\/\d+\/edit$/, /^\/members\/[^/]+\/board$/];
const needsSession = (path: string) =>
  SESSION_PATHS.some((p) => path === p || path.startsWith(p + "/")) || SESSION_PATTERNS.some((r) => r.test(path));

/**
 * 언어: 한국어 주소는 그대로 두고(/songs) 쿠키(lang)를 보고 /ko/songs · /ja/songs 로 몰래 바꿔 보냄.
 * 언어별 페이지를 미리 만들어 둘 수 있어서(정적/ISR) 방문할 때마다 서버가 다시 그리지 않음.
 * /ja/songs · /en/songs 는 진짜 주소로 그대로 보여 줌 (구글이 일본어·영어판을 따로 검색에 올리게, 2026-11-22).
 *   이때 그 언어를 쿠키에도 저장해서, 사이트 안 링크(/votes 등)를 눌러도 같은 언어로 이어짐.
 * /ko/songs 는 /songs 로 보냄 (한국어 주소는 하나로)
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (first === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(first.length + 1) || "/";
    const res = NextResponse.redirect(url, 308);
    res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }

  if (isLocale(first)) {
    const rest = pathname.slice(first.length + 1) || "/";
    const res = needsSession(rest) ? await updateSession(request) : NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
      res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 31536000, sameSite: "lax" });
    }
    return res;
  }

  const c = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(c) ? c : DEFAULT_LOCALE;
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;

  if (needsSession(pathname)) return updateSession(request, url);
  return NextResponse.rewrite(url);
}

export const config = {
  // api·_next·파일(점 들어간 주소)·공유 이미지는 그대로
  matcher: ["/((?!api|_next|opengraph-image|.*\\..*).*)"],
};

