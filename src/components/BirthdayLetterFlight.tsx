"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NOTE_COLORS } from "@/data/birthday-papers";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";

export type FlightNote = { id: number; content: string; color: number; sticker: string; nickname: string };

/** 화면에 띄울 쪽지 수 (나머지는 개수로만) */
const MAX_NOTES = 18;
const TOTAL = 10.5;
const STAGE_H = 760;
const CONFETTI_COLORS = ["#f0609f", "#8d6ae0", "#ffd59e", "#7fd1ff", "#9be3c0"];

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t: number) => Math.pow(clamp(t), 3);

/**
 * 생일 롤링페이퍼 쪽지들이 봉투에 모여 날아가는 모션 (버튼을 눌러야 재생).
 * 쪽지가 위·아래에 붙음 → 하나씩 가운데 봉투로 → 봉인 → 날개 달고 날아감 → 축하 문구·색종이.
 * 라이브러리 없이 requestAnimationFrame 으로 스타일만 바꿈. 움직임 줄이기 설정이면 마지막 장면만 보여 줌
 */
export default function BirthdayLetterFlight({
  notes,
  total,
  name,
  kicker,
  onClose,
}: {
  notes: FlightNote[];
  total: number;
  name: string;
  kicker: string;
  onClose: () => void;
}) {
  const { m } = useI18n();
  const t = m.bday;
  const shown = useMemo(() => notes.slice(0, MAX_NOTES), [notes]);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef<(HTMLDivElement | null)[]>([]);
  const envRef = useRef<SVGSVGElement>(null);
  const flapRef = useRef<SVGGElement>(null);
  const sealRef = useRef<SVGGElement>(null);
  const wingsRef = useRef<SVGGElement>(null);
  const countRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);
  const confRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);

  // 배치·흔들림 값은 한 번만 (다시 보기도 같은 배치)
  const layoutRef = useRef<{ x: number; y: number; r: number; delay: number; fly: number }[]>([]);
  const confRef = useRef<{ x: number; vx: number; vy: number; r: number; vr: number }[]>([]);

  const makeLayout = useCallback(
    (w: number) => {
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const cw = Math.min(124, (w - 32) / 3);
      const gap = (w - cw * 3) / 4;
      const half = Math.ceil(shown.length / 2);
      // 쪽지가 많으면 줄 간격을 줄여 위(92~)·아래(470~) 칸 안에 들어가게
      const rowsTop = Math.ceil(half / 3);
      const rowsBottom = Math.ceil((shown.length - half) / 3);
      const stepTop = Math.min(78, 240 / Math.max(1, rowsTop));
      const stepBottom = Math.min(78, 230 / Math.max(1, rowsBottom));
      layoutRef.current = shown.map((_, i) => {
        const top = i < half;
        const k = top ? i : i - half;
        const col = k % 3;
        const row = Math.floor(k / 3);
        return {
          x: gap + col * (cw + gap) + (rnd() - 0.5) * 10,
          y: (top ? 92 + row * stepTop : 470 + row * stepBottom) + (rnd() - 0.5) * 12,
          r: (rnd() - 0.5) * 18,
          delay: i * Math.min(0.06, 1 / Math.max(1, shown.length)),
          fly: 2.6 + i * Math.min(0.11, 2 / Math.max(1, shown.length)),
        };
      });
      confRef.current = Array.from({ length: 60 }, () => ({ x: rnd() * w, vx: (rnd() - 0.5) * 80, vy: 120 + rnd() * 160, r: rnd() * 360, vr: (rnd() - 0.5) * 600 }));
      return cw;
    },
    [shown],
  );
  const [noteW, setNoteW] = useState(124);

  useEffect(() => {
    const stage = stageRef.current;
    const scene = sceneRef.current;
    if (!stage || !scene) return;
    // 760px 높이 기준 장면을 화면 높이에 맞춰 통째로 줄임
    const sc = Math.min(1, stage.clientHeight / STAGE_H);
    const w = stage.clientWidth / sc;
    scene.style.width = `${w}px`;
    scene.style.transform = `scale(${sc})`;
    setNoteW(makeLayout(w));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = trailRef.current!;
    canvas.width = w;
    canvas.height = STAGE_H;
    const cx = canvas.getContext("2d")!;
    const L = layoutRef.current;
    const n = L.length;
    const EX = w / 2 - 75;
    const EY = 310;
    const lastIn = (n ? L[n - 1].fly : 2.6) + 0.7;

    function frame(time: number) {
      let inside = 0;
      L.forEach((e, i) => {
        const el = noteRefs.current[i];
        if (!el) return;
        const appear = ease((time - 0.2 - e.delay) / 0.45);
        const k = clamp((time - e.fly) / 0.7);
        const p = easeIn(k);
        if (k >= 1) inside++;
        const tx = EX;
        const ty = EY + 20;
        const x = e.x + (tx - e.x) * p + Math.sin(p * Math.PI) * (e.x < w / 2 ? -40 : 40);
        const y = e.y + (ty - e.y) * p - Math.sin(p * Math.PI) * 60;
        const bob = Math.sin(time * 2 + e.delay * 20) * 3 * (1 - p);
        const s = (0.6 + 0.4 * appear) * (1 - 0.75 * p);
        el.style.transform = `translate(${x}px,${y + bob}px) rotate(${e.r * (1 - p) + p * 180}deg) scale(${s})`;
        el.style.opacity = String(appear * (1 - clamp((k - 0.85) / 0.15)));
      });
      const envIn = ease((time - 2.2) / 0.5);
      const close = ease((time - lastIn - 0.05) / 0.45);
      const sealIn = ease((time - lastIn - 0.4) / 0.3);
      const lift = time - (lastIn + 1.0);
      let ex = EX;
      let ey = EY;
      let er = 0;
      let es = envIn;
      const gulp = L.some((e) => time > e.fly + 0.6 && time < e.fly + 0.78) ? 1.06 : 1;
      if (lift > 0) {
        const f = easeIn(lift / 1.8);
        ex = EX + Math.sin(lift * 5) * 6 * (1 - f) + f * (w * 0.55);
        ey = EY - Math.sin((clamp(lift / 0.35) * Math.PI) / 2) * 14 - f * (EY + 260);
        er = -8 * clamp(lift / 0.3) - f * 18;
        es = 1 - 0.55 * f;
      }
      if (envRef.current) {
        envRef.current.style.transform = `translate(${ex}px,${ey}px) rotate(${er}deg) scale(${es * gulp})`;
        envRef.current.style.opacity = String(envIn);
      }
      flapRef.current?.setAttribute("transform", `translate(0 16) scale(1 ${-1 + 2 * close}) translate(0 -16)`);
      sealRef.current?.setAttribute("opacity", String(sealIn));
      sealRef.current?.setAttribute("transform", `translate(75 62) scale(${0.4 + 0.6 * sealIn + (sealIn > 0 && sealIn < 1 ? 0.2 * Math.sin(sealIn * Math.PI) : 0)})`);
      const wingT = clamp((lift + 0.2) / 0.3);
      wingsRef.current?.setAttribute("opacity", String(wingT));
      wingsRef.current?.setAttribute("transform", `translate(75 50) scale(1 ${1 - 0.35 * Math.abs(Math.sin(time * 18)) * wingT}) translate(-75 -50)`);
      // 반짝이 꼬리
      cx.clearRect(0, 0, w, STAGE_H);
      if (lift > 0) {
        for (let i = 0; i < 26; i++) {
          const lt = lift - i * 0.035;
          if (lt <= 0) break;
          const f = easeIn(lt / 1.8);
          cx.globalAlpha = (1 - i / 26) * 0.8;
          cx.fillStyle = i % 2 ? "#ffd59e" : "#f9a8d4";
          cx.beginPath();
          cx.arc(EX + 75 + f * (w * 0.55) + Math.sin(i * 1.7) * 8, EY + 60 - f * (EY + 260) + 20 + i * 1.5, Math.max(0.5, 4 - i * 0.12), 0, 7);
          cx.fill();
        }
        cx.globalAlpha = 1;
      }
      if (countRef.current) {
        const shownTotal = Math.max(total, n);
        const packed = n ? Math.round((inside / n) * shownTotal) : 0;
        countRef.current.textContent = time > 2.4 && lift < 0.2 ? fmt(t.flyCounting, { n: packed, total: shownTotal }) : "";
        countRef.current.style.opacity = String(clamp((time - 2.4) / 0.3) * (1 - clamp(lift / 0.3)));
      }
      if (topRef.current) topRef.current.style.opacity = String(1 - clamp((lift - 0.6) / 0.4));
      const endT = clamp((lift - 1.5) / 0.5);
      if (endRef.current) {
        endRef.current.style.opacity = String(endT);
        endRef.current.style.transform = `translateY(${(1 - ease(endT)) * 16}px)`;
      }
      confRef.current.forEach((c, i) => {
        const el = confRefs.current[i];
        if (!el) return;
        const ct = lift - 1.4 - (i % 10) * 0.03;
        if (ct <= 0) {
          el.style.opacity = "0";
          return;
        }
        el.style.opacity = String(1 - clamp((ct - 2.2) / 0.6));
        el.style.transform = `translate(${c.x + c.vx * ct}px,${-20 + c.vy * ct}px) rotate(${c.r + c.vr * ct}deg)`;
      });
    }

    setDone(false);
    if (reduce) {
      frame(lastIn + 1.0 + 3.5);
      setDone(true);
      return;
    }
    let start: number | null = null;
    let raf = 0;
    const end = lastIn + 1.0 + 4;
    const loop = (now: number) => {
      if (start == null) start = now;
      const time = (now - start) / 1000;
      frame(time);
      if (time < Math.max(TOTAL, end)) raf = requestAnimationFrame(loop);
      else setDone(true);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run, makeLayout, total, t.flyCounting]);

  // Esc 로 닫기, 뒤 화면 스크롤 막기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={fmt(t.flyTitle, { name })} className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2a1f45]/60 backdrop-blur-sm">
      <div
        ref={stageRef}
        className="relative h-[min(760px,100dvh)] w-full max-w-[430px] overflow-hidden text-[#3b2f5c]"
        style={{ background: "radial-gradient(120% 80% at 50% 0%, #fff6e6 0%, #fdf2ff 55%, #f7efff 100%)" }}
      >
        <div ref={sceneRef} className="absolute top-0 left-0 origin-top-left" style={{ height: STAGE_H }}>
          <canvas ref={trailRef} className="pointer-events-none absolute inset-0" />
          <div ref={topRef} className="pointer-events-none absolute inset-x-0 top-7 px-4 text-center">
            <p className="text-[13px] font-bold tracking-[0.08em] text-[#8d6ae0]">{kicker}</p>
            <p className="mt-1.5 text-[22px] font-black">{fmt(t.flyTitle, { name })}</p>
          </div>
          <div ref={countRef} className="absolute top-[428px] left-1/2 -translate-x-1/2 text-[15px] font-black whitespace-nowrap text-[#7a6f96]" />
          {shown.length === 0 && <p className="absolute inset-x-0 top-[200px] text-center text-sm text-[#7a6f96]">{t.flyEmpty}</p>}
          {shown.map((nt, i) => (
            <div
              key={nt.id}
              ref={(el) => {
                noteRefs.current[i] = el;
              }}
              className="absolute top-0 left-0 rounded-[10px] px-2.5 pt-2 pb-2 text-[12px] leading-snug opacity-0 shadow-[0_6px_16px_rgba(80,50,140,.13)] will-change-transform"
              style={{ width: noteW, backgroundColor: NOTE_COLORS[nt.color] ?? NOTE_COLORS[0] }}
            >
              <span aria-hidden className="absolute -top-2.5 -right-1.5 text-xl">
                {nt.sticker}
              </span>
              <span className="font-semibold break-words">{nt.content.replace(/\s+/g, " ").slice(0, 22) + (nt.content.length > 22 ? "…" : "")}</span>
              <span className="mt-1 block truncate text-[10.5px] font-bold text-[#7a6f96]">from. {nt.nickname}</span>
            </div>
          ))}
          <svg ref={envRef} viewBox="0 0 150 104" aria-hidden className="absolute top-0 left-0 h-[104px] w-[150px] overflow-visible opacity-0 will-change-transform">
            <defs>
              <linearGradient id="fly-env" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff8ec" />
                <stop offset="1" stopColor="#ffe7c2" />
              </linearGradient>
            </defs>
            <g ref={wingsRef} opacity="0">
              <path d="M8 40 C-30 10,-34 52,4 62 Z" fill="#fff" stroke="#e9d9ff" strokeWidth="2" />
              <path d="M142 40 C180 10,184 52,146 62 Z" fill="#fff" stroke="#e9d9ff" strokeWidth="2" />
            </g>
            <rect x="3" y="14" width="144" height="88" rx="9" fill="url(#fly-env)" stroke="#f3cf95" strokeWidth="2" />
            <path d="M3 96 L75 52 L147 96" fill="none" stroke="#f3cf95" strokeWidth="2" />
            <g ref={flapRef}>
              <path d="M5 16 L75 66 L145 16 Z" fill="#ffeccc" stroke="#f3cf95" strokeWidth="2" strokeLinejoin="round" />
            </g>
            <g ref={sealRef} opacity="0" transform="translate(75 62)">
              <circle r="13" fill="#f0609f" />
              <path d="M0 5 C-9 -2,-6 -9,-1 -6 L0 -5 L1 -6 C6 -9,9 -2,0 5Z" fill="#fff" />
            </g>
          </svg>
          <div ref={endRef} className="pointer-events-none absolute inset-x-0 top-[300px] px-4 text-center opacity-0">
            <p className="text-[28px] font-black">{fmt(t.flyDone, { name })}</p>
            <p className="mt-2.5 text-[15px] font-bold text-[#7a6f96]">{fmt(t.flyDoneSub, { n: Math.max(total, shown.length), name })}</p>
            <p className="mt-3.5 inline-block rounded-full bg-gradient-to-r from-[#8d6ae0] to-[#f0609f] px-3.5 py-1.5 text-sm font-black text-white">{t.flyGoal}</p>
          </div>
          {Array.from({ length: 60 }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                confRefs.current[i] = el;
              }}
              aria-hidden
              className="absolute top-0 left-0 h-3 w-2 rounded-[2px] opacity-0"
              style={{ backgroundColor: CONFETTI_COLORS[i % 5] }}
            />
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label={t.flyClose} className="absolute top-3 right-3 z-10 rounded-full bg-white/80 px-3 py-1 text-sm font-bold text-[#7a6f96] shadow">
          ✕
        </button>
        {done && (
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white px-5 py-2 text-sm font-bold text-[#8d6ae0] shadow-[0_4px_14px_rgba(80,50,140,.15)]"
          >
            {t.flyReplay}
          </button>
        )}
      </div>
    </div>
  );
}
