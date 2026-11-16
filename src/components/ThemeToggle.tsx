"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

export const THEME_KEY = "rescene-theme";

/**
 * <head> 에 넣는 짧은 스크립트: 화면을 그리기 전에 다크/라이트를 정해서 번쩍임을 막음.
 * 직접 고른 값(localStorage)이 없으면 기기 설정(prefers-color-scheme)을 따름
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

/** 위쪽 줄의 🌙/☀️ 버튼. 누르면 바꾸고 이 브라우저에 기억 */
export default function ThemeToggle() {
  const { m } = useI18n();
  const [theme, setTheme] = useState<"dark" | "light" | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  // 불러오기 전에는 자리만 (서버 화면과 어긋나지 않게)
  if (!theme) return <span aria-hidden className="inline-block h-5 w-5" />;
  const label = theme === "dark" ? m.top.themeLight : m.top.themeDark;
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="flex h-5 w-5 items-center justify-center text-sm leading-none">
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
