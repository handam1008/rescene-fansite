"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

export type Consents = { age: boolean; privacy: boolean; rules: boolean; push: boolean };
export const requiredOk = (c: Consents) => c.age && c.privacy && c.rules;

/** 회원가입 동의 목록: 맨 위 전체 동의, 필수 3개, 선택(투표·이벤트 알림) */
export default function SignupConsent({ value, onChange }: { value: Consents; onChange: (c: Consents) => void }) {
  const t = useI18n().m.authPage;
  const all = value.age && value.privacy && value.rules && value.push;
  const box = "size-4 shrink-0 accent-lilac-500";
  const Row = ({ k, label, href, req }: { k: keyof Consents; label: string; href?: string; req: boolean }) => (
    <label className="flex items-center gap-2 py-1.5 text-sm">
      <input type="checkbox" className={box} checked={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.checked })} />
      <span className="min-w-0 flex-1">
        {label} <span className={req ? "font-semibold text-lilac-600" : "text-ink-soft"}>{req ? t.required : t.optional}</span>
      </span>
      {href && (
        <Link href={href} target="_blank" className="shrink-0 text-xs text-ink-soft underline">
          {t.view}
        </Link>
      )}
    </label>
  );
  return (
    <div className="border border-lilac-200 bg-lilac-50/60 px-3 py-2">
      <label className="flex items-center gap-2 border-b border-lilac-200 pb-2 text-sm font-extrabold">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-lilac-500"
          checked={all}
          onChange={(e) => onChange({ age: e.target.checked, privacy: e.target.checked, rules: e.target.checked, push: e.target.checked })}
        />
        {t.consentAll}
      </label>
      <div className="pt-1">
        <Row k="age" label={t.consentAge} req />
        <Row k="privacy" label={t.consentPrivacy} href="/privacy" req />
        <Row k="rules" label={t.consentRules} href="/board/rules" req />
        <Row k="push" label={t.consentPush} req={false} />
        <p className="pb-1 pl-6 text-xs text-ink-soft">{t.consentPushDesc}</p>
      </div>
      <input type="hidden" name="consent_age" value={value.age ? "on" : ""} />
      <input type="hidden" name="consent_privacy" value={value.privacy ? "on" : ""} />
      <input type="hidden" name="consent_rules" value={value.rules ? "on" : ""} />
      <input type="hidden" name="consent_push" value={value.push ? "on" : ""} />
    </div>
  );
}

/** 필수만 고르고 가입을 누르면 한 번 뜨는 알림 권유 창 */
export function PushAskDialog({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const t = useI18n().m.authPage;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={t.pushAskTitle}>
      <div className="animate-battle-pop w-full max-w-sm border-2 border-lilac-500 bg-surface p-6 text-center shadow-2xl">
        <p className="text-4xl" aria-hidden>
          🔔
        </p>
        <p className="mt-2 text-lg font-extrabold">{t.pushAskTitle}</p>
        <ul className="mt-3 space-y-1 text-sm text-ink-soft">
          {t.pushAskBody.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onNo} className="btn border-2 border-lilac-200 bg-surface py-2.5 text-sm font-bold text-ink-soft">
            {t.pushAskNo}
          </button>
          <button type="button" onClick={onYes} className="btn border-2 border-lilac-500 bg-lilac-500 py-2.5 text-sm font-bold text-white">
            {t.pushAskYes}
          </button>
        </div>
      </div>
    </div>
  );
}
