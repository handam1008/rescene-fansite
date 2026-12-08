"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { shrinkImage } from "@/lib/image";
import { useViewer } from "@/lib/viewer";
import { buttonClass, FormMessage } from "./ui";

export type ScanCard = { id: number; member: string; title: string; image: string | null };
type Match = { id: number; confidence: "high" | "medium" | "low"; reason: string };

/**
 * 사진으로 포카 찾기: 멤버(필수)·분류(선택)를 고르고 사진을 올리면 /api/pokedex/scan 이 도감 카드 후보를 돌려줌.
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
  const viewer = useViewer();
  const [member, setMember] = useState("");
  const [category, setCategory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [left, setLeft] = useState<number | null>(null);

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
    try {
      const small = await shrinkImage(file, 1024, 0.85);
      const image = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(small);
      });
      const res = await fetch("/api/pokedex/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, member, category: category || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = data.error as string | undefined;
        setError(err === "login" ? m.pokedex.scanLogin : err === "limit" ? m.pokedex.scanLimit : err === "disabled" ? m.pokedex.scanDisabled : m.pokedex.scanError);
        return;
      }
      setMatches(data.matches ?? []);
      if (typeof data.remaining === "number") setLeft(data.remaining);
    } catch {
      setError(m.pokedex.scanError);
    } finally {
      setPending(false);
    }
  }

  const byId = new Map(cards.map((c) => [c.id, c]));
  const chip = (on: boolean) =>
    `border px-3 py-1.5 text-sm font-semibold ${on ? "border-lilac-600 bg-lilac-600 text-white" : "border-lilac-200 bg-surface hover:bg-lilac-50"}`;
  const confLabel = { high: m.pokedex.scanHigh, medium: m.pokedex.scanMedium, low: m.pokedex.scanLow };

  if (viewer === null) return <p className="card p-5 text-sm">{m.pokedex.scanLogin} <Link href="/login?next=/photocards/scan" className="font-semibold text-lilac-700 underline">→</Link></p>;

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
        {left !== null && <p className="text-center text-xs text-ink-soft">{fmt(m.pokedex.scanLeft, { n: left })}</p>}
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
                        <p className="text-xs text-lilac-700">{confLabel[x.confidence]}</p>
                        <p className="text-xs text-ink-soft">{x.reason}</p>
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
    </div>
  );
}
