"use client";

import { useEffect, useState } from "react";

/**
 * 게시판 목록의 "N"(24시간 안에 올라온 글). 이 브라우저에서 이미 열어 본 글이면 숨김.
 * 읽은 글 번호는 localStorage 에만 저장 (최근 300개).
 */
const KEY = "rescene-read-posts";
const MAX = 300;

export function readIds(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

/** 글을 열었을 때 부름 */
export function markPostRead(postId: number) {
  try {
    const ids = readIds().filter((n) => n !== postId);
    ids.push(postId);
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-MAX)));
  } catch {
    // 저장이 막힌 브라우저면 N 이 계속 보일 뿐
  }
}

export default function NewMark({ postId, label }: { postId: number; label: string }) {
  const [read, setRead] = useState(false);
  useEffect(() => setRead(readIds().includes(postId)), [postId]);
  if (read) return null;
  return (
    <span aria-label={label} className="shrink-0 bg-blush-400 px-1 text-[10px] leading-4 font-bold text-white">
      N
    </span>
  );
}
