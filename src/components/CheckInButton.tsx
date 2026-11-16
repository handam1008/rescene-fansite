"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { checkIn, type CheckInState } from "@/app/[locale]/attendance/actions";
import { useI18n } from "@/i18n/client";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { sfx } from "@/lib/sfx";

/** 출석하기 버튼 (오늘 이미 했으면 완료 표시) */
export default function CheckInButton({ done }: { done: boolean }) {
  const { m } = useI18n();
  const [state, action, pending] = useActionState<CheckInState, FormData>(async () => {
    const r = await checkIn();
    if (r?.ok && !r.already) {
      try {
        if (r.bonus) sfx.win();
        else sfx.correct();
      } catch {}
    }
    return r;
  }, undefined);

  // 자동 출석이 이 화면을 연 뒤에 끝나면 새로고침해서 "출석 완료"·경험치 반영
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener(CHECKED_IN_EVENT, refresh);
    return () => window.removeEventListener(CHECKED_IN_EVENT, refresh);
  }, [router]);

  return (
    <div className="text-center">
      {done && !state ? (
        <p className="inline-block border-2 border-emerald-400 bg-emerald-50 px-6 py-3 text-lg font-extrabold text-emerald-700">✅ {m.attend.done}</p>
      ) : (
        <form action={action}>
          <button
            type="submit"
            disabled={pending || Boolean(state?.ok)}
            className="btn border-2 border-lilac-500 bg-lilac-500 px-8 py-3 text-lg font-extrabold text-white hover:bg-lilac-700 disabled:opacity-60"
          >
            {state?.ok ? `✅ ${m.attend.done}` : pending ? m.attend.checking : m.attend.checkIn}
          </button>
        </form>
      )}
      <div role="status" className="mt-2 min-h-6 text-sm font-bold">
        {state?.message && <p className="animate-battle-pop text-lilac-700">{state.message}</p>}
        {state?.bonus && <p className="animate-battle-pop text-amber-600">{state.bonus}</p>}
        {state?.error && <p className="text-red-600">{state.error}</p>}
      </div>
    </div>
  );
}
