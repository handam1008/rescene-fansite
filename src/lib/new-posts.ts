"use client";

import { usePathname } from "@/lib/use-pathname";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * 갤러리 새 글 수 (메뉴의 "갤러리" 옆 빨간 숫자).
 * 이 기기에서 갤러리를 마지막으로 본 뒤 올라온 글 수. 처음 온 사람은 최근 24시간 글 수.
 * 갤러리(/board…)에 들어가면 0으로. 기록은 이 브라우저(localStorage)에만 둠.
 */
const KEY = "rescene-board-seen";
const DAY = 86_400_000;
/** 위 메뉴·아래 메뉴가 같이 불러도 DB 조회는 한 번만 (1분 동안 재사용) */
let cache: { since: string; at: number; count: Promise<number> } | null = null;

function readSeen() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function markSeen() {
  try {
    localStorage.setItem(KEY, new Date().toISOString());
  } catch {
    // 저장이 막힌 브라우저면 그냥 넘어감
  }
  cache = null;
}

const COUNT_KEY = "rescene-new-post-count";

function countSince(since: string) {
  if (cache && cache.since === since && Date.now() - cache.at < 5 * 60_000) return cache.count; // 페이지를 옮겨도 5분 동안은 다시 안 물어봄
  // 페이지를 새로 열어도 5분 동안은 브라우저에 기억해 둔 숫자를 씀
  try {
    const saved = JSON.parse(sessionStorage.getItem(COUNT_KEY) ?? "null");
    if (saved && saved.since === since && Date.now() - saved.at < 5 * 60_000) {
      cache = { since, at: saved.at, count: Promise.resolve(saved.n as number) };
      return cache.count;
    }
  } catch {}
  const count = (async () => {
    const { count: n, error } = await createClient()
      .from("posts")
      .select("id", { count: "exact", head: true })
      .gt("created_at", since);
    const v = error ? 0 : (n ?? 0);
    try {
      sessionStorage.setItem(COUNT_KEY, JSON.stringify({ since, at: Date.now(), n: v }));
    } catch {}
    return v;
  })();
  cache = { since, at: Date.now(), count };
  return count;
}

export function useNewPostCount() {
  const pathname = usePathname();
  const onBoard = pathname.startsWith("/board");
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (onBoard) {
      markSeen();
      setCount(0);
      return;
    }
    let alive = true;
    const load = () => {
      // 처음 온 사람: 최근 24시간 (분 단위로 맞춰서 위·아래 메뉴가 같은 조회를 함께 씀)
      const since = readSeen() ?? new Date(Math.floor((Date.now() - DAY) / 60_000) * 60_000).toISOString();
      countSince(since).then((n) => alive && setCount(n));
    };
    load();
    const timer = setInterval(() => document.visibilityState === "visible" && load(), 10 * 60_000);
    const onFocus = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [onBoard, pathname]);

  return count;
}

/** 빨간 숫자 뱃지 (99 넘으면 99+) */
export function newBadgeText(n: number) {
  return n > 99 ? "99+" : String(n);
}
