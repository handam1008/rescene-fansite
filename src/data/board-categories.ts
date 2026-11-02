import type { Locale } from "@/i18n/config";

/**
 * 리마인 갤러리 카테고리 (0029 SQL 의 posts.category). key 를 바꾸면 SQL 의 check 도 같이 바꿔야 함.
 * gallery: 목록을 사진·영상 카드 격자로 보여줄 카테고리
 */
export const boardCategories = [
  { key: "post", emoji: "📝", gallery: false, label: { ko: "글", ja: "テキスト", en: "Posts" } },
  { key: "image", emoji: "🖼️", gallery: true, label: { ko: "그림", ja: "画像", en: "Pics" } },
  { key: "clip", emoji: "🎬", gallery: true, label: { ko: "클립", ja: "クリップ", en: "Clips" } },
  { key: "question", emoji: "❓", gallery: false, label: { ko: "질문", ja: "質問", en: "Q&A" } },
  { key: "creation", emoji: "✨", gallery: true, label: { ko: "창작", ja: "創作", en: "Creations" } },
] as const satisfies readonly { key: string; emoji: string; gallery: boolean; label: Record<Locale, string> }[];

export type BoardCategory = (typeof boardCategories)[number]["key"];

export function getCategory(key: string | null | undefined) {
  return boardCategories.find((c) => c.key === key);
}
