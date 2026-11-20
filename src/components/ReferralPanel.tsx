"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { CLAIM_RESULTS, REFERRAL_CLAIMED_EVENT, REF_KEY, SHARE_RESULTS, X_STATUS_RE, type ClaimResult, type ShareResult } from "@/lib/referral";

/** 내 초대 링크 복사·공유 버튼 */
export function ReferralLink({ url }: { url: string }) {
  const { m } = useI18n();
  const e = m.event;
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && !!navigator.share), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div>
      <p className="text-xs font-bold text-ink-soft">{e.myLink}</p>
      <p className="mt-1 border border-lilac-200 bg-surface px-3 py-2 font-mono text-sm break-all select-all">{url}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="btn border-2 border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-bold text-white hover:bg-lilac-700">
          {copied ? `✅ ${e.copied}` : `📋 ${e.copy}`}
        </button>
        {canShare && (
          <button
            type="button"
            onClick={() => navigator.share({ text: e.shareText, url }).catch(() => {})}
            className="btn border-2 border-lilac-300 bg-surface px-4 py-2 text-sm font-bold text-lilac-700"
          >
            📤 {e.share}
          </button>
        )}
      </div>
    </div>
  );
}

/** 새로 가입한 회원이 초대 코드를 직접 넣는 칸 */
export function ReferralCodeForm({ onDone }: { onDone?: () => void } = {}) {
  const { m } = useI18n();
  const e = m.event;
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REF_KEY);
      if (saved) setCode(saved);
    } catch {}
  }, []);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    const { data, error } = await createClient().rpc("claim_referral", { p_code: code.trim() });
    setBusy(false);
    const r = !error && CLAIM_RESULTS.includes(data as ClaimResult) ? (data as ClaimResult) : null;
    setMsg({ ok: r === "ok", text: r ? e.claim[r] : e.claim.error });
    if (r) {
      try {
        localStorage.removeItem(REF_KEY);
      } catch {}
    }
    if (r === "ok") window.dispatchEvent(new Event(REFERRAL_CLAIMED_EVENT));
    if (r === "ok" || r === "already") {
      if (onDone) onDone();
      else router.refresh();
    }
  }

  return (
    <form onSubmit={submit} className="border border-blush-200 bg-blush-50 p-4">
      <p className="font-bold">{e.codeTitle}</p>
      <p className="mt-0.5 text-xs text-ink-soft">{e.codeDesc}</p>
      <div className="mt-2 flex gap-2">
        <input
          value={code}
          onChange={(x) => setCode(x.target.value)}
          maxLength={6}
          placeholder={e.codePlaceholder}
          aria-label={e.codeTitle}
          className="w-32 border border-lilac-200 bg-surface px-3 py-2 font-mono text-sm"
        />
        <button type="submit" disabled={busy || code.trim().length !== 6} className="btn border-2 border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          {e.codeSubmit}
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm font-bold ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>}
    </form>
  );
}

/** X 공유 인증: 트윗 창 열기 → 올린 글 주소 넣기 (0052) */
export function ShareForm({ url, shared, ok, onDone }: { url: string; shared: boolean; ok: boolean; onDone?: () => void }) {
  const { m } = useI18n();
  const e = m.event;
  const router = useRouter();
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(e.shareTweet)}&url=${encodeURIComponent(url)}`;

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    const { data, error } = await createClient().rpc("submit_event_share", { p_url: link.trim() });
    setBusy(false);
    const r = !error && SHARE_RESULTS.includes(data as ShareResult) ? (data as ShareResult) : null;
    setMsg({ ok: r === "ok", text: r ? e.shareResult[r] : e.shareResult.error });
    if (r === "ok" || r === "already") {
      if (onDone) onDone();
      else router.refresh();
    }
  }

  return (
    <section className="card border-sky-300 p-5">
      <h2 className="font-bold">{e.shareTitle}</h2>
      {shared ? (
        <p className={`mt-2 text-sm font-bold ${ok ? "text-emerald-700" : "text-rose-600"}`}>{ok ? e.shareDone : e.shareRejected}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-soft">{e.shareDesc}</p>
          <a
            href={intent}
            target="_blank"
            rel="noopener noreferrer"
            className="btn mt-3 inline-block border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-white dark:border-white dark:bg-white dark:text-black"
          >
            𝕏 {e.shareX}
          </a>
          <form onSubmit={submit} className="mt-3">
            <label className="text-xs font-bold text-ink-soft" htmlFor="share-url">
              {e.shareUrlLabel}
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="share-url"
                type="url"
                value={link}
                onChange={(x) => setLink(x.target.value)}
                maxLength={300}
                placeholder={e.shareUrlPlaceholder}
                className="min-w-0 flex-1 border border-lilac-200 bg-surface px-3 py-2 text-sm"
              />
              <button type="submit" disabled={busy || !X_STATUS_RE.test(link.trim())} className="btn border-2 border-lilac-500 bg-lilac-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {e.shareSubmit}
              </button>
            </div>
          </form>
        </>
      )}
      {msg && <p className={`mt-2 text-sm font-bold ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>{msg.text}</p>}
    </section>
  );
}
