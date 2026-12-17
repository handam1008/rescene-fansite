#!/usr/bin/env node
/*
 * Supabase Storage → Cloudflare R2 파일 복사 (원본은 절대 지우지 않음: Supabase 에는 읽기 요청만 보냄)
 *
 * 사용법 (Node 18 이상, 내 컴퓨터 터미널에서):
 *   export SUPABASE_SERVICE_ROLE_KEY=...   # Supabase → Project Settings → API Keys (secret)
 *   export R2_ACCOUNT_ID=...  R2_ACCESS_KEY_ID=...  R2_SECRET_ACCESS_KEY=...
 *   export R2_PUBLIC_BUCKET=rescene-files  R2_PRIVATE_BUCKET=rescene-proofs   # 다르게 만들었다면
 *   node scripts/copy-storage-to-r2.mjs --dry-run   # 무엇을 복사할지 개수·용량만 보기
 *   node scripts/copy-storage-to-r2.mjs             # 실제 복사
 *   node scripts/copy-storage-to-r2.mjs --only post-images   # 버킷 하나만
 *
 * - R2 에 같은 이름·같은 크기의 파일이 이미 있으면 건너뜀 → 여러 번 돌려도 안전 (전환 직전·직후에 한 번 더 돌리면 그 사이 올라온 파일만 복사)
 * - R2 객체 이름: "<Supabase 버킷>/<경로>"  (공개 3개 버킷 → R2_PUBLIC_BUCKET, pc-proofs → R2_PRIVATE_BUCKET)
 * - 파일 형식(Content-Type)·캐시 설정(Cache-Control)도 그대로 옮김
 * - 비밀 키는 화면에 출력하지 않음
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://srpmyhrbimcysypfkoeh.supabase.co").replace(/\/+$/, "");
/** 앞뒤 공백·따옴표 제거 (Windows cmd 의 set 은 줄 끝 공백·따옴표까지 값에 넣음) */
const env = (name) => (process.env[name] ?? "").trim().replace(/^["']|["']$/g, "").trim() || undefined;
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY");
const R2 = {
  accountId: env("R2_ACCOUNT_ID"),
  accessKeyId: env("R2_ACCESS_KEY_ID"),
  secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
};
const PUBLIC_BUCKET = process.env.R2_PUBLIC_BUCKET || "rescene-files";
const PRIVATE_BUCKET = process.env.R2_PRIVATE_BUCKET || "rescene-proofs";

const BUCKETS = { "post-images": PUBLIC_BUCKET, "post-videos": PUBLIC_BUCKET, "pc-catalog": PUBLIC_BUCKET, "pc-proofs": PRIVATE_BUCKET };

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const CONCURRENCY = 4;
/** 요청 하나가 이 시간 안에 안 끝나면 실패로 처리 (멈춘 채로 있지 않게) */
const TIMEOUT_MS = Number(process.env.COPY_TIMEOUT_MS) || 120_000;
/** 제한 시간이 있는 fetch. 일반 타이머라 응답을 기다리는 동안 프로그램이 조용히 끝나 버리지 않음 */
async function tfetch(url, init = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error(`응답 없음 (${TIMEOUT_MS / 1000}초)`)), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// 끝까지 못 가고 멈추면 이유를 꼭 보여 줌 (조용히 끝나는 일 없게)
let finished = false;
process.on("unhandledRejection", (e) => { console.error("\n예상 못 한 오류:", e?.message ?? e); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("\n예상 못 한 오류:", e?.message ?? e); process.exit(1); });
process.on("exit", (code) => { if (!finished) console.error(`\n중간에 멈췄습니다 (종료 코드 ${code}, Node ${process.version}). 이 화면을 그대로 알려 주세요.`); });

const missing = [["SUPABASE_SERVICE_ROLE_KEY", SERVICE_KEY], ["R2_ACCOUNT_ID", R2.accountId], ["R2_ACCESS_KEY_ID", R2.accessKeyId], ["R2_SECRET_ACCESS_KEY", R2.secretAccessKey]]
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (missing.length) {
  console.error(`환경 변수가 없습니다: ${missing.join(", ")}`);
  finished = true;
  process.exit(1);
}
if (only && !BUCKETS[only]) {
  console.error(`--only 에는 ${Object.keys(BUCKETS).join(", ")} 중 하나를 넣어 주세요`);
  process.exit(1);
}

/* ---------- R2 서명 (src/lib/r2-sign.ts 와 같은 방식, AWS SigV4) ---------- */
const enc = new TextEncoder();
// Node 18 에는 전역 crypto 가 없어서 node:crypto 에서 가져옴
const subtle = (globalThis.crypto ?? (await import("node:crypto")).webcrypto).subtle;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256Hex = async (data) => hex(await subtle.digest("SHA-256", typeof data === "string" ? enc.encode(data) : data));
const hmac = async (key, data) =>
  subtle.sign("HMAC", await subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), enc.encode(data));
const rfc3986 = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

async function r2Fetch(method, bucket, key, { headers = {}, body } = {}) {
  const host = `${R2.accountId}.r2.cloudflarestorage.com`;
  const path = `/${bucket}/${key.split("/").map(rfc3986).join("/")}`;
  const iso = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = iso.slice(0, 8);
  const payloadHash = await sha256Hex(body ?? "");
  const all = { ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim()])), host, "x-amz-content-sha256": payloadHash, "x-amz-date": iso };
  const names = Object.keys(all).sort();
  const signed = names.join(";");
  const canonical = [method, path, "", names.map((n) => `${n}:${all[n]}\n`).join(""), signed, payloadHash].join("\n");
  const scope = `${day}/auto/s3/aws4_request`;
  let k = await hmac(enc.encode(`AWS4${R2.secretAccessKey}`), day);
  k = await hmac(k, "auto");
  k = await hmac(k, "s3");
  k = await hmac(k, "aws4_request");
  const sig = hex(await hmac(k, `AWS4-HMAC-SHA256\n${iso}\n${scope}\n${await sha256Hex(canonical)}`));
  delete all.host;
  return tfetch(`https://${host}${path}`, {
    method,
    headers: { ...all, authorization: `AWS4-HMAC-SHA256 Credential=${R2.accessKeyId}/${scope}, SignedHeaders=${signed}, Signature=${sig}` },
    body,
  });
}

