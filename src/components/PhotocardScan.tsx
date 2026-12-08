"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { shrinkImage } from "@/lib/image";
import { embedImage, similarity } from "@/lib/card-embed";
import { createClient } from "@/lib/supabase/client";
import PhotocardSuggest from "./PhotocardSuggest";
import { buttonClass, FormMessage } from "./ui";

export type ScanCard = { id: number; member: string; category: string; title: string; image: string | null };
type Match = { id: number; score: number; level: "high" | "medium" | "low" };

// DINOv2 점수는 맞는 카드도 0.77~0.84 정도라 절대값 대신 "1등이 2등보다 얼마나 앞서나"로 판단 (시험 사진 기준)
const CLEAR_GAP = 0.05;
const SOME_GAP = 0.02;

/**
 * 사진으로 포카 찾기: 멤버(필수)·분류(선택)를 고르고 사진을 올리면 브라우저 안의 AI(DINOv2)가 도감 사진들과 비교해 후보를 고름.
 * 사진은 기기 밖으로 나가지 않음. 도감 사진 특징값은 photocard_embeddings (0070)
 * 후보를 누르면 그 카드 페이지로 가서 평소처럼 인증 신청 (관리자 승인 흐름 그대로)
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
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function run() {
    if (!file || !member || pending) return;
    setPending(true);
    setError(undefined);
    setMatches(null);
    setProgress(null);
    try {
      const pool = cards.filter((c) => c.member === member && (!category || c.category === category) && c.image);
      const { data, error: dbError } = await createClient()
        .from("photocard_embeddings")
        .select("card_id, vec")
        .in("card_id", pool.map((c) => c.id));
      if (dbError) throw dbError;
      const url = URL.createObjectURL(await shrinkImage(file, 640, 0.9));
      try {
        const v = await embedImage(url, setProgress);
        const ranked = (data ?? [])
          .map((r) => ({ id: r.card_id as number, score: similarity(v, r.vec as string) }))
          .sort((a, b) => b.score - a.score);
        const gap = ranked.length > 1 ? ranked[0].score - ranked[1].score : 1;
        setMatches(
          ranked.slice(0, 3).map((r, i) => ({
            ...r,
            level: i === 0 && gap >= CLEAR_GAP ? "high" : i === 0 && gap >= SOME_GAP ? "medium" : "low",
          })),
        );
      } finally {
        URL.revokeObjectURL(url);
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

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">{m.pokedex.scanMember}</p>
          <div className="flex flex-wrap gap-2">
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
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-lilac-300 bg-lilac-50 p-5 text-center hover:bg-lilac-100 dark:bg-transparent">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="max-h-64 object-contain" />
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
                setMatches(null);
              }
            }}
          />
        </label>
        <p className="text-xs text-ink-soft">{m.pokedex.scanPrivacy}</p>
        <FormMessage error={error} />
        <button type="button" onClick={run} disabled={pending || !file || !member} className={`${buttonClass} w-full`}>
          {pending ? m.pokedex.scanRunning : m.pokedex.scanRun}
        </button>
        {progress !== null && progress < 100 && <p className="text-center text-xs text-ink-soft">{fmt(m.pokedex.scanModel, { n: progress })}</p>}
      </section>

      {matches && (
        <section className="card p-5">
          {matches.length === 0 ? (
            <p className="text-sm">{m.pokedex.scanNone}</p>
          ) : (
            <>
              <p className="mb-3 font-semibold">{m.pokedex.scanResult}</p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {matches.map((x) => {
                  const c = byId.get(x.id);
                  if (!c) return null;
                  return (
                    <li key={x.id}>
                      <Link href={`/photocards/${c.id}`} prefetch={false} className="block border border-lilac-200 p-2 hover:bg-lilac-50">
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
            </>
          )}
        </section>
      )}
      {matches && <PhotocardSuggest key={file?.name ?? ""} file={file} member={member} />}
    </div>
  );
}
