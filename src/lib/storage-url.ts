import { CATALOG_BUCKET, POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, supabaseUrl } from "@/lib/supabase/env";
import { FILES_URL } from "@/lib/files-config";

/*
 * 공개 저장소 사진 주소. 서버·브라우저 어디서나 쓸 수 있게 lib/community.ts(서버 전용)와 분리했습니다.
 */

function publicUrl(bucket: string, path: string) {
  // R2 를 쓰면 "<파일 주소>/<버킷>/<경로>" (DB 의 경로는 그대로, 주소 앞부분만 바뀜)
  if (FILES_URL) return `${FILES_URL}/${bucket}/${path}`;
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}

export function postImageUrl(path: string) {
  return publicUrl(POST_IMAGE_BUCKET, path);
}

export function postVideoUrl(path: string) {
  return publicUrl(POST_VIDEO_BUCKET, path);
}

export function catalogImageUrl(path: string) {
  return publicUrl(CATALOG_BUCKET, path);
}

/**
 * Supabase 사진을 Vercel 이미지 최적화(/_next/image)로 줄여서 보냄.
 * 원본은 Vercel 이 한 번만 받아 31일 캐시 → Supabase 전송량(무료 5.5GB/월)을 크게 줄임.
 * w 는 next.config 의 기본 크기 중 하나여야 함 (256·384·640·828·1080 …)
 */
export function optimizedImage(url: string, w: 256 | 384 | 640 | 828 | 1080 = 640, q = 75) {
  return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=${q}`;
}
