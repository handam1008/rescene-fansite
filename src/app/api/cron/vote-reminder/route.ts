import { NextResponse } from "next/server";
import { getDailyVotes } from "@/lib/daily-votes";
import { pushReady, sendPushes, serviceClient, type PushPayload } from "@/lib/push";
import { syncVideoPosts } from "@/lib/video-posts";
import { getOfficialVideos } from "@/lib/youtube-feed";

/**
 * 투표 알림 (vercel.json 의 crons). 아침(?slot=morning, 8시쯤)·저녁(20시쯤) 하루 두 번.
 * 알림을 켠 회원 중 오늘 투표 체크를 안 한 사람에게만, 시간대마다 한 번.
 * 5일 넘게 한 번도 체크 안 한 사람(켠 지 5일 넘음)은 귀찮지 않게 그만 보냄.
 */
export const dynamic = "force-dynamic";

const kst = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

const MORNING = {
  ko: {
    streakTitle: "🔥 투표 {n}일 연속 중! 오늘도 이어가요",
    title: "☀️ 오늘의 리센느 투표가 열렸어요",
    body: "오늘 투표 {k}개 · 체크하면 경험치도 받아요 👉",
  },
  ja: {
    streakTitle: "🔥 投票{n}日連続中！今日も続けよう",
    title: "☀️ 今日のRESCENE投票が始まりました",
    body: "今日の投票{k}件・チェックで経験値も 👉",
  },
  en: {
    streakTitle: "🔥 {n}-day voting streak! Keep it going today",
    title: "☀️ Today's RESCENE votes are open",
    body: "{k} votes today · check them off for EXP 👉",
  },
} as const;

const TEXT = {
  ko: {
    streakTitle: "🔥 투표 {n}일 연속 기록이 끊기기 직전!",
    title: "🗳️ 오늘 리센느 투표 아직 안 했어요!",
    body: "오늘 투표 {k}개가 기다려요. 지금 하러 가기 👉",
  },
  ja: {
    streakTitle: "🔥 投票{n}日連続の記録が途切れそう！",
    title: "🗳️ 今日のRESCENE投票、まだです！",
    body: "今日の投票が{k}件待っています。今すぐ投票 👉",
  },
  en: {
    streakTitle: "🔥 Your {n}-day voting streak is about to break!",
    title: "🗳️ You haven't voted for RESCENE today!",
    body: "{k} votes are waiting for you today. Go vote now 👉",
  },
} as const;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  // 하는 김에: 공식 유튜브 새 영상 → 갤러리 글 (하루 두 번). 실패해도 투표 알림은 그대로
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      await syncVideoPosts(await getOfficialVideos(0));
    } catch {}
  }
  if (!pushReady()) return NextResponse.json({ error: "push not configured" }, { status: 503 });
  const morning = new URL(request.url).searchParams.get("slot") === "morning";
  const sentColumn = morning ? "last_morning_on" : "last_sent_on";

  const votes = await getDailyVotes("ko");
  if (votes.length === 0) return NextResponse.json({ sent: 0, reason: "no open votes" });

  const db = serviceClient();
  const today = kst(new Date());
  const yesterday = kst(new Date(Date.now() - 86_400_000));
  const fiveDaysAgo = kst(new Date(Date.now() - 5 * 86_400_000));

  const { data: subs, error } = await db
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth, locale, created_at, last_sent_on, last_morning_on");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const userIds = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  if (userIds.length === 0) return NextResponse.json({ sent: 0 });

  const [{ data: checks }, { data: days }] = await Promise.all([
    db.from("vote_checks").select("user_id").eq("day", today).in("user_id", userIds),
    db.from("vote_days").select("user_id, day, streak").gte("day", fiveDaysAgo).in("user_id", userIds).order("day", { ascending: false }),
  ]);
  const votedToday = new Set((checks ?? []).map((c) => c.user_id as string));
  const lastDay = new Map<string, { day: string; streak: number }>();
  for (const d of days ?? []) if (!lastDay.has(d.user_id as string)) lastDay.set(d.user_id as string, { day: String(d.day), streak: Number(d.streak) });

  const targets = (subs ?? [])
    .filter((s) => !votedToday.has(s.user_id as string) && s[sentColumn] !== today)
    // 최근 5일 동안 한 번도 체크 안 했고 켠 지도 5일 넘었으면 그만
    .filter((s) => lastDay.has(s.user_id as string) || kst(new Date(s.created_at as string)) >= fiveDaysAgo)
    .map((s) => {
      const texts = morning ? MORNING : TEXT;
      const t = texts[(s.locale as keyof typeof TEXT) ?? "ko"] ?? texts.ko;
      const last = lastDay.get(s.user_id as string);
      const streak = last && last.day === yesterday ? last.streak : 0;
      const payload: PushPayload = {
        title: streak > 0 ? t.streakTitle.replace("{n}", String(streak)) : t.title,
        body: t.body.replace("{k}", String(votes.length)),
        url: "/votes",
        tag: `vote-${today}${morning ? "-am" : ""}`,
      };
      return { target: { id: s.id as number, endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string }, payload };
    });

  const result = await sendPushes(targets);
  if (targets.length) {
    await db.from("push_subscriptions").update({ [sentColumn]: today }).in("id", targets.map((t) => t.target.id));
  }
  return NextResponse.json({ candidates: targets.length, ...result });
}
