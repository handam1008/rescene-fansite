"use client";

import { usePathname as useNextPathname } from "next/navigation";
import { LOCALES } from "@/i18n/config";

const PREFIX = new RegExp(`^/(${LOCALES.join("|")})(?=/|$)`);

/**
 * 지금 주소 (언어 경로를 뗀 것).
 * 미리 만든 페이지는 서버에서 /ko/songs 로 그려지고 브라우저 주소는 /songs 라서,
 * next/navigation 의 usePathname 을 그대로 쓰면 화면이 어긋남(하이드레이션 오류) → 항상 이걸 쓰기
 */
export function usePathname(): string {
  const p = useNextPathname() ?? "/";
  return p.replace(PREFIX, "") || "/";
}
