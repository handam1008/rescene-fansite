import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/** 검색 로봇 안내 (/robots.txt): 개인 화면·글쓰기 화면은 수집하지 말고, 사이트맵은 여기 있다고 알려줌 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // 일본어·영어 주소(/ja/…, /en/…)도 같은 규칙. 갤러리 검색 결과(?q=)는 끝없이 만들어질 수 있어 뺌
      disallow: ["", "/ja", "/en"].flatMap((l) =>
        ["/admin", "/account", "/me", "/notifications", "/auth/", "/board/new", "/board/*/edit"].map((p) => l + p),
      ).concat(["/*?q=", "/*&q="]),
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
