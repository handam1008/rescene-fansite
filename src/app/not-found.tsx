import Link from "next/link";

/** 언어 경로 밖(예: 없는 /api 주소)의 404. 사이트 화면 안의 404는 [locale]/not-found 가 담당 */
export default function NotFound() {
  return (
    <html lang="ko">
      <body style={{ fontFamily: "sans-serif", padding: 40, textAlign: "center" }}>
        <p>404 · 페이지를 찾을 수 없어요</p>
        <Link href="/">홈으로</Link>
      </body>
    </html>
  );
}
