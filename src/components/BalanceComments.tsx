"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { BalanceQuestion } from "@/data/balance";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { countryName, flagOf } from "@/lib/countries";
import { createClient } from "@/lib/supabase/client";
import { needsTranslation } from "@/lib/translate-detect";
import AdminBadge from "./AdminBadge";
import TranslateButton from "./TranslateButton";

type Comment = {
  id: number;
  user_id: string;
  side: "a" | "b" | null;
  content: string;
  created_at: string;
  profiles: { nickname: string; is_admin: boolean; country: string | null } | null;
};

const PAGE = 20;

/**
 * 밸런스 게임 바로 아래 한 줄 댓글 (0043 SQL). 읽기는 누구나, 쓰기는 로그인 회원만.
 * 댓글 옆에 쓴 사람이 고른 쪽(A·B 색)을 붙여서 "누가 어느 편인지" 보이게 함
 */
export default function BalanceComments({ question, mine }: { question: BalanceQuestion; mine: string | null }) {
  const { m, locale } = useI18n();
  const t = m.balance;
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const [me, setMe] = useState<{ id: string; admin: boolean } | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    const { data, count } = await createClient()
      .from("balance_comments")
      .select("id, user_id, side, content, created_at, profiles(nickname, is_admin, country)", { count: "exact" })
      .eq("question_id", question.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    setComments((data ?? []) as unknown as Comment[]);
    setTotal(count ?? 0);
  }, [question.id, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return setMe(null);
      const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
      setMe({ id: user.id, admin: p?.is_admin === true });
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || pending) return;
    setPending(true);
    setError(undefined);
    const { error: err } = await createClient().rpc("add_balance_comment", { p_question: question.id, p_side: mine, p_content: body });
    setPending(false);
    if (err) {
      const msg = err.message ?? "";
      setError(msg.includes("too fast") ? t.tooFast : msg.includes("too many") ? t.tooMany : msg.includes("banned") ? t.banned : t.postError);
      return;
    }
    setText("");
    load();
  }

  async function remove(id: number) {
    if (!window.confirm(t.removeConfirm)) return;
    await createClient().from("balance_comments").delete().eq("id", id);
    load();
  }

  const sideLabel = (s: "a" | "b") => question[s][locale];

  return (
    <div className="mt-4 border-t border-lilac-100 pt-4">
      <h3 className="text-sm font-bold">{fmt(t.commentsTitle, { n: total })}</h3>

      {me ? (
        <form onSubmit={submit} className="mt-2 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            className="min-w-0 flex-1 border border-lilac-200 bg-surface px-3 py-2 text-sm focus:border-lilac-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !text.trim()}
            className="shrink-0 border border-lilac-500 bg-lilac-500 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {pending ? t.posting : t.post}
          </button>
        </form>
      ) : me === null ? (
        <Link href="/login?next=/" className="mt-2 inline-block text-sm font-semibold text-lilac-700 hover:underline">
          {t.login}
        </Link>
      ) : null}
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}

      {comments.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-lilac-100 text-sm">
          {comments.map((c) => (
            <li key={c.id} className="flex items-start gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1 text-xs text-ink-soft">
                  {c.profiles?.is_admin && <AdminBadge label={m.auth.admin} />}
                  {c.profiles?.country && flagOf(c.profiles.country) && (
                    <span title={countryName(c.profiles.country, locale)}>{flagOf(c.profiles.country)}</span>
                  )}
                  <span className="font-semibold text-ink">{c.profiles?.nickname ?? m.home.unknownUser}</span>
                  {c.side && (
                    <span
                      className={`max-w-[12em] truncate px-1.5 text-[11px] font-bold ${c.side === "a" ? "bg-lilac-100 text-lilac-700" : "bg-blush-100 text-[#d9467f]"}`}
                      title={sideLabel(c.side)}
                    >
                      {sideLabel(c.side)}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 break-words whitespace-pre-wrap">{c.content}</p>
                {needsTranslation(c.content, locale) && <TranslateButton kind="balance" id={c.id} />}
              </div>
              {me && (me.id === c.user_id || me.admin) && (
                <button type="button" onClick={() => remove(c.id)} className="shrink-0 text-xs text-ink-soft hover:text-ink">
                  {t.remove}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {total > comments.length && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="mt-2 text-sm font-semibold text-lilac-700 hover:underline">
          {t.more}
        </button>
      )}
    </div>
  );
}
