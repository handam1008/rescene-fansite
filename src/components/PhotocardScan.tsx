"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { embedImage, similarity } from "@/lib/card-embed";
import { cropToFile, detectCards, type Box } from "@/lib/card-detect";
import { shrinkImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import PhotocardSuggest from "./PhotocardSuggest";
import { buttonClass, FormMessage } from "./ui";

export type ScanCard = { id: number; member: string; category: string; title: string; image: string | null };
type Match = { id: number; score: number; level: "high" | "medium" | "low" };
type Piece = { box: Box; key: string };
type Result = { key: string; file: File; preview: string; matches: Match[] };

// DINOv2 점수는 맞는 카드도 0.77~0.84 정도라 절대값 대신 "1등이 2등보다 얼마나 앞서나"로 판단 (시험 사진 기준)
const CLEAR_GAP = 0.05;
const SOME_GAP = 0.02;

/**
 * 사진으로 포카 찾기. 한 사진에 여러 장을 찍어도 됨:
 * 1) 사진 속 카드 위치를 자동으로 찾음 (lib/card-detect) → 빠진 카드는 사진 위를 끌어 직접 자르기, 잘못 잡힌 건 ✕
 * 2) 잘린 카드마다 브라우저 안의 AI(DINOv2)가 도감 사진들과 비교해 후보 3장
 * 사진은 기기 밖으로 나가지 않음. 도감 사진 특징값은 photocard_embeddings. 후보를 누르면 그 카드 페이지에서 인증 신청
 */
export default function PhotocardScan({
  cards,
  members,
  categories,
}: {
  cards: ScanCard[];
  members: { slug: string; name: string }[];
  categories: { id: string; name: string }[];
}) {
  const { m } = useI18n();
  const [member, setMember] = useState("");
  const [category, setCategory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [autoCount, setAutoCount] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [results, setResults] = useState<Result[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // 결과 미리보기 주소 정리
  useEffect(
    () => () => {
      for (const r of results ?? []) URL.revokeObjectURL(r.preview);
    },
    [results],
  );

  async function onImageLoad() {
    const img = imgRef.current;
    if (!img) return;
    setNat({ w: img.naturalWidth, h: img.naturalHeight });
    setDetecting(true);
    try {
      const boxes = await detectCards(img);
      setPieces(boxes.map((box, i) => ({ box, key: `a${i}-${Date.now()}` })));
      setAutoCount(boxes.length);
    } catch {
      setPieces([]);
      setAutoCount(0);
    } finally {
      setDetecting(false);
    }
  }

  // 화면 좌표 → 원본 사진 좌표
  function toNatural(clientX: number, clientY: number) {
    const img = imgRef.current!;
    const r = img.getBoundingClientRect();
    const sx = img.naturalWidth / r.width;
    const sy = img.naturalHeight / r.height;
    return {
      x: Math.min(img.naturalWidth, Math.max(0, (clientX - r.left) * sx)),
      y: Math.min(img.naturalHeight, Math.max(0, (clientY - r.top) * sy)),
    };
  }

  function onPointerDown(e: React.PointerEvent) {
    if (pending || !imgRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const p = toNatural(e.clientX, e.clientY);
    setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag) return;
    const p = toNatural(e.clientX, e.clientY);
    setDrag({ ...drag, x1: p.x, y1: p.y });
  }
  function onPointerUp() {
    if (!drag || !imgRef.current) return;
    const box = { x: Math.min(drag.x0, drag.x1), y: Math.min(drag.y0, drag.y1), w: Math.abs(drag.x1 - drag.x0), h: Math.abs(drag.y1 - drag.y0) };
    setDrag(null);
    // 너무 작은 건 실수로 누른 것
    const min = Math.min(imgRef.current.naturalWidth, imgRef.current.naturalHeight) * 0.06;
    if (box.w < min || box.h < min) return;
    setPieces((ps) => [...ps, { box, key: `m${Date.now()}` }]);
    setResults(null);
  }

  async function run() {
    const img = imgRef.current;
    if (!file || !img || pending) return;
    setPending(true);
    setError(undefined);
    setResults(null);
    setProgress(null);
    try {
      const pool = cards.filter((c) => (!member || c.member === member) && (!category || c.category === category) && c.image);
      const { data, error: dbError } = await createClient()
        .from("photocard_embeddings")
        .select("card_id, vec")
        .in("card_id", pool.map((c) => c.id));
      if (dbError) throw dbError;
      // 찾은 카드가 없으면 사진 전체를 한 장으로
      const list: Piece[] = pieces.length ? pieces : [{ box: { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }, key: "whole" }];
      const out: Result[] = [];
      for (const [i, p] of list.entries()) {
        const crop = await cropToFile(img, p.box, `card-${i + 1}.jpg`);
        const small = await shrinkImage(crop, 640, 0.9);
        const url = URL.createObjectURL(small);
        const v = await embedImage(url, setProgress);
        const ranked = (data ?? [])
          .map((r) => ({ id: r.card_id as number, score: similarity(v, r.vec as string) }))
          .sort((a, b) => b.score - a.score);
        const gap = ranked.length > 1 ? ranked[0].score - ranked[1].score : 1;
        out.push({
          key: p.key,
          file: crop,
          preview: url,
          matches: ranked.slice(0, 3).map((r, j) => ({
            ...r,
            level: j === 0 && gap >= CLEAR_GAP ? "high" : j === 0 && gap >= SOME_GAP ? "medium" : "low",
          })),
        });
        setResults([...out]);
      }
    } catch {
      setError(m.pokedex.scanError);
    } finally {
      setPending(false);
      setProgress(null);
    }
  }

  const byId = new Map(cards.map((c) => [c.id, c]));
  const chip = (on: boolean) =>
    `border px-3 py-1.5 text-sm font-semibold ${on ? "border-lilac-500 bg-lilac-500 text-white" : "border-lilac-200 bg-surface hover:bg-lilac-50"}`;
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">{m.pokedex.scanMember}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(member === "")} onClick={() => setMember("")}>
              {m.pokedex.scanAnyMember}
            </button>
            {members.map((x) => (
              <button key={x.slug} type="button" className={chip(member === x.slug)} onClick={() => setMember(x.slug)}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(category === "")} onClick={() => setCategory("")}>
            {m.pokedex.scanAnyCat}
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" className={chip(category === c.id)} onClick={() => setCategory(c.id)}>
              {c.name}
            </button>
          ))}
        </div>

        {preview && (
          <div className="space-y-2">
            <div
              className="relative mx-auto w-fit touch-none select-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => setDrag(null)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 내 기기 사진 미리보기 */}
              <img ref={imgRef} src={preview} alt="" onLoad={onImageLoad} draggable={false} className="block max-h-[70vh] max-w-full object-contain" />
              {nat &&
                pieces.map((p, i) => (
                  <div
                    key={p.key}
                    className="absolute border-2 border-lilac-500 bg-lilac-500/10"
                    style={{ left: pct(p.box.x, nat.w), top: pct(p.box.y, nat.h), width: pct(p.box.w, nat.w), height: pct(p.box.h, nat.h) }}
                  >
                    <span className="absolute left-0 top-0 bg-lilac-500 px-1 text-xs font-bold text-white">{i + 1}</span>
                    <button
                      type="button"
                      aria-label="✕"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        setPieces((ps) => ps.filter((x) => x.key !== p.key));
                        setResults(null);
                      }}
                      className="absolute right-0 top-0 bg-white/90 px-1.5 text-xs font-bold text-ink"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              {nat && drag && (
                <div
                  className="absolute border-2 border-dashed border-blush-400"
                  style={{
                    left: pct(Math.min(drag.x0, drag.x1), nat.w),
                    top: pct(Math.min(drag.y0, drag.y1), nat.h),
                    width: pct(Math.abs(drag.x1 - drag.x0), nat.w),
                    height: pct(Math.abs(drag.y1 - drag.y0), nat.h),
                  }}
                />
              )}
            </div>
            <p className="text-center text-xs font-semibold">
              {detecting ? m.pokedex.scanDetecting : pieces.length ? fmt(m.pokedex.scanFound, { n: pieces.length }) : autoCount !== null ? m.pokedex.scanWhole : ""}
            </p>
            <p className="text-center text-xs text-ink-soft">{m.pokedex.scanCropHint}</p>
          </div>
        )}

        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-lilac-300 bg-lilac-50 p-5 text-center hover:bg-lilac-100 dark:bg-transparent">
          {preview ? (
            <span className="text-sm font-semibold">{m.pokedex.scanPhoto}</span>
          ) : (
            <>
              <span className="text-3xl" aria-hidden>📷</span>
              <span className="text-sm font-semibold">{m.pokedex.scanPhoto}</span>
              <span className="text-xs text-ink-soft">{m.pokedex.scanPhotoHint}</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) {
                setFile(f);
                setNat(null);
                setPieces([]);
                setAutoCount(null);
                setResults(null);
              }
            }}
          />
        </label>
        <p className="text-xs text-ink-soft">{m.pokedex.scanPrivacy}</p>
        <FormMessage error={error} />
        <button type="button" onClick={run} disabled={pending || !file || detecting} className={`${buttonClass} w-full`}>
          {pending ? m.pokedex.scanRunning : m.pokedex.scanRun}
        </button>
        {progress !== null && progress < 100 && <p className="text-center text-xs text-ink-soft">{fmt(m.pokedex.scanModel, { n: progress })}</p>}
      </section>

      {results?.map((r, i) => (
        <section key={r.key} className="card space-y-3 p-5">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- 잘라낸 내 사진 */}
            <img src={r.preview} alt="" className="h-24 w-auto border border-lilac-200 object-contain" />
            <p className="font-semibold">
              {results.length > 1 && <span className="mr-1 text-lilac-700">{fmt(m.pokedex.scanCardN, { n: i + 1 })} ·</span>}
              {r.matches.length ? m.pokedex.scanResult : m.pokedex.scanNone}
            </p>
          </div>
          {r.matches.length > 0 && (
            <ul className="grid grid-cols-3 gap-3">
              {r.matches.map((x) => {
                const c = byId.get(x.id);
                if (!c) return null;
                return (
                  <li key={x.id}>
                    <Link href={`/photocards/${c.id}`} prefetch={false} target="_blank" className="block border border-lilac-200 p-2 hover:bg-lilac-50">
                      {c.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.image} alt="" className="aspect-[55/85] w-full object-cover" />
                      ) : (
                        <div className="flex aspect-[55/85] w-full items-center justify-center bg-lilac-100 text-xs text-ink-soft">?</div>
                      )}
                      <p className="mt-1 text-xs font-semibold">{c.title}</p>
                      <p className="text-xs text-lilac-700">{x.level === "high" ? m.pokedex.scanHigh : x.level === "medium" ? m.pokedex.scanMedium : m.pokedex.scanLow}</p>
                      <p className="mt-1 text-xs font-semibold text-lilac-700 underline">{m.pokedex.scanOpen}</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <PhotocardSuggest file={r.file} member={member} members={members} />
        </section>
      ))}
    </div>
  );
}
