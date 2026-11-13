import Link from "next/link";
import { currentNews } from "@/data/news";
import type { Locale } from "@/i18n/config";

/** 홈 맨 위 소식 띠 (data/news.ts) */
export default function NewsBanner({ locale, pinned = false }: { locale: Locale; pinned?: boolean }) {
  const items = currentNews().filter((n) => !!n.pin === pinned);
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      {items.map((n) => {
        const body = (
          <>
            <span className="text-2xl" aria-hidden>
              {n.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-extrabold sm:text-lg">{n.text[locale]}</span>
              {n.note && <span className="mt-0.5 block text-xs font-semibold opacity-85">{n.note[locale]}</span>}
            </span>
            {n.href && <span aria-hidden className="shrink-0 font-bold">→</span>}
          </>
        );
        const cls = "card flex items-center gap-3 border-amber-300 bg-gradient-to-r from-amber-100 via-blush-100 to-lilac-100 px-5 py-3.5 text-ink";
        return n.href ? (
          <Link prefetch={false} key={n.id} href={n.href} className={`btn ${cls}`}>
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
