/**
 * 갤러리 글에 붙이는 유튜브·X·인스타그램 링크 (0033·0045 SQL 의 posts.embed_url).
 * 영상은 우리 저장소에 복사하지 않고 원래 게시물을 공식 임베드로 보여줌 (용량도 안 씀)
 */
export type Embed =
  | { kind: "youtube"; id: string; short: boolean; url: string }
  | { kind: "x"; id: string; url: string }
  | { kind: "instagram"; id: string; url: string };

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

export function parseEmbed(raw: string | null | undefined): Embed | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.|mobile\.)/, "").toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && YT_ID.test(parts[0] ?? "")) {
    return { kind: "youtube", id: parts[0], short: false, url: `https://youtu.be/${parts[0]}` };
  }
  if (host === "youtube.com" || host === "music.youtube.com") {
    const v = u.searchParams.get("v");
    if (parts[0] === "watch" && v && YT_ID.test(v)) return { kind: "youtube", id: v, short: false, url: `https://www.youtube.com/watch?v=${v}` };
    if ((parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed") && YT_ID.test(parts[1] ?? "")) {
      const short = parts[0] === "shorts";
      return { kind: "youtube", id: parts[1], short, url: short ? `https://www.youtube.com/shorts/${parts[1]}` : `https://www.youtube.com/watch?v=${parts[1]}` };
    }
  }
  if (host === "x.com" || host === "twitter.com") {
    // /사용자/status/숫자
    const i = parts.indexOf("status");
    const id = i > 0 ? parts[i + 1] : undefined;
    if (id && /^\d{5,25}$/.test(id)) return { kind: "x", id, url: `https://x.com/${parts[0]}/status/${id}` };
  }
  if (host === "instagram.com") {
    // /p/코드, /reel/코드, /reels/코드, /tv/코드 (앞에 /사용자/ 가 붙은 주소도)
    const i = parts.findIndex((p) => p === "p" || p === "reel" || p === "reels" || p === "tv");
    const code = i >= 0 ? parts[i + 1] : undefined;
    if (code && /^[A-Za-z0-9_-]{5,40}$/.test(code)) {
      const type = parts[i] === "p" ? "p" : parts[i] === "tv" ? "tv" : "reel";
      return { kind: "instagram", id: code, url: `https://www.instagram.com/${type}/${code}/` };
    }
  }
  return null;
}
