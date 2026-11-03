"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";

/** VAPID 공개 키 (Vercel 환경 변수, 공개해도 되는 값) */
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type State = "loading" | "unsupported" | "ios" | "notready" | "denied" | "off" | "on";

function keyBytes(base64url: string) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  return navigator.serviceWorker.register("/sw.js");
}

/** "투표 알림 받기" 켜기·끄기 (로그인한 회원만 보여주기) */
export default function PushToggle({ className = "" }: { className?: string }) {
  const { m, locale } = useI18n();
  const d = m.daily;
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      if (!PUBLIC_KEY) return setState("notready");
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState(ios && !standalone ? "ios" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setBusy(true);
    setError(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) }));
      const json = sub.toJSON();
      const { error: saveError } = await createClient().rpc("save_push_subscription", {
        p_endpoint: sub.endpoint,
        p_p256dh: json.keys?.p256dh ?? "",
        p_auth: json.keys?.auth ?? "",
        p_locale: locale,
      });
      if (saveError) throw saveError;
      setState("on");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "notready") return null;
  const note = state === "ios" ? d.pushIos : state === "denied" ? d.pushDenied : state === "unsupported" ? d.pushUnsupported : d.pushDesc;
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 border border-dashed border-lilac-300 bg-lilac-50 px-3 py-2 ${className}`}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{d.pushTitle}</p>
        <p className="text-[11px] text-ink-soft">{error ? d.pushError : note}</p>
      </div>
      {state === "off" && (
        <button
          type="button"
          onClick={turnOn}
          disabled={busy}
          className="btn shrink-0 border-2 border-lilac-500 bg-lilac-500 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? d.pushBusy : d.pushOn}
        </button>
      )}
      {state === "on" && (
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-bold text-emerald-700">{d.pushOnNow}</span>
          <button type="button" onClick={turnOff} disabled={busy} className="text-xs text-ink-soft underline">
            {d.pushOff}
          </button>
        </span>
      )}
    </div>
  );
}
