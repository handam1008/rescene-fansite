import { NextResponse } from "next/server";
import { isLocale, LOCALES } from "@/i18n/config";
import { getPopularPosts } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { translateTitles } from "@/lib/translate";

/*
 * 넓은 PC 화면 왼쪽 사이드바의 "이번 주 인기글" (2026-12-16, Vercel Hobby 전환 대비).
 * 예전에는 레이아웃이 서버에서 인기글을 그려서, DB와 상관없는 노래·투표 페이지까지 30분마다 다시 만들어졌음.
 * 이제 이 JSON 하나만 언어별로 1시간마다 만들고, 사이드바는 브라우저가 이걸 받아서 그림 (components/SideRails.tsx).
 */
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export type RailPost = { id: number; title: string; comments: number; nickname: string | null; views: number };

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return NextResponse.json({ posts: [] }, { status: 404 });
  const posts = isSupabaseConfigured ? await getPopularPosts(5) : [];
  const titles = await translateTitles(posts, locale);
  const out: RailPost[] = posts.map((p) => ({
    id: p.id,
    title: titles.get(p.id) ?? p.title,
    comments: p.comments[0]?.count ?? 0,
    nickname: p.profiles?.nickname ?? null,
    views: p.view_count ?? 0,
  }));
  return NextResponse.json({ posts: out });
}
