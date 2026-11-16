"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { PUSH_OPTIN_KEY } from "@/lib/push-optin";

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

/**
 * "투표 알림 받기" 켜기·끄기.
 * variant="banner": 홈 메인용 큰 상자 (비회원은 로그인 안내, 이미 켰거나 막혔으면 숨김)
 */
export default function PushToggle({ className = "", variant = "inline" }: { className?: string; variant?: "inline" | "banner" | "prompt" }) {
  const { m, locale } = useI18n();
  const d = m.daily;
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const PROMPT_KEY = "rescene-push-prompt";
  const [promptHidden, setPromptHidden] = useState(true);
  useEffect(() => {
    if (variant !== "prompt") return;
    try {
      const until = Number(localStorage.getItem(PROMPT_KEY) || 0);
      if (Date.now() < until) return;
    } catch {}
    // 들어오자마자 말고 조금 둘러본 뒤에
    const t = setTimeout(() => setPromptHidden(false), 8000);
    return () => clearTimeout(t);
  }, [variant]);
  function hidePrompt() {
    setPromptHidden(true);
    try {
      localStorage.setItem(PROMPT_KEY, String(Date.now() + 7 * 86_400_000));
    } catch {}
  }

  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => setLoggedIn(Boolean(data.session)));
  }, []);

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

  // 가입할 때 알림에 동의하고 권한도 허용했으면, 로그인 뒤 한 번 저절로 구독 저장 (prompt 는 레이아웃에 항상 있음)
  useEffect(() => {
    if (variant !== "prompt" || !loggedIn || state !== "off") return;
    try {
      if (localStorage.getItem(PUSH_OPTIN_KEY) !== "1" || Notification.permission !== "granted") return;
      localStorage.removeItem(PUSH_OPTIN_KEY);
    } catch {
      return;
    }
    turnOn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, loggedIn, state]);

  if (state === "loading" || state === "notready") return null;

  // 로그인한 회원에게 한 번 뜨는 알림 권유 창 (가입 직후 포함). "나중에"를 누르면 7일 동안 안 뜸
  if (variant === "prompt") {
    if (!loggedIn || state !== "off" || promptHidden) return null;
    return (
      <div role="dialog" aria-label={d.bannerTitle} className="animate-battle-pop fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md border-2 border-lilac-500 bg-surface p-4 shadow-2xl sm:bottom-6">
        <p className="text-base font-extrabold">{d.promptTitle}</p>
        <p className="mt-1 text-xs text-ink-soft">{error ? d.pushError : d.promptDesc}</p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={turnOn}
            disabled={busy}
            className="btn flex-1 border-2 border-lilac-500 bg-lilac-500 py-2 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {busy ? d.pushBusy : d.bannerButton}
          </button>
          <button type="button" onClick={hidePrompt} className="btn border border-lilac-200 bg-surface px-4 py-2 text-sm text-ink-soft">
            {d.promptLater}
          </button>
        </div>
      </div>
    );
  }

  if (variant === "banner") {
    // 이미 켰거나, 막혔거나, 지원 안 하면 메인에서는 안 보여줌 (오늘의 투표 아래 작은 칸에서 안내)
    if (loggedIn === null) return null;
    if (loggedIn && (state === "on" || state === "denied" || state === "unsupported")) return null;
    return (
      <section className={`card flex flex-wrap items-center justify-between gap-3 border-lilac-400 bg-gradient-to-r from-lilac-100 via-white to-blush-100 px-5 py-4 ${className}`}>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-extrabold">{d.bannerTitle}</p>
          <p className="mt-0.5 text-xs text-ink-soft">{error ? d.pushError : state === "ios" ? d.pushIos : d.bannerDesc}</p>
        </div>
        {!loggedIn ? (
          <Link href="/login?next=/" className="btn shrink-0 border-2 border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-extrabold text-white hover:bg-lilac-700">
            {d.bannerLogin}
          </Link>
        ) : (
          state === "off" && (
            <button
              type="button"
              onClick={turnOn}
              disabled={busy}
              className="btn shrink-0 border-2 border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-extrabold text-white hover:bg-lilac-700 disabled:opacity-60"
            >
              {busy ? d.pushBusy : d.bannerButton}
            </button>
          )
        )}
      </section>
    );
  }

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
