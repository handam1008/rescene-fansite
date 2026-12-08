// 포카 도감 사진의 "특징 숫자"(DINOv2 small 이미지 임베딩, CLS 384개)를 계산해 photocard_embeddings 에 저장 (0070).
// 브라우저 AI 찾기(/photocards/scan)가 회원 사진과 이 숫자를 비교함. 브라우저와 같은 모델·같은 방식이어야 함 (src/lib/card-embed.ts).
// 실행: SUPABASE_QUERY_URL 로 SQL 을 보낼 수 있는 환경에서 `node scripts/embed-catalog.mjs` (이미 있는 카드는 건너뜀, 사진이 바뀐 카드는 다시 계산)
import { execFileSync } from "node:child_process";
import { pipeline, RawImage } from "@huggingface/transformers";

const QUERY = process.env.SUPABASE_QUERY_URL ?? "https://api.supabase.com/v1/projects/srpmyhrbimcysypfkoeh/database/query";
const PUBLIC = process.env.CATALOG_PUBLIC_URL;
// curl 로 보냄 (클라우드 환경의 인증 프록시가 curl 요청에 토큰을 붙여 줌)
function sql(query) {
  const out = execFileSync("curl", ["-s", "-X", "POST", QUERY, "-H", "Content-Type: application/json", ...(process.env.SUPABASE_TOKEN ? ["-H", `Authorization: Bearer ${process.env.SUPABASE_TOKEN}`] : []), "--data-binary", "@-"], { input: JSON.stringify({ query }) }).toString();
  const j = JSON.parse(out);
  if (!Array.isArray(j)) throw new Error(out);
  return j;
}

const rows = sql(`select c.id, c.image_path from public.photocard_catalog c
  left join public.photocard_embeddings e on e.card_id = c.id
  where c.image_path is not null and (e.card_id is null or e.image_path <> c.image_path)`);
console.log("to embed:", rows.length);
const extractor = await pipeline("image-feature-extraction", "onnx-community/dinov2-small", { dtype: "q8" });
for (const { id, image_path } of rows) {
  const img = await RawImage.fromURL(`${PUBLIC}/${image_path}`);
  const out = await extractor(img);
  const v = Array.from(out.data.subarray(0, 384)); // CLS 토큰
  const n = Math.hypot(...v);
  const q = Int8Array.from(v.map((x) => Math.max(-127, Math.min(127, Math.round((x / n) * 127)))));
  const b64 = Buffer.from(q.buffer).toString("base64");
  sql(`insert into public.photocard_embeddings (card_id, image_path, vec) values (${id}, '${image_path.replace(/'/g, "''")}', '${b64}')
    on conflict (card_id) do update set image_path = excluded.image_path, vec = excluded.vec, updated_at = now()`);
  process.stdout.write(".");
}
console.log("\ndone");
