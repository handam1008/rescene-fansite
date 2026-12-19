"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { EVENT_WINNERS } from "@/data/event-winners";
import { useViewer } from "@/lib/viewer";

const T: Record<Locale, { title: string; body: string; fields: string; deadline: string; yield: string; go: string; later: string }> = {
  ko: {
    title: "🎉 앨범 이벤트에 당첨되셨어요!",
    body: "축하드려요! 리센느 PULSE 앨범을 보내 드릴게요. 문의하기로 아래 정보를 꼭 적어 보내 주세요.",
    fields: "받는 분 이름 · 연락처 · 주소(우편번호 포함)",
    deadline: "12/22(화) 밤 12시까지 문의가 없으면 다음 순번 회원에게 당첨이 넘어가요.",
    yield: "이미 앨범을 갖고 계시다면 양보도 가능해요! 문의로 알려 주세요.",
    go: "문의하러 가기",
    later: "나중에",
  },
  ja: {
    title: "🎉 アルバムイベントに当選しました！",
    body: "おめでとうございます！RESCENE『PULSE』アルバムをお送りします。お問い合わせから下記の情報を必ずお送りください。",
    fields: "受取人のお名前・連絡先・住所（郵便番号を含む）",
    deadline: "12/22（火）24時（韓国時間）までにお問い合わせがない場合、次の順番の方に当選が移ります。",
    yield: "すでにアルバムをお持ちの方は、譲ることもできます！お問い合わせでお知らせください。",
    go: "お問い合わせへ",
    later: "あとで",
  },
  en: {
    title: "🎉 You won the album event!",
    body: "Congratulations! We'll send you RESCENE's 'PULSE' album. Please send us the details below through the contact page.",
    fields: "Recipient's name · Phone number · Address (with postal code)",
    deadline: "If we don't hear from you by midnight Dec 22 (KST), the prize passes to the next person in line.",
    yield: "Already have the album? You can pass it on to the next person! Just let us know.",
    go: "Go to contact",
    later: "Later",
  },
};

/** 당첨자가 사이트에 들어오면 뜨는 안내 (운영자에게도 같은 화면이 뜸: 확인용). '나중에'는 이 탭에서만 닫고, 다음 접속 때 다시 뜸 */
export default function EventWinnerPopup() {
  const viewer = useViewer();
  const { locale } = useI18n();
  const [closed, setClosed] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    try {
      if (sessionStorage.getItem(`winner-${EVENT_WINNERS.id}`)) setClosed(true);
    } catch {}
  }, []);
  if (!viewer || closed || !now || now > Date.parse(EVENT_WINNERS.deadline) || !(EVENT_WINNERS.active.includes(viewer.id) || viewer.isAdmin)) return null;
  const t = T[locale];
  const close = () => {
    setClosed(true);
    try {
      sessionStorage.setItem(`winner-${EVENT_WINNERS.id}`, "1");
    } catch {}
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={t.title} className="fixed inset-0 z-[66] flex items-end justify-center bg-ink/40 p-3 sm:items-center">
      <div className="w-full max-w-md space-y-3 border border-lilac-300 bg-surface p-5 text-ink shadow-xl">
        <h2 className="text-lg font-bold">{t.title}</h2>
        <p className="text-sm">{t.body}</p>
        <p className="border border-lilac-200 bg-lilac-50 px-3 py-2 text-sm font-semibold dark:bg-transparent">{t.fields}</p>
        <p className="text-sm">{t.deadline}</p>
        <p className="text-sm font-bold text-red-600 dark:text-red-400">{t.yield}</p>
        <div className="flex gap-2 pt-1">
          <Link href="/contact" onClick={close} className="flex-1 border border-lilac-500 bg-lilac-500 px-4 py-2 text-center font-bold text-white">
            {t.go}
          </Link>
          <button type="button" onClick={close} className="border border-lilac-200 px-4 py-2 text-sm">
            {t.later}
          </button>
        </div>
      </div>
    </div>
  );
}
