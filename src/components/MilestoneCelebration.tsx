"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/client";

/** 누적 방문자 기념 (VisitorCounter 가 숫자를 받은 뒤 그 숫자가 기준을 넘었을 때만 그려짐) */
export const MILESTONE = 10_000;
/** 감사 띠를 보여주는 마지막 날. 지나면 저절로 안 보임 */
const BANNER_UNTIL = "2026-11-30T23:59:59+09:00";
const FX_KEY = `rescene-milestone-${MILESTONE}-fx`;
const BANNER_KEY = `rescene-milestone-${MILESTONE}-closed`;
const COLORS = ["#8d6ae0", "#f0609f", "#f7c04a", "#5fb4ec", "#ffb6d3", "#b79cf0", "#ffffff"];

/**
 * 1) 폭죽: 브라우저마다 한 번만 약 5초 (움직임 줄이기 설정이면 생략)
 * 2) 감사 띠: 화면 맨 위, 닫으면 다시 안 보임
 */
export default function MilestoneCelebration() {
  const { m } = useI18n();
  const [fx, setFx] = useState(false);
  const [banner, setBanner] = useState(false);

  useEffect(() => {
    if (Date.now() > new Date(BANNER_UNTIL).getTime()) return;
    let seenFx = false;
    let closed = false;
    try {
      seenFx = localStorage.getItem(FX_KEY) === "1";
      closed = localStorage.getItem(BANNER_KEY) === "1";
    } catch {}
    if (!closed) setBanner(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!seenFx && !reduce) {
      setFx(true);
      try {
        localStorage.setItem(FX_KEY, "1");
      } catch {}
    }
  }, []);

  const close = () => {
    setBanner(false);
    try {
      localStorage.setItem(BANNER_KEY, "1");
    } catch {}
  };

  if (typeof document === "undefined" || (!fx && !banner)) return null;
  return createPortal(
    <>
      {fx && <Fireworks onDone={() => setFx(false)} />}
      {banner && (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-[linear-gradient(110deg,#f7c04a,#f0609f,#8d6ae0,#5fb4ec,#f7c04a)] bg-[length:300%_100%] px-10 py-2 text-center text-white shadow-[0_4px_18px_rgba(141,106,224,0.35)] motion-safe:animate-[ticket-border_6s_linear_infinite]"
        >
          <span aria-hidden className="text-lg motion-safe:animate-bounce">🎉</span>
          <p className="text-sm leading-tight font-extrabold [text-shadow:0_1px_2px_rgba(60,20,90,0.35)]">
            {m.top.milestoneTitle}
            <span className="ml-1.5 block font-semibold sm:inline">{m.top.milestoneThanks}</span>
          </p>
          <button
            type="button"
            onClick={close}
            aria-label={m.top.close}
            className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/25 text-sm font-bold hover:bg-white/40"
          >
            ✕
          </button>
        </div>
      )}
    </>,
    document.body,
  );
}

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number };

/** 화면 전체 폭죽 캔버스 (클릭은 그대로 통과). LevelUpCelebration 에서도 씀 */
export function Fireworks({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // 띠를 닫는 등 다른 상태가 바뀌어도 폭죽이 처음부터 다시 터지지 않게 ref 로 들고 있음
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const parts: Particle[] = [];
    const burst = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = w * (0.15 + Math.random() * 0.7);
      const y = h * (0.12 + Math.random() * 0.4);
      const n = 60 + Math.floor(Math.random() * 30);
      const speed = 3 + Math.random() * 3;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        const v = speed * (0.6 + Math.random() * 0.5);
        const max = 55 + Math.random() * 35;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: COLORS[(Math.random() * COLORS.length) | 0], size: 2 + Math.random() * 2 });
      }
    };

    const start = performance.now();
    const DURATION = 5000;
    let nextBurst = 0;
    let raf = 0;
    const tick = (t: number) => {
      const elapsed = t - start;
      if (elapsed < DURATION - 1200 && elapsed >= nextBurst) {
        burst();
        if (Math.random() < 0.5) burst();
        nextBurst = elapsed + 350 + Math.random() * 300;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.06; // 중력
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (elapsed < DURATION || parts.length) raf = requestAnimationFrame(tick);
      else done.current();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />;
}
