import type { MetadataRoute } from "next";

/**
 * 홈 화면에 추가하면 앱처럼 열리게 (아이폰은 홈 화면에 추가해야 푸시 알림을 받을 수 있음)
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RESCENE 팬사이트",
    short_name: "리센느",
    description: "리센느(RESCENE) 비공식 팬사이트 · 오늘의 투표 · 컴백 일정 · 포카 도감",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f3ff",
    theme_color: "#9b84d9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
