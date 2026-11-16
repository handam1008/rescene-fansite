/** 추천인 티켓 이벤트 (migration 0049). 초대 링크의 ?ref=코드 를 이 기기에 잠깐 기억했다가 로그인하면 넣어 줌 */
export const REF_KEY = "rescene-ref";
/** 코드 등록이 끝나면 window 에 보내는 이벤트 (맨 위 안내가 다시 확인) */
export const REFERRAL_CLAIMED_EVENT = "rescene-referral-claimed";
export const REF_CODE_RE = /^[0-9a-f]{6}$/;
/** 이벤트가 끝나는 때 (코드 넣기·배너 노출) */
export const REFERRAL_END = "2026-11-30T00:00:00+09:00";
export type ClaimResult = "ok" | "already" | "self" | "invalid" | "not_new" | "closed";
export const CLAIM_RESULTS: ClaimResult[] = ["ok", "already", "self", "invalid", "not_new", "closed"];

export type ReferralStatus = {
  invited: number;
  confirmed: number;
  referred_by: string | null;
  my_days: number;
  tickets: number;
  /** 이벤트 기간 출석 일수 (0051) */
  event_days?: number;
  attend_tickets?: number;
  /** X 공유 인증 (0052) */
  shared?: boolean;
  share_ok?: boolean;
  can_claim: boolean;
};

export type ShareResult = "ok" | "already" | "invalid" | "duplicate" | "closed" | "banned";
export const SHARE_RESULTS: ShareResult[] = ["ok", "already", "invalid", "duplicate", "closed", "banned"];
/** X 글 주소 (…/아이디/status/숫자) */
export const X_STATUS_RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]{5,25}(?:[/?#].*)?$/;
