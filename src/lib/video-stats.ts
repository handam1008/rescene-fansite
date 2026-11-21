"use client";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** 공식영상 좋아요·소감 수 (0061 video_stats). 같은 화면에서 여러 번 불러도 1분에 한 번만 */
export type VideoStat = { likes: number; comments: number; liked: boolean };

const TTL = 60_000;
const cache = new Map<string, { at: number; promise: Promise<Record<string, VideoStat>> }>();

export function fetchVideoStats(ids: string[], fresh = false): Promise<Record<string, VideoStat>> {
  const key = ids.join(",");
  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit.promise;
  const promise = (async () => {
    if (!isSupabaseConfigured || ids.length === 0) return {};
    const { data } = await createClient().rpc("video_stats", { p_ids: ids });
    const out: Record<string, VideoStat> = {};
    for (const r of (data ?? []) as { video_id: string; likes: number; comments: number; liked: boolean }[]) {
      out[r.video_id] = { likes: r.likes, comments: r.comments, liked: r.liked };
    }
    return out;
  })().catch(() => ({}));
  cache.set(key, { at: Date.now(), promise });
  return promise;
}

export function forgetVideoStats() {
  cache.clear();
}
