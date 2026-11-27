import Link from "next/link";
import { currentNews } from "@/data/news";
import BirthdayLettersBanner from "./BirthdayLettersBanner";
import type { Locale } from "@/i18n/config";

/** 홈 맨 위 소식 띠 (data/news.ts) */
export default function NewsBanner({ locale, pinned = false }: { locale: Locale; pinned?: boolean }) {
  const items = currentNews().filter((n) => !!n.pin === pinned);
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      {items.map((n) => {
        if (n.letters) return <BirthdayLettersBanner key={n.id} id={n.id} slug={n.letters} emoji={n.emoji} text={n.text[locale]} note={n.note?.[locale]} />;
        const body = (
          <>
            <span className="text-xl" aria-hidden>
              {n.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold sm:text-base">{n.text[locale]}</span>
              {n.note && <span className="mt-0.5 block text-xs text-ink-soft">{n.note[locale]}</span>}
            </span>
            {n.href && <span aria-hidden className="shrink-0 text-ink-soft">›</span>}
          </>
        );
        // 그라데이션 없이 흰 카드 + 왼쪽 색 띠 하나 (2026-11-25 운영자 요청: 덜 AI 같은 모양)
        const cls = "flex items-center gap-3 border border-lilac-200 border-l-4 border-l-lilac-500 bg-surface px-4 py-3 text-ink";
        return n.href ? (
          <Link prefetch={false} key={n.id} href={n.href} className={`${cls} transition-colors hover:bg-lilac-50`}>
            {body}
          </Link>
        ) : (
          <div key={n.id} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
