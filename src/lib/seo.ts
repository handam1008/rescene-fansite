import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/server";

/**
 * 언어별 공개 주소: 한국어는 /songs 그대로, 일본어·영어는 /ja/songs · /en/songs.
 * 검색 로봇은 쿠키가 없어서 이렇게 언어가 붙은 주소가 있어야 일본어·영어판을 따로 검색에 올림
 */
export function localePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return `/${locale}${path === "/" ? "" : path}`;
}

/** 언어판 주소 모음 (hreflang). x-default 는 한국어판 */
export function languageAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of LOCALES) out[l] = localePath(path, l);
  out["x-default"] = path;
  return out;
}

/** generateMetadata 에서: alternates: await localeAlternates("/songs") — setRequestLocale 다음에 */
export async function localeAlternates(path: string) {
  const locale = await getLocale();
  return { canonical: localePath(path, locale), languages: languageAlternates(path) };
}
