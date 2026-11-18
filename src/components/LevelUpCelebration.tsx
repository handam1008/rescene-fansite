"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { levelFor, levelName, levelProgress, levels, type Level } from "@/data/levels";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Fireworks } from "@/components/MilestoneCelebration";
import { CHECKED_IN_EVENT } from "@/lib/member-visit";
import { sfx, unlockAudio } from "@/lib/sfx";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { usePathname } from "@/lib/use-pathname";

/**
 * 레벨 승급 연출 (게임 승급전 느낌).
 * 로그인한 회원의 경험치를 페이지를 옮길 때(최대 5분에 한 번)·출석 직후·창으로 돌아올 때 확인해서,
 * 이 브라우저에 기억해 둔 레벨보다 오르면 전체 화면으로 보여 줌.
 * 이 브라우저에서 처음 확인할 때도 Lv.2 이상이면 지금 레벨 승급 연출을 한 번 보여 줌.
 * 미리 보기: 주소 뒤에 ?levelup=6 (저장 안 함)
 */
const keyOf = (uid: string) => `rescene-level-${uid}`;
const CHECK_GAP = 5 * 60_000; // Supabase 요청 줄이기 (출석 직후에는 바로 확인)

type Promo = { from: Level; to: Level; exp: number | null };

export default function LevelUpCelebration() {
  const pathname = usePathname();
  const [promo, setPromo] = useState<Promo | null>(null);
  const lastCheck = useRef(0);

  const check = useCallback(async (force = false) => {
    if (!isSupabaseConfigured) return;
    if (!force && Date.now() - lastCheck.current < CHECK_GAP) return;
    lastCheck.current = Date.now();
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getSession();
    const uid = auth.session?.user.id;
    if (!uid) return;
    const { data } = await supabase.from("profiles").select("exp").eq("id", uid).maybeSingle();
    if (!data) return;
    const exp = Number(data.exp) || 0;
    const now = levelFor(exp);
    let saved: number | null = null;
    try {
      const v = localStorage.getItem(keyOf(uid));
      saved = v ? Number(v) : null;
      if (saved !== now.level) localStorage.setItem(keyOf(uid), String(now.level));
    } catch {
      return; // 기억할 수 없으면 매번 뜰 수 있어서 생략
    }
    if (saved && now.level > saved) {
      const from = levels.find((l) => l.level === saved) ?? levels[0];
      setPromo({ from, to: now, exp });
    } else if (!saved && now.level >= 2) {
      // 이 브라우저에서 처음 확인: 지금 레벨로 오르는 연출을 한 번 보여 줌 (Lv.1 은 생략)
      setPromo({ from: levels[now.level - 2], to: now, exp });
    }
  }, []);

  // 미리 보기
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("levelup"));
    const to = levels.find((l) => l.level === n);
    if (to && n > 1) setPromo({ from: levels[n - 2], to, exp: null });
  }, []);

  useEffect(() => {
    void check();
  }, [pathname, check]);

  useEffect(() => {
    const force = () => void check(true);
    const focus = () => void check();
    window.addEventListener(CHECKED_IN_EVENT, force);
    window.addEventListener("focus", focus);
    return () => {
      window.removeEventListener(CHECKED_IN_EVENT, force);
      window.removeEventListener("focus", focus);
    };
  }, [check]);

  if (!promo || typeof document === "undefined") return null;
  return createPortal(<Promotion promo={promo} onClose={() => setPromo(null)} />, document.body);
}

