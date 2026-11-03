import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { SITE_URL } from "@/lib/site-url";
import { supabaseUrl } from "@/lib/supabase/env";

/**
 * 푸시 알림 보내기 (서버 전용, 브라우저 코드에서 import 하지 않기). Vercel 환경 변수 4개가 필요:
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY : 운영자 화면 → 통계 → 푸시 알림 설정에서 만든 값
 *   SUPABASE_SERVICE_ROLE_KEY : Supabase 대시보드의 service_role 키 (절대 코드·채팅에 넣지 않기)
 *   CRON_SECRET : 정해진 시간 알림(Vercel Cron)이 우리 사이트임을 확인하는 아무 긴 문자열
 */
export const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export function pushReady() {
  return Boolean(vapidPublicKey && process.env.VAPID_PRIVATE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** RLS 를 건너뛰는 서버 전용 클라이언트 (알림 대상 조회·만료 구독 정리용) */
export function serviceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY missing");
  return createSupabaseClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type PushTarget = { id: number; endpoint: string; p256dh: string; auth: string };
export type PushPayload = { title: string; body: string; url?: string; tag?: string };

/** 보내고, 이미 사라진 구독(404·410)은 지움. 보낸 수·지운 수를 돌려줌 */
export async function sendPushes(targets: { target: PushTarget; payload: PushPayload }[]) {
  webpush.setVapidDetails(SITE_URL, vapidPublicKey, process.env.VAPID_PRIVATE_KEY ?? "");
  const gone: number[] = [];
  let sent = 0;
  await Promise.all(
    targets.map(async ({ target, payload }) => {
      try {
        await webpush.sendNotification(
          { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
          JSON.stringify(payload),
          { TTL: 6 * 60 * 60, urgency: "normal" },
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(target.id);
      }
    }),
  );
  if (gone.length) await serviceClient().from("push_subscriptions").delete().in("id", gone);
  return { sent, removed: gone.length };
}
