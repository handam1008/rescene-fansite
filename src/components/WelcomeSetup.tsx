"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { nicknameFormatOk } from "@/lib/nickname";
import { countryOptions, flagOf } from "@/lib/countries";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { usePathname } from "@/lib/use-pathname";
import NicknameInput from "./NicknameInput";
import { buttonClass, FormMessage, inputClass } from "./ui";

/**
 * 처음 로그인한 회원에게 닉네임·나라 정하기 팝업.
 * - 소셜 가입이라 닉네임을 아직 안 정했거나(nickname_set = false), 나라를 안 골랐으면 띄움
 * - 다 정했으면 이 브라우저에 기억해서 다시 DB 에 묻지 않음. "나중에"는 7일 동안 안 띄움
 * - 로그인·가입·내 정보 화면에서는 안 띄움
 */
const doneKey = (uid: string) => `rescene-welcome-done-${uid}`;
const laterKey = (uid: string) => `rescene-welcome-later-${uid}`;
const LATER_MS = 7 * 24 * 60 * 60 * 1000;
const SKIP = ["/login", "/signup", "/account", "/auth", "/forgot-password"];

type Need = { uid: string; nickname: string; needNick: boolean; country: string | null };

export default function WelcomeSetup() {
  const pathname = usePathname();
  const [need, setNeed] = useState<Need | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || need || SKIP.some((p) => pathname.startsWith(p))) return;
    let alive = true;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return;
      try {
        if (localStorage.getItem(doneKey(uid)) === "1") return;
        if (Date.now() - Number(localStorage.getItem(laterKey(uid)) ?? 0) < LATER_MS) return;
        // 이번 탭에서 이미 확인했으면 페이지를 옮겨도 다시 묻지 않음
        if (sessionStorage.getItem(doneKey(uid)) === "1") return;
        sessionStorage.setItem(doneKey(uid), "1");
      } catch {
        return;
      }
      const { data: p } = await supabase.from("profiles").select("nickname, nickname_set, country").eq("id", uid).maybeSingle();
      if (!alive || !p) return;
      const needNick = p.nickname_set === false;
      if (!needNick && p.country) {
        try {
          localStorage.setItem(doneKey(uid), "1");
        } catch {}
        return;
      }
      setNeed({ uid, nickname: String(p.nickname ?? ""), needNick, country: p.country ?? null });
    })();
    return () => {
      alive = false;
    };
  }, [pathname, need]);

  if (!need || typeof document === "undefined") return null;
  return createPortal(<Dialog need={need} onClose={() => setNeed(null)} />, document.body);
}

function Dialog({ need, onClose }: { need: Need; onClose: () => void }) {
  const { m, locale } = useI18n();
  const t = m.welcome;
  const guess = locale === "ko" ? "KR" : locale === "ja" ? "JP" : "";
  const [country, setCountry] = useState(need.country ?? guess);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  function later() {
    try {
      localStorage.setItem(laterKey(need.uid), String(Date.now()));
    } catch {}
    onClose();
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(undefined);
    // 사이트 전체 캐시를 새로 만들지 않도록 브라우저에서 바로 저장 (내 닉네임·나라만 바꿀 수 있음, 0009·0042)
    const supabase = createClient();
    const a = m.authPage;
    const patch: { nickname?: string; country?: string | null } = {};
    if (need.needNick) {
      const nickname = String(new FormData(e.currentTarget).get("nickname") ?? "").trim();
      const fail = (msg: string) => {
        setPending(false);
        setError(msg);
      };
      if (!nicknameFormatOk(nickname)) return fail(fmt(a.errNickRule, { rule: a.nickRule }));
      const { data: ok } = await supabase.rpc("nickname_available", { n: nickname });
      if (ok === false) return fail(a.errNickUnavailable);
      patch.nickname = nickname;
    }
    if (country) patch.country = country;
    if (Object.keys(patch).length) {
      const { error: err } = await supabase.from("profiles").update(patch).eq("id", need.uid);
      if (err) {
        setPending(false);
        return setError(err.code === "23505" ? a.errNickInUse : m.account.countryError);
      }
    }
    try {
      localStorage.setItem(doneKey(need.uid), "1");
    } catch {}
    setPending(false);
    onClose();
    // 헤더 닉네임·국기가 바로 바뀌게
    window.location.reload();
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t.title} className="fixed inset-0 z-[62] flex items-end justify-center bg-ink/40 p-3 sm:items-center">
      <form onSubmit={submit} className="animate-battle-pop w-full max-w-md rounded-2xl border-2 border-lilac-300 bg-surface p-5 shadow-2xl">
        <h2 className="text-lg font-extrabold text-lilac-700">{t.title}</h2>
        <p className="mt-1 text-sm whitespace-pre-line text-ink-soft">{need.needNick ? t.desc : t.descCountry}</p>

        {need.needNick && (
          <label className="mt-4 block">
            <span className="mb-1 block text-xs font-bold text-ink-soft">{t.nickname}</span>
            <NicknameInput defaultValue={need.nickname.startsWith("user_") ? "" : need.nickname} />
          </label>
        )}

        <label className="mt-4 block">
          <span className="mb-1 block text-xs font-bold text-ink-soft">{t.country}</span>
          <select value={country} onChange={(e) => setCountry(e.target.value)} className={`${inputClass} w-full`}>
            <option value="">{m.account.countryNone}</option>
            {countryOptions(locale).map((c) => (
              <option key={c.code} value={c.code}>
                {flagOf(c.code)} {c.name}
              </option>
            ))}
          </select>
        </label>

        <FormMessage error={error} />
        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" onClick={later} className="px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink">
            {t.later}
          </button>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? t.saving : t.save}
          </button>
        </div>
      </form>
    </div>
  );
}
