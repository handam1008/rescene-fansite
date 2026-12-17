import type { SupabaseClient } from "@supabase/supabase-js";
import { filesOnR2, isSafePath, type FileBucket } from "@/lib/files-config";
import { LONG_CACHE } from "@/lib/image";
import { r2Copy, r2Download, r2List, r2Remove, r2SignedUrl } from "@/lib/r2";

/*
 * 서버 액션·라우트에서 쓰는 파일 기능. R2 를 쓰면 R2, 아니면 예전처럼 Supabase Storage.
 * Supabase 쪽은 로그인한 사람의 클라이언트로 불러 저장소 보안 규칙(RLS)이 그대로 적용되고,
 * R2 쪽은 보안 규칙이 없으므로 owner 를 넘겨 "그 회원 폴더 안의 파일만" 지우게 막습니다.
 * (R2 로 옮긴 뒤에는 Supabase 원본을 건드리지 않음)
 */

/** owner 가 있으면 "<owner>/…" 경로만 지움. 관리자 작업은 owner 없이 부름 */
export async function removeFiles(supabase: SupabaseClient, bucket: FileBucket, paths: string[], owner?: string) {
  const safe = paths.filter((p) => isSafePath(p) && (!owner || p.startsWith(`${owner}/`)));
  if (safe.length === 0) return;
  if (filesOnR2) await r2Remove(bucket, safe);
  else await supabase.storage.from(bucket).remove(safe);
}

/** 회원 폴더 안의 모든 파일 경로 ("<회원 id>/<이름>") */
export async function listUserFiles(supabase: SupabaseClient, bucket: FileBucket, userId: string) {
  if (filesOnR2) return r2List(bucket, userId);
  const { data } = await supabase.storage.from(bucket).list(userId, { limit: 1000 });
  return (data ?? []).map((f) => `${userId}/${f.name}`);
}

export async function downloadFile(supabase: SupabaseClient, bucket: FileBucket, path: string) {
  if (filesOnR2) return r2Download(bucket, path);
  const { data } = await supabase.storage.from(bucket).download(path);
  return data;
}

/** 버킷 사이 복사. 성공하면 true */
export async function copyFile(supabase: SupabaseClient, from: FileBucket, fromPath: string, to: FileBucket, toPath: string) {
  if (filesOnR2) return r2Copy(from, fromPath, to, toPath, `public, max-age=${LONG_CACHE}, immutable`);
  const { error } = await supabase.storage.from(from).copy(fromPath, toPath, { destinationBucket: to });
  return !error;
}

/** 비공개 사진을 잠깐 볼 수 있는 주소들. 부르는 쪽에서 본인·관리자 확인을 끝낸 뒤 부를 것 */
export async function signedFileUrls(supabase: SupabaseClient, bucket: FileBucket, paths: string[], expiresIn = 600) {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  if (filesOnR2) {
    await Promise.all(paths.filter(isSafePath).map(async (p) => urls.set(p, await r2SignedUrl(bucket, p, expiresIn))));
    return urls;
  }
  const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, expiresIn);
  for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return urls;
}
