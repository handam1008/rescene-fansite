"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { filesOnR2, type FileBucket } from "@/lib/files-config";

/*
 * 브라우저에서 쓰는 파일 올리기·지우기. R2 를 쓰면 /api/files 로 서명 주소를 받아 R2 에 바로 올리고,
 * 아니면 예전처럼 Supabase Storage 에 올립니다. 화면 코드는 어느 쪽인지 몰라도 됩니다.
 */

type UploadOptions = { contentType: string; cacheControl?: string };

async function api<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/files", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `files ${res.status}`);
  return data;
}

export function fileStore(supabase: SupabaseClient, bucket: FileBucket) {
  return {
    /** 실패하면 { error } (Supabase 의 upload 와 같은 모양) */
    async upload(path: string, file: Blob, opts: UploadOptions): Promise<{ error: Error | null }> {
      if (!filesOnR2) {
        const { error } = await supabase.storage.from(bucket).upload(path, file, opts);
        return { error: error ?? null };
      }
      try {
        const signed = await api<{ url: string; headers: Record<string, string> }>({
          action: "sign",
          bucket,
          path,
          contentType: opts.contentType,
          size: file.size,
          cacheControl: opts.cacheControl,
        });
        const res = await fetch(signed.url, { method: "PUT", headers: signed.headers, body: file });
        return { error: res.ok ? null : new Error(`upload ${res.status}`) };
      } catch (e) {
        return { error: e instanceof Error ? e : new Error(String(e)) };
      }
    },

    async remove(paths: string[]) {
      if (paths.length === 0) return;
      if (!filesOnR2) {
        await supabase.storage.from(bucket).remove(paths);
        return;
      }
      await api({ action: "delete", bucket, paths }).catch(() => {});
    },

    /** 비공개 사진을 잠깐 볼 수 있는 주소 (본인·관리자) */
    async signedUrl(path: string, expiresIn = 600): Promise<string | undefined> {
      if (!filesOnR2) {
        const { data } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
        return data?.signedUrl;
      }
      return api<{ url: string }>({ action: "view", bucket, path }).then((d) => d.url).catch(() => undefined);
    },
  };
}
