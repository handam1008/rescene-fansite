import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { dictionaries } from "./messages";

/**
 * 언어 정하기
 * - 미들웨어가 쿠키(lang)를 보고 /songs → /ja/songs 처럼 [locale] 경로로 몰래 바꿔 보냄 (주소창은 그대로)
 * - 레이아웃·페이지·generateMetadata 가 setRequestLocale(params) 로 그 값을 알려주면, 쿠키를 안 읽어도 돼서
 *   페이지를 언어별로 미리 만들어 둘 수 있음(정적/ISR) → 서버 CPU 절약
 * - 알려주지 않은 곳에서 부르면 예전처럼 쿠키를 읽음 (그 페이지는 매번 새로 그려지지만 언어는 맞음)
 */
const requestLocale = cache(() => ({ value: undefined as Locale | undefined }));

export type LocaleParams = { params: Promise<{ locale: string }> };

/** 레이아웃·페이지·generateMetadata 맨 앞에서: await setRequestLocale(params) */
export async function setRequestLocale(params: Promise<{ locale: string }> | { locale: string }) {
  const { locale } = await params;
  // ko·ja·en 이 아닌 주소 조각(/ads.txt 같은 없는 파일 요청)은 여기서 바로 404: 안 그러면 쿠키를 읽다가 서버 오류(500)가 나서 함수가 한 번씩 헛돌았음 (2026-12-03)
  if (!isLocale(locale)) notFound();
  requestLocale().value = locale;
}

/** 서버 컴포넌트에서 지금 언어 */
export async function getLocale(): Promise<Locale> {
  const set = requestLocale().value;
  if (set) return set;
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

/** 서버 컴포넌트에서: const { m, locale } = await getI18n(); m.nav.home */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, m: dictionaries[locale] };
}