/** 1) 지난 엠블럼에 빛이 차오르며 흔들림 → 2) 번쩍! 깨지고 새 엠블럼이 내려앉음 + 폭죽 → 3) 이름·버튼 */
function Promotion({ promo, onClose }: { promo: Promo; onClose: () => void }) {
  const { m, locale } = useI18n();
  const [phase, setPhase] = useState<"charge" | "reveal">("charge");
  const [fx, setFx] = useState(false);
  const { from, to } = promo;
  const top = to.level >= 6;
  const ringFrom = top ? "#f7c04a" : "#b79cf0";
  const ringTo = top ? "#f0609f" : "#f0609f";
  const prog = promo.exp != null ? levelProgress(promo.exp) : null;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    unlockAudio();
    if (reduce) {
      setPhase("reveal");
      return;
    }
    try {
      sfx.charge();
    } catch {}
    const t = setTimeout(() => {
      setPhase("reveal");
      setFx(true);
      try {
        sfx.levelUp();
      } catch {}
      try {
        navigator.vibrate?.([30, 40, 80]);
      } catch {}
    }, 1350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const reveal = phase === "reveal";
  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        data-levelup
        aria-label={`${m.top.levelUpTitle} Lv.${to.level} ${levelName(to, locale)}`}
        className="animate-lvup-fade fixed inset-0 z-[65] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#3a2266_0%,#160d2b_55%,#07040f_100%)] px-6 text-white"
        onClick={reveal ? onClose : undefined}
      >
        {/* 뒤에서 도는 빛줄기 */}
        <div
          aria-hidden
          className={`pointer-events-none absolute top-[42%] left-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${reveal ? "opacity-60" : "opacity-15"}`}
        >
          <div
            className="animate-lvup-rays h-full w-full rounded-full"
            style={{ background: `repeating-conic-gradient(from 0deg, ${ringFrom}55 0deg 6deg, transparent 6deg 20deg)`, maskImage: "radial-gradient(circle, black 0%, transparent 65%)" }}
          />
        </div>

        <p className={`relative mb-6 text-xs font-bold tracking-[0.4em] text-white/60 ${reveal ? "opacity-0" : "animate-lvup-fade"}`}>LEVEL UP</p>

        {/* 엠블럼 */}
        <div className="relative flex h-44 w-44 items-center justify-center">
          {reveal && <span aria-hidden className="animate-lvup-ring absolute inset-0 rounded-full border-4" style={{ borderColor: ringFrom }} />}
          {!reveal ? (
            <div className="animate-lvup-tremble relative flex h-full w-full items-center justify-center">
              <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke={ringFrom}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="440"
                  className="animate-lvup-charge"
                  style={{ filter: `drop-shadow(0 0 8px ${ringFrom})` }}
                />
              </svg>
              <Emblem level={from} dim />
            </div>
          ) : (
            <>
              <div className="animate-lvup-shatter absolute inset-0 flex items-center justify-center" aria-hidden>
                <Emblem level={from} dim />
              </div>
              <div className="animate-lvup-drop relative flex h-full w-full items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full p-[5px]"
                  style={{ background: `conic-gradient(from 180deg, ${ringFrom}, ${ringTo}, ${ringFrom})`, boxShadow: `0 0 40px ${ringFrom}aa, 0 0 90px ${ringTo}55` }}
                >
                  <div className="h-full w-full rounded-full bg-[radial-gradient(circle_at_50%_35%,#4b2d86,#1b1033)]" />
                </div>
                <Emblem level={to} />
              </div>
            </>
          )}
        </div>

        {/* 글자 */}
        <div className="relative mt-8 min-h-[150px] text-center">
          {reveal && (
            <>
              <p
                className="animate-lvup-rise animate-lvup-shine bg-[linear-gradient(110deg,#fff_35%,#f7c04a_50%,#fff_65%)] bg-[length:200%_100%] bg-clip-text text-4xl font-black tracking-wide text-transparent"
                style={{ animationName: "lvup-rise, lvup-shine", animationDuration: "0.5s, 2.4s", animationIterationCount: "1, infinite", animationTimingFunction: "ease-out, linear" }}
              >
                {m.top.levelUpTitle}
              </p>
              <p className="animate-lvup-rise mt-2 text-sm font-semibold text-white/70 [animation-delay:120ms]">
                Lv.{from.level} → <b className="text-white">Lv.{to.level}</b>
              </p>
              <p className="animate-lvup-rise mt-1 text-xl font-extrabold [animation-delay:220ms]">
                {to.emoji} {levelName(to, locale)}
              </p>
              {prog && (
                <p className="animate-lvup-rise mt-2 text-xs text-white/60 [animation-delay:320ms]">
                  {prog.next ? fmt(m.top.levelUpNext, { n: prog.left }) : m.top.levelUpMax}
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="animate-lvup-rise mt-5 rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-8 py-2.5 text-sm font-bold shadow-[0_6px_20px_rgba(240,96,159,0.45)] [animation-delay:420ms] hover:brightness-110"
              >
                {m.top.levelUpOk}
              </button>
            </>
          )}
        </div>

        {reveal && <div aria-hidden className="animate-lvup-flash pointer-events-none absolute inset-0 bg-white" />}
      </div>
      {fx && <Fireworks onDone={() => setFx(false)} />}
    </>
  );
}

function Emblem({ level, dim = false }: { level: Level; dim?: boolean }) {
  return (
    <div className={`relative flex flex-col items-center ${dim ? "opacity-70 grayscale-[40%]" : ""}`}>
      <span className="text-6xl leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.5)]">{level.emoji}</span>
      <span className="mt-2 rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-black tracking-wider">Lv.{level.level}</span>
    </div>
  );
}
