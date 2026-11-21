import { NextResponse } from "next/server";
import { getOfficialVideos } from "@/lib/youtube-feed";
import { ensureVideoPost } from "@/lib/video-posts";

/**
 * 홈 "최근 공식 영상"의 💬 댓글: 그 영상 갤러리 글로 이동 (없으면 이때 만듦).
 * 공식 채널 최신 목록에 있는 영상만 받음 (아무 영상이나 글을 만들 수 없게)
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const v = url.searchParams.get("v") ?? "";
  const back = NextResponse.redirect(new URL("/board?cat=clip", url), 303);
  if (!/^[\w-]{11}$/.test(v) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return back;
  const video = (await getOfficialVideos()).find((x) => x.id === v);
  if (!video) return back;
  const id = await ensureVideoPost(video);
  return id ? NextResponse.redirect(new URL(`/board/${id}`, url), 303) : back;
}
