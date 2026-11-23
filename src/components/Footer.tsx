import Link from "next/link";
import { getI18n } from "@/i18n/server";

export default async function Footer() {
  const { m } = await getI18n();
  return (
    <footer className="mt-16 border-t border-lilac-200 bg-surface">
      <div className="mx-auto max-w-5xl px-4 py-6 text-center text-xs leading-relaxed text-ink-soft">
        <p className="mb-3 font-bold text-lilac-700">
          {m.footer.album}{" "}
          <a href="https://search.shopping.naver.com/search/all?query=%EB%A6%AC%EC%84%BC%EB%8A%90%20PULSE%20%EC%95%A8%EB%B2%94" target="_blank" rel="noopener noreferrer" className="underline">
            {m.footer.albumLink}
          </a>
        </p>
        <p className="font-medium">{m.footer.unofficial}</p>
        <p className="mt-1">{m.footer.media}</p>
        <p className="mt-1">{m.footer.photos}</p>
        <p className="mt-2 space-x-3">
          <Link href="/privacy" className="font-semibold text-ink underline">
            {m.footer.privacy}
          </Link>
          <Link href="/board/rules" className="underline">
            {m.footer.rules}
          </Link>
          <Link href="/contact" className="underline">
            {m.footer.contact}
          </Link>
        </p>
        {/* 언어별 주소로 가는 진짜 링크: 구글이 /ja·/en 페이지를 찾아가게 (버튼 전환은 쿠키라 검색엔진이 못 따라감) */}
        <p className="mt-2 space-x-3" lang="und">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 언어 쿠키가 바뀌도록 새로 불러오기 */}
          <a href="/ko" hrefLang="ko" className="underline">한국어</a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/ja" hrefLang="ja" className="underline">日本語</a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/en" hrefLang="en" className="underline">English</a>
        </p>
      </div>
    </footer>
  );
}
