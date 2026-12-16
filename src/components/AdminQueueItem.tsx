"use client";

import { useState, type ReactNode } from "react";

/**
 * 운영자 확인 목록의 한 칸 (포카 인증·제보). data-done 이 붙은 폼(승인·반려)을 누르면
 * 서버 처리를 기다리지 않고 그 칸을 바로 숨김. 실패하면 오류 화면이 뜨고, 새로 고치면 다시 보임
 */
export default function AdminQueueItem({ className, children }: { className?: string; children: ReactNode }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <li
      className={className}
      onSubmitCapture={(e) => {
        if ((e.target as HTMLFormElement).dataset.done !== undefined) setDone(true);
      }}
    >
      {children}
    </li>
  );
}
