import { serviceClient } from "@/lib/push";
import type { OfficialVideo } from "@/lib/youtube-feed";

/**
 * 공식 유튜브 새 영상마다 갤러리(🎬 클립)에 운영자 이름으로 글을 하나 만들어 댓글을 모음.
 * 같은 영상(embed_url)으로 운영자가 쓴 글이 있으면 그 글을 씀. 서비스 키로만 (서버 전용)
 */
async function operatorId(): Promise<string | null> {
  const { data } = await serviceClient().from("profiles").select("id").eq("is_admin", true).order("created_at").limit(1).maybeSingle();
  return data?.id ?? null;
}

export async function findVideoPost(video: OfficialVideo): Promise<number | null> {
  const { data } = await serviceClient()
    .from("posts")
    .select("id")
    .eq("embed_url", video.url)
    .is("hidden_at", null)
    .order("id")
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

export async function ensureVideoPost(video: OfficialVideo, adminId?: string | null): Promise<number | null> {
  const found = await findVideoPost(video);
  if (found) return found;
  const uid = adminId ?? (await operatorId());
  if (!uid) return null;
  const title = Array.from(`📺 [공식] ${video.title}`).slice(0, 100).join("");
  const content = `리센느 공식 유튜브에 ${video.short ? "새 쇼츠가" : "새 영상이"} 올라왔어요! 💜\n보고 나서 댓글로 감상 남겨 주세요.`;
  const { data, error } = await serviceClient()
    .from("posts")
    .insert({ user_id: uid, title, content, category: "clip", embed_url: video.url })
    .select("id")
    .single();
  if (error) return findVideoPost(video); // 동시에 두 번 만들려다 실패한 경우 등
  return data.id;
}

/** 최근 며칠 안에 올라온 영상 글 만들기 (크론에서). 만든 수 */
export async function syncVideoPosts(videos: OfficialVideo[], days = 3): Promise<number> {
  const since = Date.now() - days * 86_400_000;
  const fresh = videos.filter((v) => Date.parse(v.publishedAt) >= since).reverse(); // 오래된 것부터 → 글 번호 순서 = 올라온 순서
  if (fresh.length === 0) return 0;
  const uid = await operatorId();
  let made = 0;
  for (const v of fresh) {
    if (await findVideoPost(v)) continue;
    if (await ensureVideoPost(v, uid)) made++;
  }
  return made;
}
