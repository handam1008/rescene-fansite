"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLAIM_RESULTS, REFERRAL_CLAIMED_EVENT, REF_CODE_RE, REF_KEY, REFERRAL_END, type ClaimResult } from "@/lib/referral";

/**
 * 초대 링크(?ref=코드)로 들어오면 코드를 이 기기에 기억하고, 로그인된 상태가 되면 claim_referral 로 한 번 넣어 줌.
 * 결과가 정해지면(성공·이미 넣음·안 되는 코드 등) 기억한 코드를 지움. 화면에는 아무것도 그리지 않음
 */
export default function ReferralCapture() {
  useEffect(() => {
    if (Date.now() >= new Date(REFERRAL_END).getTime()) return;
    let code: string | null = null;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("ref")?.trim().toLowerCase();
      if (fromUrl && REF_CODE_RE.test(fromUrl)) localStorage.setItem(REF_KEY, fromUrl);
      code = localStorage.getItem(REF_KEY);
    } catch {
      return;
    }
    if (!code || !REF_CODE_RE.test(code)) return;
    const supabase = createClient();
    (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const { data, error } = await supabase.rpc("claim_referral", { p_code: code });
      if (error || !CLAIM_RESULTS.includes(data as ClaimResult)) return;
      try {
        localStorage.removeItem(REF_KEY);
      } catch {}
      if (data === "ok") window.dispatchEvent(new Event(REFERRAL_CLAIMED_EVENT));
    })();
  }, []);
  return null;
}
