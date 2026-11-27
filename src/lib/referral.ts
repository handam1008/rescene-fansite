/** 추천인 티켓 이벤트 (migration 0049). 초대 링크의 ?ref=코드 를 이 기기에 잠깐 기억했다가 로그인하면 넣어 줌 */
export const REF_KEY = "rescene-ref";
/** 코드 등록이 끝나면 window 에 보내는 이벤트 (맨 위 안내가 다시 확인) */
export const REFERRAL_CLAIMED_EVENT = "rescene-referral-claimed";
export const REF_CODE_RE = /^[0-9a-f]{6}$/;
/** 이벤트가 끝나는 때 (코드 넣기·배너 노출) */
export const REFERRAL_END = "2026-12-14T00:00:00+09:00"; // 0054: 12/13 까지 연장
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
  /** 갤러리 일일 퀘스트 (0054): 받은 티켓 수, 오늘 추천한 글 수 */
  vote_tickets?: number;
  today_votes?: number;
  /** 받은 추천 (0055): 11/14 이후 내 글이 받은 추천 수, 그걸로 받은 티켓(최대 10) */
  received_votes?: number;
  recv_tickets?: number;
  /** 오늘(한국 날짜) 받은 추천 수 (0066) */
  today_received?: number;
  /** 리센느 수능 (0059): 등급 티켓 (1등급 5 · 2등급 3 · 3등급 1, 지금 순위 기준) */
  suneung_tickets?: number;
  can_claim: boolean;
};

export type ShareResult = "ok" | "already" | "invalid" | "duplicate" | "closed" | "banned";
export const SHARE_RESULTS: ShareResult[] = ["ok", "already", "invalid", "duplicate", "closed", "banned"];
/** X 글 주소 (…/아이디/status/숫자) */
export const X_STATUS_RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]{5,25}(?:[/?#].*)?$/;
