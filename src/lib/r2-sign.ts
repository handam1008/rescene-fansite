/*
 * Cloudflare R2(S3 호환) 요청 서명 (AWS Signature V4).
 * 외부 라이브러리 없이 Web Crypto 만 써서 Node(Vercel)와 Cloudflare Workers 양쪽에서 그대로 동작합니다.
 * 서버 전용: 비밀 키를 받으므로 브라우저 코드에서 import 하지 마세요.
 */

export type R2Credentials = { accountId: string; accessKeyId: string; secretAccessKey: string };

const enc = new TextEncoder();

function hex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(data: string | Uint8Array | ArrayBuffer) {
  const bytes = typeof data === "string" ? enc.encode(data) : data;
  return hex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

async function hmac(key: ArrayBuffer | Uint8Array, data: string) {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(data));
}

/** RFC 3986 인코딩 (S3 규칙: 영문·숫자·-._~ 만 그대로) */
function rfc3986(s: string) {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** 객체 키의 경로 인코딩. "/" 는 그대로 둠 */
export function encodeKey(key: string) {
  return key.split("/").map(rfc3986).join("/");
}

function amzDate(now: Date) {
  const iso = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return { amz: iso, day: iso.slice(0, 8) };
}

function canonicalQuery(params: Record<string, string>) {
  return Object.keys(params)
    .sort()
    .map((k) => `${rfc3986(k)}=${rfc3986(params[k])}`)
    .join("&");
}

async function signingKey(secret: string, day: string) {
  const kDate = await hmac(enc.encode(`AWS4${secret}`), day);
  const kRegion = await hmac(kDate, "auto");
  const kService = await hmac(kRegion, "s3");
  return hmac(kService, "aws4_request");
}

type SignInput = {
  method: string;
  bucket: string;
  key?: string;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  now?: Date;
};

function target(cred: R2Credentials, bucket: string, key?: string) {
  const host = `${cred.accountId}.r2.cloudflarestorage.com`;
  const path = `/${bucket}${key ? `/${encodeKey(key)}` : ""}`;
  return { host, path };
}

async function stringToSign(cred: R2Credentials, day: string, amz: string, canonical: string) {
  const scope = `${day}/auto/s3/aws4_request`;
  const sts = `AWS4-HMAC-SHA256\n${amz}\n${scope}\n${await sha256Hex(canonical)}`;
  const sig = hex(await hmac(await signingKey(cred.secretAccessKey, day), sts));
  return { scope, sig };
}

function canonicalHeaders(headers: Record<string, string>) {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
  const names = Object.keys(lower).sort();
  return { text: names.map((n) => `${n}:${lower[n]}\n`).join(""), signed: names.join(";") };
}

/**
 * 미리 서명된 주소 (브라우저가 서버를 거치지 않고 바로 올리거나 받을 때).
 * headers 에 넣은 헤더(Content-Type·Content-Length 등)는 서명에 포함되어 브라우저가 똑같이 보내야만 통과합니다.
 */
export async function presignUrl(cred: R2Credentials, input: SignInput & { expiresIn: number }) {
  const { amz, day } = amzDate(input.now ?? new Date());
  const { host, path } = target(cred, input.bucket, input.key);
  const ch = canonicalHeaders({ host, ...(input.headers ?? {}) });
  const query: Record<string, string> = {
    ...(input.query ?? {}),
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${cred.accessKeyId}/${day}/auto/s3/aws4_request`,
    "X-Amz-Date": amz,
    "X-Amz-Expires": String(input.expiresIn),
    "X-Amz-SignedHeaders": ch.signed,
  };
  const canonical = [input.method, path, canonicalQuery(query), ch.text, ch.signed, "UNSIGNED-PAYLOAD"].join("\n");
  const { sig } = await stringToSign(cred, day, amz, canonical);
  return `https://${host}${path}?${canonicalQuery(query)}&X-Amz-Signature=${sig}`;
}

/** 서버에서 바로 보내는 요청 (삭제·목록·복사용 내려받기 등). Authorization 헤더로 서명 */
export async function signedFetch(cred: R2Credentials, input: SignInput & { body?: Uint8Array }) {
  const { amz, day } = amzDate(input.now ?? new Date());
  const { host, path } = target(cred, input.bucket, input.key);
  const payloadHash = await sha256Hex(input.body ?? "");
  const headers: Record<string, string> = { ...(input.headers ?? {}), host, "x-amz-content-sha256": payloadHash, "x-amz-date": amz };
  const ch = canonicalHeaders(headers);
  const qs = canonicalQuery(input.query ?? {});
  const canonical = [input.method, path, qs, ch.text, ch.signed, payloadHash].join("\n");
  const { scope, sig } = await stringToSign(cred, day, amz, canonical);
  const { host: _host, ...sendHeaders } = headers;
  void _host;
  return fetch(`https://${host}${path}${qs ? `?${qs}` : ""}`, {
    method: input.method,
    headers: {
      ...sendHeaders,
      authorization: `AWS4-HMAC-SHA256 Credential=${cred.accessKeyId}/${scope}, SignedHeaders=${ch.signed}, Signature=${sig}`,
    },
    body: input.body as BodyInit | undefined,
    cache: "no-store",
  });
}
