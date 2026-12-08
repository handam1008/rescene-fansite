/*
 * 브라우저 AI 포카 찾기: DINOv2(small) 이미지 모델을 회원 기기에서 돌려 사진의 특징값(384개, CLS)을 구함.
 * (2026-12-08 CLIP → DINOv2: 같은 사진 찾기 시험 5장 중 2장 → 5장, 비슷한 구도의 다른 카드도 잘 구분)
 * 모델 파일은 Hugging Face CDN 에서 받고 브라우저가 저장해 둠 (Vercel·Supabase 전송량 안 씀).
 * scripts/embed-catalog.mjs 와 같은 모델·같은 int8 방식이어야 비교가 맞음.
 */
const MODEL = "onnx-community/dinov2-small";
export const EMBED_DIM = 384;

type Extractor = (img: unknown) => Promise<{ data: Float32Array; dims: number[] }>;
let loading: Promise<Extractor> | null = null;

export function loadEmbedder(onProgress?: (pct: number) => void): Promise<Extractor> {
  loading ??= (async () => {
    const { pipeline, env } = await import("@huggingface/transformers");
    env.allowLocalModels = false;
    const p = await pipeline("image-feature-extraction", MODEL, {
      dtype: "q8",
      progress_callback: (e: { status?: string; progress?: number; file?: string }) => {
        if (e.status === "progress" && e.file?.endsWith(".onnx") && typeof e.progress === "number") onProgress?.(Math.round(e.progress));
      },
    });
    return p as unknown as Extractor;
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

export async function embedImage(url: string, onProgress?: (pct: number) => void): Promise<Float32Array> {
  const [extract, { RawImage }] = await Promise.all([loadEmbedder(onProgress), import("@huggingface/transformers")]);
  const out = await extract(await RawImage.fromURL(url));
  // [1, 토큰 수, 384] → 맨 앞 CLS 토큰만
  const v = Float32Array.from(out.data.subarray(0, EMBED_DIM));
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

/** DB 의 int8 base64 특징값과 코사인 유사도 (둘 다 정규화돼 있어 내적) */
export function similarity(v: Float32Array, b64: string): number {
  const bin = atob(b64);
  let dot = 0;
  for (let i = 0; i < bin.length && i < v.length; i++) {
    const q = (bin.charCodeAt(i) << 24) >> 24;
    dot += v[i] * (q / 127);
  }
  return dot;
}

/** 정규화된 특징값 → DB 저장용 int8 base64 (scripts/embed-catalog.mjs 와 같은 방식) */
export function toInt8Base64(v: Float32Array): string {
  let s = "";
  for (const x of v) s += String.fromCharCode(Math.max(-127, Math.min(127, Math.round(x * 127))) & 0xff);
  return btoa(s);
}
