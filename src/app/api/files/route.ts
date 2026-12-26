import { NextResponse } from "next/server";
import { BUCKET_RULES, filesOnR2, isFileBucket, isSafePath, type FileBucket } from "@/lib/files-config";
import { r2Remove, r2SignedUrl, r2UploadUrl } from "@/lib/r2";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

/*
 * R2 파일 창구 (브라우저용). Supabase Storage 의 보안 규칙을 그대로 옮겨 검사합니다.
 *   sign   : 업로드 주소 발급 (형식·크기·폴더 확인 뒤 5분짜리 서명 주소)
 *   delete : 파일 삭제 (내 폴더 또는 관리자)
 *   view   : 비공개 인증 사진 10분 보기 주소 (본인 또는 관리자)
 * R2 를 쓰지 않을 때(NEXT_PUBLIC_FILES_URL 없음)는 404.
 */

export const dynamic = "force-dynamic";

type Body = { action?: string; bucket?: unknown; path?: unknown; paths?: unknown; contentType?: unknown; size?: unknown; cacheControl?: unknown };

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!filesOnR2) return fail("off", 404);
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body || !isFileBucket(body.bucket)) return fail("bucket", 400);
  const bucket: FileBucket = body.bucket;
  const rule = BUCKET_RULES[bucket];

  const user = await getCurrentUser();
  if (!user) return fail("login", 401);
  // Supabase 규칙과 같음: 관리자 버킷은 관리자만, 나머지는 첫 폴더가 내 id 인 경로만 (관리자는 삭제·보기 모두 가능)
  const mine = (p: string) => p.startsWith(`${user.id}/`);
  // 관리자는 비공개 저장소의 inquiry/ 폴더(문의 답변 사진, 0076)에도 올릴 수 있음
  const adminFolder = (p: string) => bucket === PROOF_BUCKET && p.startsWith("inquiry/");
  const allowed = (p: string, write: boolean) =>
    isSafePath(p) && (rule.who === "admin" ? user.isAdmin : mine(p) || (user.isAdmin && (!write || adminFolder(p))));

  try {
    if (body.action === "sign") {
      const path = body.path;
      const contentType = String(body.contentType ?? "");
      const size = Number(body.size);
      if (typeof path !== "string" || !allowed(path, true)) return fail("forbidden", 403);
      if (rule.noBanned && user.bannedUntil) return fail("banned", 403);
      if (!rule.types.includes(contentType)) return fail("type", 400);
      if (!Number.isInteger(size) || size <= 0 || size > rule.maxBytes) return fail("size", 413);
      const cacheControl = typeof body.cacheControl === "string" && /^\d{1,9}$/.test(body.cacheControl)
        ? `public, max-age=${body.cacheControl}, immutable`
        : undefined;
      return NextResponse.json(await r2UploadUrl(bucket, path, contentType, size, cacheControl));
    }

    if (body.action === "delete") {
      const paths = Array.isArray(body.paths) ? body.paths.slice(0, 20) : [];
      // 회원은 자기 폴더 파일만(도감 버킷은 불가), 관리자는 전부
      const ok = paths.filter((p): p is string => typeof p === "string" && isSafePath(p) && (user.isAdmin || (rule.who === "owner" && mine(p))));
      if (ok.length) await r2Remove(bucket, ok);
      return NextResponse.json({ removed: ok.length });
    }

    if (body.action === "view") {
      const path = body.path;
      if (typeof path !== "string" || !allowed(path, false)) return fail("forbidden", 403);
      return NextResponse.json({ url: await r2SignedUrl(bucket, path, 600) });
    }
  } catch (e) {
    console.error("files api", e);
    return fail("r2", 502);
  }
  return fail("action", 400);
}
