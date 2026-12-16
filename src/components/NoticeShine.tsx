"use client";

import { useEffect, useState, type ReactNode } from "react";
import { readIds } from "./NewMark";

/**
 * 갤러리 목록의 "공지" 딱지. 이 브라우저에서 아직 안 읽은 공지면 반짝반짝 빛나고,
 * 읽고 돌아오면 한 번 반짝 터지면서 사라짐 (그 뒤로는 평범한 딱지).
 * 읽은 글은 NewMark 와 같은 localStorage 목록, 사라지는 연출을 본 공지는 따로 기록.
 */
const FADED_KEY = "rescene-notice-faded";

type State = "plain" | "shine" | "fade";

function fadedIds(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(FADED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

function markFaded(postId: number) {
  try {
    const ids = fadedIds().filter((n) => n !== postId);
    ids.push(postId);
    localStorage.setItem(FADED_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    // 저장이 막힌 브라우저면 사라지는 연출이 한 번 더 나올 뿐
  }
}

export default function NoticeShine({ postId, children }: { postId: number; children: ReactNode }) {
  const [state, setState] = useState<State>("plain");

  useEffect(() => {
    if (!readIds().includes(postId)) {
      setState("shine");
    } else if (!fadedIds().includes(postId)) {
      setState("fade");
      markFaded(postId);
      const t = setTimeout(() => setState("plain"), 900);
      return () => clearTimeout(t);
    }
  }, [postId]);

  return (
    <span className={`notice-shine notice-shine-${state} relative inline-flex shrink-0`}>
      {children}
      {state !== "plain" && (
        <>
          <span aria-hidden className="notice-spark notice-spark-1">✦</span>
          <span aria-hidden className="notice-spark notice-spark-2">✦</span>
          <span aria-hidden className="notice-spark notice-spark-3">✧</span>
        </>
      )}
    </span>
  );
}

/**
 * 안 읽은 공지의 제목: 금색으로 은은하게 빛남 (읽으면 평범하게). 2026-12-16 운영자 요청.
 * display: contents 라서 감싸도 목록 배치는 그대로
 */
export function NoticeTitleShine({ postId, children }: { postId: number; children: ReactNode }) {
  const [unread, setUnread] = useState(false);
  useEffect(() => {
    setUnread(!readIds().includes(postId));
  }, [postId]);
  return <span className={unread ? "notice-title-shine contents" : "contents"}>{children}</span>;
}
