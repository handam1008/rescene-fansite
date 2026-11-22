/**
 * 리센느 공식 유튜브 최신 영상 (유튜브 공개 RSS, API 키 필요 없음).
 * 유튜브가 주는 최신 15개 중에서 씀. Vercel 이 1시간에 한 번만 받아 오고 나머지는 저장해 둔 걸 씀 (Supabase 안 거침)
 */
export const OFFICIAL_CHANNEL_ID = "UCtKtCiaWRz-d3EZn2xd1mdA"; // @RESCENE_official
export const OFFICIAL_CHANNEL_URL = "https://www.youtube.com/@RESCENE_official";
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${OFFICIAL_CHANNEL_ID}`;

export type OfficialVideo = {
  id: string;
  title: string;
  publishedAt: string;
  short: boolean;
  /** 유튜브 주소 (쇼츠면 /shorts/, 아니면 watch?v=) — 갤러리 글의 embed_url 로도 씀 */
  url: string;
};

const YT_ID = /^[\w-]{11}$/;

function decode(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

const pick = (xml: string, re: RegExp) => re.exec(xml)?.[1] ?? "";

export function parseFeed(xml: string): OfficialVideo[] {
  const out: OfficialVideo[] = [];
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = pick(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    if (!YT_ID.test(id)) continue;
    const link = pick(entry, /<link rel="alternate" href="([^"]+)"/);
    const short = link.includes("/shorts/");
    out.push({
      id,
      title: decode(pick(entry, /<title>([^<]*)<\/title>/)).trim(),
      publishedAt: pick(entry, /<published>([^<]+)<\/published>/),
      short,
      url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
    });
  }
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** 실패하면 빈 목록 (홈이 깨지지 않게) */
export async function getOfficialVideos(revalidate = 3600): Promise<OfficialVideo[]> {
  try {
    const res = await fetch(FEED_URL, { next: { revalidate } });
    if (!res.ok) return [];
    return parseFeed(await res.text());
  } catch {
    return [];
  }
}

/**
 * 피드(최신 15개)에서 빠진 예전 영상: 유튜브 oEmbed 로 제목 확인, 공식 채널 영상일 때만.
 * 공식영상 상세 페이지가 오래돼도 계속 열리게 (소감이 남아 있으니까)
 */
export async function getOfficialVideo(id: string): Promise<OfficialVideo | null> {
  if (!YT_ID.test(id)) return null;
  const inFeed = (await getOfficialVideos(21600)).find((v) => v.id === id);
  if (inFeed) return inFeed;
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const o = (await res.json()) as { title?: string; author_url?: string; };
    const official = (o.author_url ?? "").toLowerCase().includes("@rescene_official");
    if (!official || !o.title) return null;
    return { id, title: o.title, publishedAt: "", short: false, url: `https://www.youtube.com/watch?v=${id}` };
  } catch {
    return null;
  }
}
