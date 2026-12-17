import type { NextConfig } from "next";

/** 모든 페이지에 붙는 보안 헤더 */
const securityHeaders = [
  // 다른 사이트가 이 사이트를 iframe에 넣어 클릭을 가로채는 공격(클릭재킹) 차단
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  // 브라우저가 파일 형식을 멋대로 추측하지 않게
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 외부 링크로 나갈 때 전체 주소 대신 도메인만 전달
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 쓰지 않는 기기 권한은 꺼둠 (위치는 생일카페 "가까운 순"에서만 이 사이트가 씀)
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  // 항상 HTTPS로만 접속 (Vercel 기본값과 같음)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// Cloudflare R2 파일 주소 (lib/files-config.ts). 넣었을 때만 이미지 최적화 허용 목록에 추가
const filesHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_FILES_URL ? new URL(process.env.NEXT_PUBLIC_FILES_URL).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Supabase 저장소 사진은 /_next/image 로 줄여서 보냄 (lib/storage-url.ts optimizedImage). 31일 캐시
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "srpmyhrbimcysypfkoeh.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(filesHost ? [{ protocol: "https" as const, hostname: filesHost, pathname: "/**" }] : []),
    ],
    minimumCacheTTL: 2678400,
    formats: ["image/webp"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
