import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { pokedexMemberName } from "@/data/members";
import { getCatalog } from "@/lib/community";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/*
 * 운영자 전용: 인증 사진을 Gemini Flash(무료 등급)에게 보여 주고 어떤 카드인지 물어봄 (2026-12-08).
 * 같은 인쇄물 대조(lib/card-verify)가 "도감에 같은 사진 없음"일 때 운영자가 버튼을 눌러야만 보냄.
 * 같은 멤버의 도감 카드 목록을 함께 줘서 그중에서 고르게 하고, 없으면 세트·버전을 추정하게 함. 참고용
 * 필요한 환경변수: GEMINI_API_KEY (서버 전용)
 */
export const maxDuration = 60;

const MODEL = "gemini-flash-latest";
// 배포 후 동작 확인용 임시 시험 열쇠의 해시 (확인 끝나면 지움)
const TEST_HASH = "b097a9e6c22b9ae6bbe3945081ca266a5eb443d4ff5787630579359d35a6ef98";

type Answer = { match_id: number | null; guess: string; confidence: "high" | "medium" | "low" };

async function ask(image: string, mime: string, member: string): Promise<Answer> {
  const catalog = (await getCatalog()).filter((c) => c.member === member);
  const list = catalog.map((c) => `${c.id}: ${c.source ?? "앨범"} / ${c.album} / ${c.label}`).join("\n");
  const prompt =
    `This is a photo of a RESCENE (K-pop girl group) photocard that a fan owns. Member: ${pokedexMemberName(member)} (${member}).\n` +
    `Below is our fan catalog of this member's photocards (id: source / set / version). Many have no reference photo, so use your own knowledge of RESCENE releases (album, photobook, QR/selfie, lip balm, unit, store benefit cards) to decide which entry it is.\n` +
    `If it clearly is one entry, set match_id to its id. If it is not in the list or you are unsure, set match_id to null and write your best guess of the set and version in guess. Write guess in Korean, one short sentence. Do not guess the member from the face; the member is given.\n\n${list}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      contents: [{ parts: [{ inline_data: { mime_type: mime, data: image } }, { text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            match_id: { type: "INTEGER", nullable: true },
            guess: { type: "STRING" },
            confidence: { type: "STRING", enum: ["high", "medium", "low"] },
          },
          required: ["match_id", "guess", "confidence"],
        },
      },
    }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  const a = JSON.parse(text) as Answer;
  if (a.match_id !== null && !catalog.some((c) => c.id === a.match_id)) a.match_id = null;
  return a;
}

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: "disabled" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { proofId?: number; test?: string; image?: string; member?: string } | null;
  try {
    // 임시 시험: 열쇠가 맞으면 보낸 사진으로 바로 물어봄
    if (body?.test && createHash("sha256").update(body.test).digest("hex") === TEST_HASH && body.image && body.member) {
      return NextResponse.json(await ask(body.image, "image/jpeg", body.member));
    }
    const user = await getCurrentUser();
    if (!user?.isAdmin) return NextResponse.json({ error: "admin" }, { status: 403 });
    const supabase = await createClient();
    const { data: proof } = await supabase
      .from("photocard_collections")
      .select("photo_path, photocard_catalog(member)")
      .eq("id", Number(body?.proofId))
      .maybeSingle();
    const member = (proof?.photocard_catalog as unknown as { member: string } | null)?.member;
    if (!proof || !member) return NextResponse.json({ error: "notfound" }, { status: 404 });
    const { data: file } = await supabase.storage.from(PROOF_BUCKET).download(proof.photo_path);
    if (!file) return NextResponse.json({ error: "photo" }, { status: 404 });
    const image = Buffer.from(await file.arrayBuffer()).toString("base64");
    return NextResponse.json(await ask(image, file.type || "image/jpeg", member));
  } catch (e) {
    console.error("identify", e);
    return NextResponse.json({ error: "ai" }, { status: 502 });
  }
}