/* ---------- Supabase (읽기만) ---------- */
const sbHeaders = { authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY };

/** 버킷 안의 모든 파일 (폴더는 따라 들어감) */
async function listAll(bucket, prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await tfetch(`${SUPABASE_URL}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { ...sbHeaders, "content-type": "application/json" },
      body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: "name", order: "asc" } }),
    });
    if (!res.ok) throw new Error(`Supabase 목록 실패 ${bucket}/${prefix}: ${res.status} ${await res.text()}`);
    const items = await res.json();
    for (const it of items) {
      const full = prefix ? `${prefix}/${it.name}` : it.name;
      if (it.id === null || !it.metadata) out.push(...(await listAll(bucket, full))); // 폴더
      else if (it.name !== ".emptyFolderPlaceholder") out.push({ path: full, size: Number(it.metadata.size ?? 0), type: it.metadata.mimetype, cache: it.metadata.cacheControl });
    }
    if (items.length < 1000) break;
  }
  return out;
}

async function download(bucket, path) {
  const res = await tfetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`, { headers: sbHeaders });
  if (!res.ok) throw new Error(`Supabase 내려받기 실패 ${bucket}/${path}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

/* ---------- 복사 ---------- */
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)}MB`;

async function copyBucket(sbBucket) {
  const r2Bucket = BUCKETS[sbBucket];
  const files = await listAll(sbBucket);
  const total = files.reduce((s, f) => s + f.size, 0);
  console.log(`\n[${sbBucket}] Supabase 파일 ${files.length}개 (${mb(total)}) → R2 ${r2Bucket}/${sbBucket}/…`);

  let copied = 0, skipped = 0, failed = 0, bytes = 0, done = 0;
  const queue = [...files];
  async function worker() {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const key = `${sbBucket}/${f.path}`;
      if (++done % 100 === 0) console.log(`  … ${done}/${files.length} 확인 중`);
      try {
        const head = await r2Fetch("HEAD", r2Bucket, key);
        if (!head.ok && head.status !== 404) throw new Error(`R2 확인 실패 ${head.status}${head.status === 403 ? " (R2 키 또는 버킷 권한 확인)" : ""}`);
        if (head.ok && Number(head.headers.get("content-length")) === f.size) {
          skipped++;
          continue;
        }
        if (DRY) {
          copied++;
          bytes += f.size;
          continue;
        }
        const body = await download(sbBucket, f.path);
        const headers = { "content-type": f.type || "application/octet-stream" };
        if (f.cache) headers["cache-control"] = /^\d+$/.test(f.cache) ? `public, max-age=${f.cache}, immutable` : f.cache;
        const put = await r2Fetch("PUT", r2Bucket, key, { headers, body });
        if (!put.ok) throw new Error(`R2 업로드 실패 ${put.status} ${await put.text()}`);
        copied++;
        bytes += body.byteLength;
        if (copied % 25 === 0) console.log(`  … ${copied}개 복사`);
      } catch (e) {
        failed++;
        console.error(`  ✗ ${key}: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`  ${DRY ? "복사 예정" : "복사"} ${copied}개 (${mb(bytes)}), 이미 있음 ${skipped}개, 실패 ${failed}개`);
  return failed;
}

console.log(DRY ? "※ 미리보기(--dry-run): 아무것도 복사하지 않습니다" : "복사를 시작합니다 (Supabase 원본은 그대로 둠)");

// R2 값 모양 확인 (값은 보여 주지 않고 글자 수만): 계정 ID 32자, Access Key ID 32자, Secret 64자
const shape = [
  ["R2_ACCOUNT_ID", R2.accountId, 32, "Cloudflare Account ID"],
  ["R2_ACCESS_KEY_ID", R2.accessKeyId, 32, "토큰 화면의 Access Key ID (Token value 아님)"],
  ["R2_SECRET_ACCESS_KEY", R2.secretAccessKey, 64, "토큰 화면의 Secret Access Key"],
].filter(([, v, len]) => v.length !== len || !/^[0-9a-f]+$/.test(v));
for (const [name, v, len, what] of shape) console.error(`⚠ ${name}: ${v.length}자 (보통 ${len}자, 영문 소문자·숫자만). ${what} 를 넣었는지 확인해 주세요.`);

// R2 키 확인: 없는 파일을 GET 해서 404 가 오면 키·권한 정상. 아니면 R2 가 준 이유를 보여 줌
for (const r2b of new Set(Object.entries(BUCKETS).filter(([b]) => !only || only === b).map(([, r]) => r))) {
  const res = await r2Fetch("GET", r2b, "__key-check__");
  if (res.status !== 404 && !res.ok) {
    const xml = await res.text().catch(() => "");
    const reason = [xml.match(/<Code>([^<]*)</)?.[1], xml.match(/<Message>([^<]*)</)?.[1]].filter(Boolean).join(": ");
    console.error(`R2 ${r2b} 접근 실패 (${res.status}${reason ? ` ${reason}` : ""}). ${res.status === 401 || res.status === 403 ? "R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY 값과, 토큰에 이 버킷 권한이 있는지 확인해 주세요." : ""}`);
    finished = true;
    process.exit(1);
  }
  console.log(`R2 ${r2b} 키 확인 OK`);
}
let failures = 0;
for (const b of Object.keys(BUCKETS)) if (!only || only === b) failures += await copyBucket(b);
console.log(failures ? `\n실패 ${failures}개. 다시 실행하면 실패한 것만 다시 시도합니다.` : "\n완료");
finished = true;
process.exit(failures ? 1 : 0);
