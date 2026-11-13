/**
 * 사이트 전체에서 쓰는 데이터 타입.
 *
 * 나중에 Supabase로 옮길 때 각 타입이 그대로 테이블 1개가 되도록 설계했습니다.
 *   Comeback → comebacks 테이블 (teasers는 comeback_teasers 테이블 또는 jsonb 컬럼)
 *   Song     → songs 테이블 (streamingLinks는 jsonb 컬럼)
 *   Vote     → votes 테이블 (links, steps는 jsonb 컬럼)
 * 날짜는 모두 ISO 8601 문자열(예: "2026-12-01T18:00:00+09:00")로 저장합니다.
 * Supabase의 timestamptz 컬럼도 이 형식으로 주고받습니다.
 */

/** 샘플 데이터 여부. true면 화면에 "예시" 뱃지가 붙습니다. */
type SampleFlag = {
  isSample?: boolean;
};

export type TeaserEvent = {
  /** 공개 일시 (ISO 8601) */
  date: string;
  /** 예: "콘셉트 포토 1", "MV 티저" */
  title: string;
};

export type Comeback = SampleFlag & {
  id: string;
  albumTitle: string;
  /** 예: "미니 3집" */
  albumType: string;
  titleTrack: string;
  /** 발매 일시 (ISO 8601). D-day 카운트다운 기준 */
  releaseDate: string;
  description?: string;
  /** 수록곡 순서대로 (선택) */
  tracklist?: string[];
  /** 출처 기사·공지 링크 (선택) */
  sourceUrl?: string;
  teasers: TeaserEvent[];
  /** 일본어·영어 설명·수록곡·티저 제목 (teasers 는 같은 순서로). 앨범 종류는 자동 번역 */
  i18n?: Partial<Record<"ja" | "en", { description?: string; tracklist?: string[]; teasers?: string[] }>>;
};

export type StreamingPlatform =
  | "melon"
  | "genie"
  | "bugs"
  | "flo"
  | "vibe"
  | "spotify"
  | "apple_music"
  | "youtube_music";

export type StreamingLink = {
  platform: StreamingPlatform;
  url: string;
};

export type Song = SampleFlag & {
  id: string;
  title: string;
  album: string;
  /** 발매일 (ISO 8601). 가장 최근 날짜가 "최신곡"으로 표시됩니다 */
  releaseDate: string;
  /**
   * 유튜브 영상 ID. 주소가 https://www.youtube.com/watch?v=ABCDEFG 라면 "ABCDEFG".
   * 비워두면 영상 자리에 안내 문구가 나옵니다.
   */
  youtubeId?: string;
  /** 뮤직비디오가 아직 없을 때 대신 보여줄 사진 (public/ 아래 주소) */
  image?: string;
  streamingLinks: StreamingLink[];
};

export type VoteLink = {
  /** 버튼에 표시될 이름. 예: "OO 앱" */
  label: string;
  url: string;
};

export type Vote = SampleFlag & {
  id: string;
  /** 시상식·프로그램 이름 */
  awardName: string;
  /** 부문. 예: "신인상" */
  category?: string;
  /** 투표 시작/마감 일시 (ISO 8601) */
  startDate: string;
  /** 시작 시각을 모르면 true: 기간에 "~ 마감"만 표시 (startDate는 정렬·상태 계산용) */
  startUnknown?: boolean;
  endDate: string;
  links: VoteLink[];
  /** 투표 방법을 순서대로 */
  steps: string[];
  note?: string;
  /** 꼭 지켜야 할 주의 사항 (카드 맨 위에 크게 표시. 예: 광고는 끝까지 보기) */
  alert?: string;
  /** 연합: 리센느 팬덤이 다른 팬덤과 서로 표를 주기로 한 부문 (총공팀 공지 기준) */
  allies?: VoteAlly[];
  /** 일본어·영어 (없는 칸은 한국어 그대로) */
  i18n?: Partial<Record<"ja" | "en", { awardName?: string; category?: string; steps?: string[]; note?: string; alert?: string }>>;
};

export type VoteAlly = {
  /** 부문 (한국어) */
  category: string;
  /** 표를 줄 팀 */
  team: string;
  /** 인증할 때 쓰는 해시태그 */
  hashtag?: string;
  i18n?: Partial<Record<"ja" | "en", string>>;
};

