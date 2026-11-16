"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { login, signup, type FormState } from "@/app/[locale]/auth/actions";
import { useI18n } from "@/i18n/client";
import NicknameInput from "./NicknameInput";
import SignupConsent, { PushAskDialog, requiredOk, type Consents } from "./SignupConsent";
import { askPushPermission } from "@/lib/push-optin";
import { buttonClass, FormMessage, inputClass } from "./ui";

export default function AuthForm({
  mode,
  next,
  initialError,
  social,
}: {
  mode: "login" | "signup";
  next?: string;
  initialError?: string;
  /** 위에 보여줄 소셜 로그인 버튼 */
  social?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    mode === "login" ? login : signup,
    initialError ? { error: initialError } : undefined,
  );
  const isSignup = mode === "signup";
  const t = useI18n().m.authPage;
  const formRef = useRef<HTMLFormElement>(null);
  const bypass = useRef(false);
  const [consent, setConsent] = useState<Consents>({ age: false, privacy: false, rules: false, push: false });
  const [asking, setAsking] = useState(false);
  const [consentError, setConsentError] = useState(false);

  function submitNow() {
    bypass.current = true;
    formRef.current?.requestSubmit();
  }

  /** 가입: 필수 동의 확인 → 알림 동의면 권한 요청, 아니면 알림 권유 창 한 번 */
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!isSignup) return;
    if (bypass.current) {
      bypass.current = false;
      return;
    }
    e.preventDefault();
    if (!requiredOk(consent)) {
      setConsentError(true);
      return;
    }
    setConsentError(false);
    if (consent.push) {
      await askPushPermission();
      submitNow();
    } else {
      setAsking(true);
    }
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="card space-y-4 p-6">
      {social}
      {next && <input type="hidden" name="next" value={next} />}

      {isSignup && (
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t.nickname}</span>
          <NicknameInput />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t.email}</span>
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t.password}</span>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className={inputClass}
          placeholder={isSignup ? t.passwordPlaceholder : undefined}
        />
      </label>

      <FormMessage error={state?.error} message={state?.message} />

      {isSignup && (
        <>
          <SignupConsent value={consent} onChange={(c) => (setConsent(c), requiredOk(c) && setConsentError(false))} />
          {consentError && <p className="text-sm font-bold text-rose-600">{t.errConsent}</p>}
          <p className="text-xs leading-relaxed text-ink-soft">
            {t.agreeBefore}
            <Link href="/privacy" className="underline hover:text-ink">
              {t.agreeLink}
            </Link>
            {t.agreeAfter}
          </p>
        </>
      )}
      {asking && (
        <PushAskDialog
          onYes={async () => {
            flushSync(() => {
              setConsent((c) => ({ ...c, push: true }));
              setAsking(false);
            });
            await askPushPermission();
            submitNow();
          }}
          onNo={() => {
            setAsking(false);
            submitNow();
          }}
        />
      )}

      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? t.wait : isSignup ? t.signupButton : t.loginButton}
      </button>

      {!isSignup && (
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="text-ink-soft underline hover:text-ink">
            {t.forgot}
          </Link>
        </p>
      )}

      <p className="text-center text-sm text-ink-soft">
        {isSignup ? (
          <>
            {t.haveAccount}
            <Link href="/login" className="font-semibold text-lilac-700 underline">
              {t.loginTitle}
            </Link>
          </>
        ) : (
          <>
            {t.firstTime}
            <Link href="/signup" className="font-semibold text-lilac-700 underline">
              {t.signupTitle}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
