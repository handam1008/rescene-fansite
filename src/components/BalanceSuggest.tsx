"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";

type Suggestion = { id: number; option_a: string; option_b: string; status: "pending" | "accepted" | "rejected"; created_at: string };

/**
 * 밸런스 게임 질문 추천 (0044 SQL). 본인과 운영자만 볼 수 있고, 운영자가 채택하면 경험치 50.
 * 아래에 내가 추천한 질문과 처리 상태를 보여줌
 */
export default function BalanceSuggest() {
  const { m } = useI18n();
  const t = m.balance;
  const [me, setMe] = useState<string | null | undefined>(undefined);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [mine, setMine] = useState<Suggestion[]>([]);

  const loadMine = useCallback(async (userId: string) => {
    const { data } = await createClient()
      .from("balance_suggestions")
      .select("id, option_a, option_b, status, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);
    setMine((data ?? []) as Suggestion[]);
  }, []);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        const id = data.user?.id ?? null;
        setMe(id);
        if (id) loadMine(id);
      });
  }, [loadMine]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending || !me || !a.trim() || !b.trim()) return;
    setPending(true);
    setMessage(undefined);
    const { error } = await createClient().rpc("suggest_balance", { p_a: a, p_b: b, p_note: note || null });
    setPending(false);
    if (error) {
      const msg = error.message ?? "";
      setMessage({ ok: false, text: msg.includes("too many") ? t.sgTooMany : msg.includes("banned") ? t.banned : t.sgError });
      return;
    }
    setA("");
    setB("");
    setNote("");
    setMessage({ ok: true, text: t.sgDone });
    loadMine(me);
  }

  if (me === undefined) return null;

  const input = "min-w-0 flex-1 border border-lilac-200 bg-white px-3 py-2 text-sm focus:border-lilac-500 focus:outline-none";
  const statusLabel = { pending: t.sgPending, accepted: t.sgAccepted, rejected: t.sgRejected };
  const statusClass = { pending: "bg-lilac-100 text-lilac-700", accepted: "bg-emerald-50 text-emerald-700", rejected: "bg-gray-100 text-ink-soft" };

  return (
    <div className="mt-3 border border-lilac-200 bg-lilac-50 p-3">
      <p className="text-sm font-bold">💡 {t.suggest}</p>
      <p className="mt-0.5 text-xs text-ink-soft">{t.sgDesc}</p>

      {me ? (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input value={a} onChange={(e) => setA(e.target.value)} maxLength={60} placeholder={t.sgA} aria-label={t.sgA} className={input} />
            <span className="shrink-0 text-center text-xs font-extrabold text-ink-soft">VS</span>
            <input value={b} onChange={(e) => setB(e.target.value)} maxLength={60} placeholder={t.sgB} aria-label={t.sgB} className={input} />
          </div>
          <div className="flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t.sgNote} aria-label={t.sgNote} className={input} />
            <button
              type="submit"
              disabled={pending || !a.trim() || !b.trim()}
              className="shrink-0 border border-lilac-500 bg-lilac-500 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {pending ? t.posting : t.sgSubmit}
            </button>
          </div>
          {message && (
            <p role="status" className={`text-xs ${message.ok ? "text-lilac-700" : "text-red-600"}`}>
              {message.text}
            </p>
          )}
        </form>
      ) : (
        <Link href="/login?next=/" className="mt-2 inline-block text-sm font-semibold text-lilac-700 hover:underline">
          {t.sgLogin}
        </Link>
      )}

      {mine.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-ink-soft">{t.sgMine}</p>
          <ul className="mt-1 space-y-1 text-xs">
            {mine.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">
                  {s.option_a} <span className="text-ink-soft">vs</span> {s.option_b}
                </span>
                <span className={`shrink-0 px-1.5 font-bold ${statusClass[s.status]}`}>{statusLabel[s.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
