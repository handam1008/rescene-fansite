import { NextResponse } from "next/server";
import { pushReady, sendPushes, serviceClient } from "@/lib/push";
import { getCurrentUser } from "@/lib/supabase/server";

/** 운영자: 내 기기로 테스트 알림 (푸시 설정이 제대로 됐는지 확인) */
export async function POST() {
  const user = await getCurrentUser();
  if (!user?.isAdmin) return NextResponse.json({ error: "admin only" }, { status: 403 });
  if (!pushReady()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const { data } = await serviceClient().from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", user.id);
  if (!data?.length) return NextResponse.json({ error: "no device" }, { status: 404 });
  const result = await sendPushes(
    data.map((t) => ({ target: t, payload: { title: "🔔 테스트 알림", body: "푸시 알림이 잘 와요! 💜", url: "/admin?tab=stats", tag: "test" } })),
  );
  return NextResponse.json(result);
}
