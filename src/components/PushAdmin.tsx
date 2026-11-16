"use client";

import { useState } from "react";
import PushToggle from "./PushToggle";

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/**
 * 운영자: 푸시 알림 설정 도우미. 열쇠는 이 브라우저 안에서만 만들어지고 어디에도 보내지 않음
 * (화면에 보이는 값을 Vercel 환경 변수에 직접 붙여넣기)
 */
export default function PushAdmin({ status }: { status: { publicKey: boolean; privateKey: boolean; serviceRole: boolean; cron: boolean; devices: number; members: number } }) {
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string; cron: string } | null>(null);
  const [test, setTest] = useState<string>();

  async function generate() {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = await crypto.subtle.exportKey("raw", pair.publicKey);
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    setKeys({ publicKey: b64url(pub), privateKey: jwk.d ?? "", cron: b64url(crypto.getRandomValues(new Uint8Array(24))) });
  }

  async function sendTest() {
    setTest("보내는 중…");
    const r = await fetch("/api/push/test", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setTest(r.ok ? `✓ ${j.sent}개 기기로 보냈어요` : `❌ ${j.error ?? r.status}`);
  }

  const ready = status.publicKey && status.privateKey && status.serviceRole && status.cron;
  const row = (ok: boolean, label: string) => (
    <li className="flex justify-between gap-2">
      <span className="font-mono text-xs">{label}</span>
      <span className={ok ? "font-bold text-emerald-700" : "font-bold text-red-600"}>{ok ? "✓ 있음" : "✕ 없음"}</span>
    </li>
  );

  return (
    <section className="space-y-3">
      <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">🔔 푸시 알림 (저녁 투표 알림)</h2>
      <div className="card space-y-3 p-4 text-sm">
        <p>
          알림 받는 회원 <b>{status.members}명</b> · 기기 <b>{status.devices}개</b>. 매일 저녁 8시쯤(한국 시간), 오늘 투표 체크를 안 한 회원에게만 보내요.
        </p>
        <ul className="space-y-1 border border-lilac-100 bg-lilac-50 p-3">
          {row(status.publicKey, "NEXT_PUBLIC_VAPID_PUBLIC_KEY")}
          {row(status.privateKey, "VAPID_PRIVATE_KEY")}
          {row(status.serviceRole, "SUPABASE_SERVICE_ROLE_KEY")}
          {row(status.cron, "CRON_SECRET")}
        </ul>
        {ready ? (
          <div className="space-y-2">
            <p className="font-bold text-emerald-700">✓ 설정 완료! 아래에서 내 기기 알림을 켜고 테스트해 보세요.</p>
            <PushToggle />
            <button type="button" onClick={sendTest} className="btn border border-lilac-500 bg-surface px-3 py-1.5 font-bold text-lilac-700">
              나에게 테스트 알림 보내기
            </button>
            {test && <p className="text-sm font-semibold">{test}</p>}
          </div>
        ) : (
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              아래 버튼으로 열쇠를 만들어요. <b>이 브라우저 안에서만</b> 만들어지고 어디에도 보내지 않아요. 채팅·카톡 등에 붙여넣지 마세요.
              <div className="mt-2">
                <button type="button" onClick={generate} className="btn border-2 border-lilac-500 bg-lilac-500 px-3 py-1.5 font-bold text-white">
                  🔑 열쇠 만들기
                </button>
              </div>
              {keys && (
                <div className="mt-2 space-y-1.5 text-xs">
                  {(
                    [
                      ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", keys.publicKey],
                      ["VAPID_PRIVATE_KEY", keys.privateKey],
                      ["CRON_SECRET", keys.cron],
                    ] as const
                  ).map(([name, value]) => (
                    <div key={name}>
                      <p className="font-mono font-bold">{name}</p>
                      <input readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="w-full border border-lilac-200 bg-surface px-2 py-1 font-mono" />
                    </div>
                  ))}
                  <p className="text-red-600">이 창을 닫으면 사라져요. 아래 2번을 끝낼 때까지 열어 두세요.</p>
                </div>
              )}
            </li>
            <li>
              Vercel → 프로젝트 → <b>Settings → Environment Variables</b>에서 위 3개를 이름 그대로 추가해요. (Environments는 Production 체크)
            </li>
            <li>
              같은 곳에 <b>SUPABASE_SERVICE_ROLE_KEY</b>도 추가해요. 값은 Supabase 대시보드 → Project Settings → API Keys의 <b>service_role</b>(secret) 키예요. 절대 다른 곳에 공유하지 마세요.
            </li>
            <li>
              Vercel → <b>Deployments</b> → 맨 위 배포의 ⋯ → <b>Redeploy</b>를 눌러요. 1~2분 뒤 이 화면을 새로고침하면 ✓로 바뀌어요.
            </li>
          </ol>
        )}
      </div>
    </section>
  );
}
