import { CATALOG_BUCKET, POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, PROOF_BUCKET } from "@/lib/supabase/env";

/*
 * 파일 저장소 설정 (브라우저·서버 공용, 비밀값 없음).
 *
 * NEXT_PUBLIC_FILES_URL 이 있으면 Cloudflare R2 를 씀 (예: https://files.rescene-fans.site).
 * 없으면 지금처럼 Supabase Storage 를 씀 → 환경 변수를 넣기 전까지는 동작이 전혀 바뀌지 않음.
 *
 * R2 안의 객체 이름은 "<예전 버킷 이름>/<DB에 저장된 경로>" 입니다.
 *   공개 버킷(R2_PUBLIC_BUCKET): post-images/…, post-videos/…, pc-catalog/…
 *   비공개 버킷(R2_PRIVATE_BUCKET): pc-proofs/…
 * DB 에는 원래부터 경로만 저장돼 있어 주소를 바꾸는 DB 수정은 필요 없습니다.
 */
export const FILES_URL = (process.env.NEXT_PUBLIC_FILES_URL ?? "").replace(/\/+$/, "");
export const filesOnR2 = FILES_URL !== "";

export type FileBucket = typeof POST_IMAGE_BUCKET | typeof POST_VIDEO_BUCKET | typeof CATALOG_BUCKET | typeof PROOF_BUCKET;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MB = 1024 * 1024;

/**
 * 버킷마다 올릴 수 있는 형식·크기·권한. Supabase Storage 의 버킷 설정·보안 규칙과 똑같이 맞춤
 * (who: "owner" = 첫 폴더가 내 회원 id 일 때만, "admin" = 관리자만)
 */
export const BUCKET_RULES: Record<FileBucket, { types: string[]; maxBytes: number; who: "owner" | "admin"; isPublic: boolean; noBanned?: boolean }> = {
  [POST_IMAGE_BUCKET]: { types: [...IMAGE_TYPES, "image/gif"], maxBytes: 5 * MB, who: "owner", isPublic: true },
  [POST_VIDEO_BUCKET]: { types: ["video/mp4", "video/webm", "video/quicktime"], maxBytes: 10 * MB, who: "owner", isPublic: true, noBanned: true },
  [CATALOG_BUCKET]: { types: IMAGE_TYPES, maxBytes: 5 * MB, who: "admin", isPublic: true },
  [PROOF_BUCKET]: { types: IMAGE_TYPES, maxBytes: 5 * MB, who: "owner", isPublic: false },
};

export function isFileBucket(b: unknown): b is FileBucket {
  return typeof b === "string" && Object.prototype.hasOwnProperty.call(BUCKET_RULES, b);
}

/** 우리가 만드는 경로 모양만 허용: "<폴더>/<이름>.<확장자>" (상위 폴더 이동·이상한 글자 차단) */
export function isSafePath(path: unknown): path is string {
  return typeof path === "string" && path.length <= 200 && /^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+(\.[A-Za-z0-9]+)?$/.test(path);
}
