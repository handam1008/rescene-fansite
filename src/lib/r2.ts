import { BUCKET_RULES, type FileBucket } from "@/lib/files-config";
import { presignUrl, signedFetch, type R2Credentials } from "@/lib/r2-sign";
import { POST_IMAGE_BUCKET, PROOF_BUCKET } from "@/lib/supabase/env";

/*
 * Cloudflare R2 서버 기능 (업로드 주소 서명·삭제·목록·내려받기·복사).
 * 서버 전용: R2 비밀 키를 씁니다. 브라우저 코드에서 import 하지 마세요.
 *
 * 필요한 환경 변수 (값은 Vercel/Cloudflare 설정에만 넣고 코드·채팅에 적지 마세요)
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
 *   R2_PUBLIC_BUCKET (기본 rescene-files), R2_PRIVATE_BUCKET (기본 rescene-proofs)
 */

function credentials(): R2Credentials {
  // 붙여 넣을 때 섞인 앞뒤 공백 제거 (길이가 틀리면 R2 가 400 으로 거절함)
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey) throw new Error("R2 환경 변수가 없습니다");
  return { accountId, accessKeyId, secretAccessKey };
}

/** 예전 Supabase 버킷 이름 → R2 버킷 이름 */
function r2Bucket(bucket: FileBucket) {
  return BUCKET_RULES[bucket].isPublic
    ? process.env.R2_PUBLIC_BUCKET || "rescene-files"
    : process.env.R2_PRIVATE_BUCKET || "rescene-proofs";
}

const objectKey = (bucket: FileBucket, path: string) => `${bucket}/${path}`;
const UNSIGNED = { "x-amz-content-sha256": "UNSIGNED-PAYLOAD" };

/**
 * 브라우저가 바로 올릴 수 있는 5분짜리 업로드 주소.
 * 형식·크기·캐시 헤더를 서명에 넣어 브라우저가 다른 값으로 보내면 R2 가 거절합니다.
 */
export async function r2UploadUrl(bucket: FileBucket, path: string, contentType: string, size: number, cacheControl?: string) {
  const headers: Record<string, string> = { "content-type": contentType, "content-length": String(size) };
  if (cacheControl) headers["cache-control"] = cacheControl;
  const url = await presignUrl(credentials(), {
    method: "PUT",
    bucket: r2Bucket(bucket),
    key: objectKey(bucket, path),
    expiresIn: 300,
    query: UNSIGNED,
    headers,
  });
  // content-length 는 브라우저가 직접 붙이므로 보내라고 할 헤더에서 뺌
  const { "content-length": _len, ...send } = headers;
  void _len;
  return { url, headers: send };
}

/** 비공개 사진(인증 사진)을 잠깐 볼 수 있는 주소 */
export async function r2SignedUrl(bucket: FileBucket, path: string, expiresIn = 600) {
  return presignUrl(credentials(), { method: "GET", bucket: r2Bucket(bucket), key: objectKey(bucket, path), expiresIn, query: UNSIGNED });
}

export async function r2Remove(bucket: FileBucket, paths: string[]) {
  const cred = credentials();
  await Promise.all(
    paths.map(async (p) => {
      const res = await signedFetch(cred, { method: "DELETE", bucket: r2Bucket(bucket), key: objectKey(bucket, p) });
      if (!res.ok && res.status !== 404) console.error("r2 delete", res.status, bucket, p);
    }),
  );
}

/** R2 버킷 목록을 1000개씩 끝까지 읽으며 페이지(XML)마다 visit 호출. 목록 1번 = Class A 요청 1번 */
async function listPages(r2BucketName: string, prefix: string, visit: (xml: string) => void) {
  const cred = credentials();
  let token: string | undefined;
  do {
    const query: Record<string, string> = { "list-type": "2", "max-keys": "1000" };
    if (prefix) query.prefix = prefix;
    if (token) query["continuation-token"] = token;
    const res = await signedFetch(cred, { method: "GET", bucket: r2BucketName, query });
    if (!res.ok) throw new Error(`r2 list ${res.status}`);
    const xml = await res.text();
    visit(xml);
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? decodeXml(xml.match(/<NextContinuationToken>([^<]+)</)?.[1] ?? "") : undefined;
  } while (token);
}

/** 폴더(<회원 id>) 안의 파일 경로 목록. 반환 값은 DB 와 같은 "<폴더>/<이름>" 모양 */
export async function r2List(bucket: FileBucket, folder: string) {
  const out: string[] = [];
  await listPages(r2Bucket(bucket), `${bucket}/${folder}/`, (xml) => {
    for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) out.push(decodeXml(m[1]).slice(bucket.length + 1));
  });
  return out;
}

/** 공개·비공개 R2 버킷의 파일 수와 전체 크기(바이트). 사용량 점검 크론용 */
export async function r2StorageUsage() {
  const names = [...new Set([r2Bucket(POST_IMAGE_BUCKET), r2Bucket(PROOF_BUCKET)])];
  return Promise.all(
    names.map(async (name) => {
      let objects = 0;
      let bytes = 0;
      await listPages(name, "", (xml) => {
        for (const m of xml.matchAll(/<Size>(\d+)<\/Size>/g)) {
          objects++;
          bytes += Number(m[1]);
        }
      });
      return { name, objects, bytes };
    }),
  );
}

function decodeXml(s: string) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

export async function r2Download(bucket: FileBucket, path: string) {
  const res = await signedFetch(credentials(), { method: "GET", bucket: r2Bucket(bucket), key: objectKey(bucket, path) });
  if (!res.ok) return null;
  return new Blob([await res.arrayBuffer()], { type: res.headers.get("content-type") ?? "application/octet-stream" });
}

/** 다른 버킷으로 복사 (인증 사진의 공개용 사본 → 도감 이미지). 작은 사진이라 받아서 다시 올림 */
export async function r2Copy(from: FileBucket, fromPath: string, to: FileBucket, toPath: string, cacheControl?: string) {
  const file = await r2Download(from, fromPath);
  if (!file) return false;
  const body = new Uint8Array(await file.arrayBuffer());
  const headers: Record<string, string> = { "content-type": file.type };
  if (cacheControl) headers["cache-control"] = cacheControl;
  const res = await signedFetch(credentials(), { method: "PUT", bucket: r2Bucket(to), key: objectKey(to, toPath), headers, body });
  return res.ok;
}
