import { NextResponse } from "next/server";
import { pushReady, sendPushes, serviceClient } from "@/lib/push";
import { r2StorageUsage } from "@/lib/r2";

/**
 * Cloudflare R2 사용량 점검 (vercel.json 의 crons, 하루 한 번).
 * Cloudflare 무료 계정에는 사용량 알림·지출 상한이 없어서, 무료 한도의 절반을 넘으면 운영자에게 푸시로 알림.
 * 넘어 있는 동안은 매일 알림 → 정리하거나 아래 ALERT_RATIO 를 올릴 때까지 계속 옴.
 *
 * - 저장 용량: R2 키(R2_ACCOUNT_ID 등)로 두 버킷 목록을 읽어 합산. 목록 1000개당 Class A 1번이라 비용 거의 없음
 * - 요청 수(Class A·B): CLOUDFLARE_ANALYTICS_TOKEN (권한 Account Analytics: Read) 이 있을 때만.
 *   계정 전체·이번 달(UTC 1일부터) 합계. Cloudflare 청구 주기와 며칠 다를 수 있어 대략적인 값
 * - R2 키가 없으면(전환 전) 아무것도 안 하고 skipped
 *
 * 무료 한도·분류는 https://developers.cloudflare.com/r2/pricing/ 기준 (2026-12 확인).
 */
export const dynamic = "force-dynamic";

const GB = 1024 ** 3;
const FREE = { storageBytes: 10 * GB, classA: 1_000_000, classB: 10_000_000 };
/** 무료 한도의 이 비율을 넘으면 알림 */
const ALERT_RATIO = 0.5;

/** 요금이 안 붙는 요청 */
const FREE_ACTIONS = new Set(["DeleteObject", "DeleteBucket", "AbortMultipartUpload"]);
/** Class B (읽기 쪽). 나머지는 모두 Class A 로 셈 (모르는 종류는 비싼 쪽으로 잡음) */
const CLASS_B_ACTIONS = new Set([
  "HeadBucket",
  "HeadObject",
  "GetObject",
  "UsageSummary",
  "GetBucketEncryption",
  "GetBucketLocation",
  "GetBucketCors",
  "GetBucketLifecycleConfiguration",
]);

const kst = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

/** 이번 달 Class A·B 요청 수. 토큰이 없거나 실패하면 null */
async function monthOperations(): Promise<{ classA: number; classB: number } | { error: string } | null> {
  const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  if (!token || !accountId) return null;
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const query = `query($a: string!, $s: Time, $e: Time) {
    viewer { accounts(filter: { accountTag: $a }) {
      r2OperationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $s, datetime_leq: $e }) {
        sum { requests }
        dimensions { actionType }
      }
    } }
  }`;
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${token.trim()}`, "content-type": "application/json" },
    body: JSON.stringify({ query, variables: { a: accountId, s: start.toISOString(), e: now.toISOString() } }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as {
    data?: { viewer?: { accounts?: { r2OperationsAdaptiveGroups?: { sum: { requests: number }; dimensions: { actionType: string } }[] }[] } };
    errors?: { message: string }[] | null;
  } | null;
  const groups = json?.data?.viewer?.accounts?.[0]?.r2OperationsAdaptiveGroups;
  if (!res.ok || !groups) return { error: json?.errors?.[0]?.message ?? `http ${res.status}` };
  let classA = 0;
  let classB = 0;
  for (const g of groups) {
    const action = g.dimensions.actionType;
    if (FREE_ACTIONS.has(action)) continue;
    if (CLASS_B_ACTIONS.has(action)) classB += g.sum.requests;
    else classA += g.sum.requests;
  }
  return { classA, classB };
}

const pct = (used: number, limit: number) => Math.round((used / limit) * 100);

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) {
    return NextResponse.json({ skipped: "R2 not configured" });
  }

  let buckets: Awaited<ReturnType<typeof r2StorageUsage>>;
  let ops: Awaited<ReturnType<typeof monthOperations>>;
  try {
    [buckets, ops] = await Promise.all([r2StorageUsage(), monthOperations()]);
  } catch (e) {
    console.error("r2-usage", e);
    return NextResponse.json({ error: "r2 usage check failed" }, { status: 502 });
  }
  const storageBytes = buckets.reduce((n, b) => n + b.bytes, 0);

  const over: string[] = [];
  if (storageBytes >= FREE.storageBytes * ALERT_RATIO) {
    over.push(`저장 ${(storageBytes / GB).toFixed(2)}GB (무료 10GB의 ${pct(storageBytes, FREE.storageBytes)}%)`);
  }
  if (ops && !("error" in ops)) {
    if (ops.classA >= FREE.classA * ALERT_RATIO) over.push(`쓰기(Class A) ${ops.classA.toLocaleString("ko-KR")}회 (${pct(ops.classA, FREE.classA)}%)`);
    if (ops.classB >= FREE.classB * ALERT_RATIO) over.push(`읽기(Class B) ${ops.classB.toLocaleString("ko-KR")}회 (${pct(ops.classB, FREE.classB)}%)`);
  }

  const report = {
    buckets,
    storage: { bytes: storageBytes, percent: pct(storageBytes, FREE.storageBytes) },
    operations: ops ?? "CLOUDFLARE_ANALYTICS_TOKEN 없음 (요청 수는 점검 안 함)",
    over,
  };
  if (ops && "error" in ops) console.error("r2-usage analytics", ops.error);
  if (over.length === 0) return NextResponse.json({ ...report, alerted: 0 });

  console.warn("r2-usage over", over);
  if (!pushReady()) return NextResponse.json({ ...report, alerted: 0, error: "push not configured" });

  // 운영자의 푸시 구독에만 보냄
  const db = serviceClient();
  const { data: admins } = await db.from("profiles").select("id").eq("is_admin", true);
  const adminIds = (admins ?? []).map((a) => a.id as string);
  if (adminIds.length === 0) return NextResponse.json({ ...report, alerted: 0 });
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", adminIds);
  const today = kst(new Date());
  const result = await sendPushes(
    (subs ?? []).map((s) => ({
      target: { id: s.id as number, endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string },
      payload: {
        title: "⚠️ R2 사용량이 무료 한도의 절반을 넘었어요",
        body: `${over.join(" · ")} — Cloudflare 대시보드 R2 에서 확인해 주세요`,
        url: "/admin",
        tag: `r2-usage-${today}`,
      },
    })),
  );
  return NextResponse.json({ ...report, alerted: result.sent, removed: result.removed });
}
