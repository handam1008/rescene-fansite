"use client";

import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * 세션 시간(방문 한 번에 화면을 보고 있던 시간) 기록 (0026 SQL).
 * 탭마다 무작위 번호 하나와 "본 시간(초)"만 보냄. 다른 탭에 가 있던 시간은 빼고,
 * 30분 넘게 안 보다 돌아오면 새 방문. 탭을 닫아도 보내지도록 keepalive 요청을 씀
 */
const KEY = "rescene-session";
const IDLE_MS = 30 * 60 * 1000;
// Supabase 로그 한도 때문에 5분마다 (화면을 떠날 때·탭을 숨길 때는 바로 보냄)
const BEAT_MS = 5 * 60 * 1000;

type Saved = { id: string; ms: number; lastSeen: number };

let started = false;
let id = "";
let activeMs = 0;
let visibleSince: number | null = null;
let hiddenAt: number | null = null;
let lastSent = 0;

function load(): Saved | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
    return s && typeof s.id === "string" && Date.now() - s.lastSeen < IDLE_MS ? s : null;
  } catch {
    return null;
  }
}

function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, ms: currentMs(), lastSeen: Date.now() } satisfies Saved));
  } catch {}
}

function currentMs() {
  return activeMs + (visibleSince !== null ? Date.now() - visibleSince : 0);
}

function send() {
  const seconds = Math.round(currentMs() / 1000);
  save();
  if (seconds < 1 || seconds === lastSent) return;
  lastSent = seconds;
  try {
    void fetch(`${supabaseUrl}/rest/v1/rpc/record_session`, {
      method: "POST",
      keepalive: true,
      headers: { apikey: supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_id: id, p_seconds: seconds }),
    }).catch(() => {});
  } catch {}
}

function newSession() {
  id = crypto.randomUUID();
  activeMs = 0;
  lastSent = 0;
}

export function startSessionTimer() {
  if (started || typeof document === "undefined") return;
  started = true;
  const saved = load();
  if (saved) {
    id = saved.id;
    activeMs = saved.ms;
    lastSent = Math.round(saved.ms / 1000);
  } else newSession();
  if (document.visibilityState === "visible") visibleSince = Date.now();

  document.addEventListener("visibilitychange", () => {
    const now = Date.now();
    if (document.visibilityState === "hidden") {
      if (visibleSince !== null) activeMs += now - visibleSince;
      visibleSince = null;
      hiddenAt = now;
      send();
    } else {
      if (hiddenAt !== null && now - hiddenAt >= IDLE_MS) newSession();
      hiddenAt = null;
      visibleSince = now;
    }
  });
  window.addEventListener("pagehide", send);
  // 갑자기 꺼져도 대부분 남도록 보고 있는 동안 5분마다
  setInterval(() => {
    if (document.visibilityState === "visible") send();
  }, BEAT_MS);
}
