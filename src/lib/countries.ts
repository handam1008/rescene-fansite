/**
 * 회원이 고르는 "내 나라" (닉네임 옆 국기). 고르지 않아도 됨.
 * 코드는 ISO 3166-1 두 글자. 이름은 브라우저·서버의 Intl.DisplayNames 로 화면 언어에 맞춰 만듦.
 * 목록에 없는 나라는 여기에 코드만 추가하면 됨 (DB 는 두 글자 대문자면 다 받음).
 */
export const COUNTRY_CODES = [
  "KR", "JP", "US", "CN", "TW", "HK", "MO", "TH", "VN", "PH", "ID", "MY", "SG", "MM", "KH", "MN", "IN",
  "AU", "NZ", "CA", "MX", "BR", "AR", "CL", "PE", "CO",
  "GB", "IE", "FR", "DE", "ES", "PT", "IT", "NL", "BE", "CH", "AT", "PL", "SE", "NO", "DK", "FI",
  "CZ", "HU", "RO", "GR", "TR", "RU", "UA", "KZ", "UZ",
  "SA", "AE", "QA", "IL", "EG", "MA", "ZA", "NG",
] as const;

export type CountryCode = (typeof COUNTRY_CODES)[number];

export const isCountryCode = (v: unknown): v is CountryCode =>
  typeof v === "string" && (COUNTRY_CODES as readonly string[]).includes(v);

/** "KR" → 🇰🇷 */
export function flagOf(code: string | null | undefined) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function countryName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** 고르기 목록: 한국·일본·미국을 맨 위에, 나머지는 화면 언어 이름순 */
export function countryOptions(locale: string) {
  const top = ["KR", "JP", "US"];
  const rest = COUNTRY_CODES.filter((c) => !top.includes(c))
    .map((c) => ({ code: c, name: countryName(c, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  return [...top.map((c) => ({ code: c, name: countryName(c, locale) })), ...rest];
}