export type VoteStatus = "upcoming" | "ongoing" | "ended";

/* ───────── 2단계: Supabase 테이블 (supabase/migrations/0001_init.sql) ───────── */

export type Author = {
  id?: string;
  nickname: string;
  /** supabase/migrations/0003 실행 전에는 없을 수 있음 */
  collected_count?: number;
  is_admin?: boolean;
  /** 도감 첫 제공 장수와 기여 순위 (0006) */
  contributed_count?: number;
  contributor_rank?: number | null;
  /** 퀴즈 배틀 이번 주 순위(1~3)와 그 주의 월요일, 명예의 전당 1등 여부 (0022) */
  quiz_rank?: number | null;
  quiz_rank_week?: string | null;
  quiz_fame?: boolean;
  /** 리마인 경험치 (0031) */
  exp?: number;
  /** 본인이 고른 나라 코드 (KR, JP …, 0042) */
  country?: string | null;
} | null;

export type PostSummary = {
  id: number;
  title: string;
  created_at: string;
  /** supabase/migrations/0002 실행 전에는 없을 수 있음 */
  view_count?: number;
  image_paths?: string[];
  /** 갤러리 카테고리·영상 (0029) */
  category?: string;
  video_path?: string | null;
  /** 유튜브·X 링크 (0033) */
  embed_url?: string | null;
  /** 멤버 게시판 글이면 멤버 slug (0003) */
  member?: string | null;
  /** 추천 수와 숨김 상태 (0007). 숨긴 글은 글쓴이·운영자 목록에만 보임 */
  like_count?: number;
  hidden_at?: string | null;
  profiles: Author;
  comments: { count: number }[];
};

export type Post = {
  id: number;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  view_count?: number;
  image_paths?: string[];
  category?: string;
  video_path?: string | null;
  embed_url?: string | null;
  /** 운영자가 공지로 고정한 글 */
  is_notice?: boolean;
  member?: string | null;
  /** 추천·비추천·신고 수와 숨김 상태 (0007) */
  like_count?: number;
  dislike_count?: number;
  report_count?: number;
  hidden_at?: string | null;
  hidden_reason?: HiddenReason | null;
  restored_at?: string | null;
  /** 글쓴이가 마지막으로 고친 때 (0010) */
  edited_at?: string | null;
  profiles: Author;
};

export type HiddenReason = "reports" | "dislikes" | "admin";

export type ReportReason = "idol" | "abuse" | "rumor" | "spam" | "adult" | "privacy" | "copyright" | "other";

export type PostComment = {
  id: number;
  /** 답글이면 원 댓글 id (0023) */
  parent_id?: number | null;
  /** 답글에 답한 거면 그 답글 id (0048). 화면은 원 댓글 밑에 이어 붙고 @로만 표시 */
  reply_to?: number | null;
  user_id: string;
  content: string;
  created_at: string;
  profiles: Author;
};

/** 포카 도감 카드 (photocard_catalog) */
export type CatalogCard = {
  id: number;
  /** 출처 탭: "앨범", "CU 콜라보", "할리스" … (0004 SQL 전에는 없음) */
  source?: string;
  /** 세트 이름: 앨범명 또는 "CU 리센느빵 1탄" 같은 이벤트명 */
  album: string;
  member: string;
  label: string;
  /** 비어 있으면 아직 도감 이미지가 없는 카드 */
  image_path: string | null;
  sort: number;
  /** 이 카드의 공식 공지·기사 링크 (0005 SQL 전에는 없음) */
  source_url?: string | null;
  /** 도감 이미지로 쓰인 인증 사진을 올린 회원 (운영자가 올린 이미지면 비어 있음) */
  image_contributor?: string | null;
  /** 빈 카드를 처음 채운 회원 (랭킹 기준, 사진이 교체돼도 그대로) · 채워진 때 (0006) */
  first_contributor?: string | null;
  filled_at?: string | null;
};

export type CollectionStatus = "pending" | "approved" | "rejected";

/** 회원의 실물 카드 인증 (photocard_collections) */
export type CollectionEntry = {
  id: number;
  user_id: string;
  card_id: number;
  photo_path: string;
  status: CollectionStatus;
  reject_reason: string | null;
  created_at: string;
  reviewed_at: string | null;
  /** 승인되면 도감 이미지로 공개해도 된다는 동의 (0006) */
  share_image?: boolean;
};
