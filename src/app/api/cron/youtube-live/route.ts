import { NextResponse } from "next/server";
import { OFFICIAL_CHANNEL_ID } from "@/lib/youtube-feed";
import { serviceClient } from "@/lib/push";
import { revalidateLocalized } from "@/lib/revalidate";

/**
 * 리센느 공식 유튜브가 지금 라이브 중이면 LIVE 줄(live_links)에 자동으로 넣음 (0065 SQL).
 * Supabase pg_cron 이 15분마다 부름. 유튜브 채널의 /live 주소가 진행 중인 라이브 영상으로 이어지는지로 판단 (API 키 필요 없음).
 *
 * - 라이브 중: 자동 항목이 없으면 새로 넣고(30분짜리), 있으면 끝 시각을 지금+30분으로 늘림 → 15분마다 다시 늘어남
 * - 운영자가 같은 영상(영상 번호 기준)을 이미 넣었으면 자동으로 넣지 않음
 * - 라이브 끝: 자동 항목(auto = true)만 지금 끝난 걸로. 운영자가 직접 넣은 항목은 건드리지 않음
 * 비밀 값 없이 열려 있지만 유튜브 상태를 그대로 옮길 뿐이고, 유튜브 페이지는 5분 동안 저장해 둔 걸 써서 여러 번 불러도 부담 없음
 */
export const dynamic = "force-dynamic";

const LIVE_URL = `https://www.youtube.com/channel/${OFFICIAL_CHANNEL_ID}/live`;
const EXTEND_MS = 30 * 60_000;

function decode(s: string) {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/** 지금 라이브 중인 영상 { id, title } 또는 null */
async function currentLive(): Promise<{ id: string; title: string } | null> {
  const res = await fetch(LIVE_URL, {
    headers: {
      "accept-language": "ko-KR,ko;q=0.9",
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;
  const html = await res.text();
  // 라이브 중이면 /live 가 그 영상 화면이 되고, 조회수 칸에 "isLive":true (예정된 라이브·채널 홈은 없음)
  if (!/"videoPrimaryInfoRenderer"[\s\S]{0,4000}?"isLive":true/.test(html)) return null;
  const id =
    /"currentVideoEndpoint":\{[\s\S]{0,300}?"videoId":"([\w-]{11})"/.exec(html)?.[1] ??
    /"updatedMetadataEndpoint":\{"videoId":"([\w-]{11})"/.exec(html)?.[1] ??
    /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/.exec(html)?.[1];
  if (!id) return null;
  const title = decode(
    /"videoPrimaryInfoRenderer":\{"title":\{"runs":\[\{"text":"([^"]*)"/.exec(html)?.[1] ?? /<meta name="title" content="([^"]+)"/.exec(html)?.[1] ?? "",
  )
    .replace(/^🔴\s*/, "")
    .trim();
  return { id, title: title || "RESCENE LIVE" };
}

export async function GET() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ ok: false, reason: "no service key" }, { status: 503 });
  let live: { id: string; title: string } | null = null;
  try {
    live = await currentLive();
  } catch {
    return NextResponse.json({ ok: false, reason: "youtube fetch failed" }, { status: 502 });
  }
  const db = serviceClient();
  const now = new Date();
  const { data: autos } = await db.from("live_links").select("id, url, ends_at").eq("auto", true).gt("ends_at", now.toISOString());
  let changed = false;

  if (live) {
    const url = `https://www.youtube.com/watch?v=${live.id}`;
    const until = new Date(now.getTime() + EXTEND_MS).toISOString();
    const same = (autos ?? []).find((a) => a.url === url);
    if (same) {
      await db.from("live_links").update({ ends_at: until }).eq("id", same.id);
    } else {
      // 운영자가 같은 영상을 이미 넣었으면 그대로 둠 (주소 모양이 달라도, 이미 끝났거나 시간이 지났어도 영상 번호가 같으면 같은 걸로 봄)
      const { data: manual } = await db.from("live_links").select("id").ilike("url", `%${live.id}%`).eq("auto", false).limit(1);
      if (!manual?.length) {
        await db.from("live_links").insert({ title: `🔴 ${live.title}`.slice(0, 80), url, starts_at: now.toISOString(), ends_at: until, auto: true });
        changed = true;
      }
    }
  }
  // 끝난 자동 라이브 정리
  const ended = (autos ?? []).filter((a) => !live || a.url !== `https://www.youtube.com/watch?v=${live.id}`);
  if (ended.length) {
    await db.from("live_links").update({ ends_at: now.toISOString() }).in("id", ended.map((a) => a.id));
    changed = true;
  }
  if (changed) revalidateLocalized("/live");
  return NextResponse.json({ ok: true, live: live?.id ?? null, ended: ended.length });
}
