import { NextResponse } from "next/server";
import { pushReady, sendPushes, serviceClient, type PushPayload } from "@/lib/push";

/**
 * 사이트 알림(댓글·답글·문의 답변·운영자 메시지)을 휴대폰 푸시로도 보냄.
 * DB 의 notifications 에 새 줄이 생기면 트리거(0040_push_notifications.sql)가 { id } 만 담아 여기로 POST 함.
 *
 * 비밀 값 없이 열려 있지만, 만든 지 10분 안 된 알림을 딱 한 번(pushed_at 이 비어 있을 때)만 보내므로
 * 누가 아무 번호로 불러도 원래 갈 알림이 한 번 가는 것 말고는 아무 일도 안 생김.
 */
export const dynamic = "force-dynamic";

const TEXT = {
  ko: {
    comment: "💬 {a}님이 내 글에 댓글을 남겼어요",
    reply: "↩️ {a}님이 내 댓글에 답글을 달았어요",
    inquiry: "📮 운영자가 내 문의에 답변했어요",
    inquiryBody: "문의 화면에서 답변을 확인해 보세요.",
    inquiryNew: "📮 새 문의가 왔어요 ({a})",
    adminMessage: "📢 운영자 메시지",
    someone: "누군가",
  },
  ja: {
    comment: "💬 {a}さんがあなたの投稿にコメントしました",
    reply: "↩️ {a}さんがあなたのコメントに返信しました",
    inquiry: "📮 管理者がお問い合わせに返信しました",
    inquiryBody: "お問い合わせ画面で返信を確認してください。",
    inquiryNew: "📮 新しいお問い合わせ（{a}）",
    adminMessage: "📢 管理者からのメッセージ",
    someone: "誰か",
  },
  en: {
    comment: "💬 {a} commented on your post",
    reply: "↩️ {a} replied to your comment",
    inquiry: "📮 The admin replied to your message",
    inquiryBody: "Check the reply on the contact page.",
    inquiryNew: "📮 New message from {a}",
    adminMessage: "📢 Message from the admin",
    someone: "Someone",
  },
} as const;

const clip = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};

export async function POST(request: Request) {
  if (!pushReady()) return NextResponse.json({ error: "push not configured" }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = Number(body?.id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const db = serviceClient();
  // 한 번만: 아직 안 보냈고 10분 안에 생긴 알림이면 "보냄"으로 표시하면서 가져옴
  const { data: claimed, error } = await db
    .from("notifications")
    .update({ pushed_at: new Date().toISOString() })
    .eq("id", id)
    .is("pushed_at", null)
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString())
    .select("user_id, type, post_id, comment_id, actor_id, inquiry_id, message")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!claimed) return NextResponse.json({ sent: 0 });

  const [{ data: subs }, { data: actor }, { data: comment }, { data: post }, { data: inquiry }] = await Promise.all([
    db.from("push_subscriptions").select("id, endpoint, p256dh, auth, locale").eq("user_id", claimed.user_id),
    claimed.actor_id ? db.from("profiles").select("nickname").eq("id", claimed.actor_id).maybeSingle() : Promise.resolve({ data: null }),
    claimed.comment_id ? db.from("comments").select("content").eq("id", claimed.comment_id).maybeSingle() : Promise.resolve({ data: null }),
    claimed.post_id ? db.from("posts").select("title").eq("id", claimed.post_id).maybeSingle() : Promise.resolve({ data: null }),
    // 운영자에게 가는 새 문의 알림이면 문의 내용 앞부분을 보여줌
    claimed.type === "inquiry_new" && claimed.inquiry_id
      ? db.from("inquiries").select("content").eq("id", claimed.inquiry_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!subs?.length) return NextResponse.json({ sent: 0 });

  const type = claimed.type as string;
  const targets = subs.map((s) => {
    const t = TEXT[(s.locale as keyof typeof TEXT) ?? "ko"] ?? TEXT.ko;
    const who = clip((actor?.nickname as string | undefined) || t.someone, 20);
    const payload: PushPayload =
      type === "admin_message"
        ? { title: t.adminMessage, body: clip(String(claimed.message ?? ""), 120), url: "/notifications", tag: `admin-message-${id}` }
        : type === "inquiry"
        ? { title: t.inquiry, body: t.inquiryBody, url: "/contact", tag: `inquiry-${id}` }
        : type === "inquiry_new"
          ? { title: t.inquiryNew.replace("{a}", who), body: clip(String(inquiry?.content ?? ""), 80), url: "/admin?tab=inquiries", tag: `inquiry-new-${id}` }
          : {
            title: (type === "reply" ? t.reply : t.comment).replace("{a}", who),
            body: clip(String(comment?.content ?? post?.title ?? ""), 80),
            url: claimed.post_id ? `/board/${claimed.post_id}` : "/notifications",
            tag: `notice-${id}`,
          };
    return { target: { id: s.id as number, endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string }, payload };
  });
  return NextResponse.json(await sendPushes(targets));
}
