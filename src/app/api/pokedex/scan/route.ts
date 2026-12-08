import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { pokedexCategoryOf } from "@/data/pokedex-sets";
import { getCatalog } from "@/lib/community";
import { catalogImageUrl } from "@/lib/storage-url";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/*
 * AI 포카 찾기: 회원이 올린 사진 1장 + 고른 멤버의 도감 카드 사진들을 Claude 에 보내 가장 비슷한 카드를 고름.
 * 멤버는 회원이 직접 고름 (AI 에게 얼굴로 사람을 알아보게 하지 않음 — 카드 디자인·사진 구도·글씨만 비교).
 * 사진은 저장하지 않음. 회원당 하루 20번 (0069 use_pokedex_scan).
 * 필요한 환경변수: ANTHROPIC_API_KEY (Vercel 서버 전용, 브라우저에 노출 안 됨)
 */
export const maxDuration = 60;

const MODEL = "claude-sonnet-5-5";
const MAX_REFS = 80;

type Match = { id: number; confidence: "high" | "medium" | "low"; reason: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "disabled" }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "login" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { image?: string; member?: string; category?: string } | null;
  const image = body?.image ?? "";
  const member = body?.member ?? "";
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(image);
  if (!m || !member || m[2].length > 2_000_000) return NextResponse.json({ error: "bad" }, { status: 400 });

  const catalog = (await getCatalog()).filter((c) => c.member === member);
  const pool = body?.category ? catalog.filter((c) => pokedexCategoryOf(c.source ?? "앨범") === body.category) : catalog;
  const withImage = pool.filter((c) => c.image_path).slice(0, MAX_REFS);
  const noImage = pool.filter((c) => !c.image_path);
  if (!pool.length) return NextResponse.json({ matches: [], remaining: null });

  const supabase = await createClient();
  const { data: remaining, error } = await supabase.rpc("use_pokedex_scan");
  if (error || typeof remaining !== "number" || remaining < 0) return NextResponse.json({ error: "limit" }, { status: 429 });

  // 도감 사진들(멤버별로 같아서 캐시됨) → 마지막에 회원 사진
  const refs: Anthropic.ContentBlockParam[] = [];
  for (const c of withImage) {
    refs.push({ type: "text", text: `[card ${c.id}] ${c.source ?? "앨범"} / ${c.album} / ${c.label}` });
    refs.push({ type: "image", source: { type: "url", url: catalogImageUrl(c.image_path!) } });
  }
  const textOnly = noImage.map((c) => `[card ${c.id}] ${c.source ?? "앨범"} / ${c.album} / ${c.label}`).join("\n");
  if (refs.length) refs[refs.length - 1] = { ...refs[refs.length - 1], cache_control: { type: "ephemeral" } } as Anthropic.ContentBlockParam;

  const client = new Anthropic();
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      output_config: {
        effort: "low",
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["matches"],
            properties: {
              matches: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["id", "confidence", "reason"],
                  properties: {
                    id: { type: "integer" },
                    confidence: { type: "string", enum: ["high", "medium", "low"] },
                    reason: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
      system:
        "You match a photo of a K-pop photocard to entries in a fan-made catalog. Compare only card design: photo composition, pose, outfit, background, colors, printed text, logos, borders and card shape. Do not identify who the person is; the member is already given. Reply in Korean for reason (one short sentence).",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Catalog cards with reference photos:" },
            ...refs,
            {
              type: "text",
              text:
                (textOnly ? `Catalog cards without photos (match by printed text or design hints only):\n${textOnly}\n\n` : "") +
                "Here is the user's photo. Return up to 3 best matching card ids, best first. If the same picture is in the references, mark it high. If nothing matches well, return an empty list.",
            },
            { type: "image", source: { type: "base64", media_type: m[1] as "image/jpeg", data: m[2] } },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal") return NextResponse.json({ matches: [], remaining });
    const text = res.content.find((b) => b.type === "text")?.text ?? "{}";
    const parsed = JSON.parse(text) as { matches?: Match[] };
    const ids = new Set(pool.map((c) => c.id));
    const matches = (parsed.matches ?? []).filter((x) => ids.has(x.id)).slice(0, 3);
    return NextResponse.json({ matches, remaining });
  } catch (e) {
    console.error("pokedex scan", e);
    return NextResponse.json({ error: "ai" }, { status: 502 });
  }
}
