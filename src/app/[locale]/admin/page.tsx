import AdminQueueItem from "@/components/AdminQueueItem";
import AdminProofCheck from "@/components/AdminProofCheck";
import AdminEmbedSync from "@/components/AdminEmbedSync";
import { setRequestLocale, type LocaleParams } from "@/i18n/server";
import type { Metadata } from "next";
import { PROFILE_COLUMNS } from "@/lib/profile-columns";
import { redirect } from "next/navigation";
import AdminOnlineCount from "@/components/AdminOnlineCount";
import PushAdmin from "@/components/PushAdmin";
import CardImage from "@/components/CardImage";
import CatalogForm from "@/components/CatalogForm";
import CatalogImageButton from "@/components/CatalogImageButton";
import CatalogOptimizeButton from "@/components/CatalogOptimizeButton";
import { missingCatalogCards } from "@/data/catalog-maintenance";
import { EmptyState, PageHeader, SupabaseNotice, inputClass } from "@/components/ui";
import { pokedexMemberName, pokedexMembers } from "@/data/members";
import { cardSourceUrl } from "@/data/pokedex-sets";
import Link from "next/link";
import Nickname from "@/components/Nickname";
import { hiddenReasons, reportReasons } from "@/data/moderation";
import {
  getAdminSummary,
  getCatalog,
  getMembersForAdmin,
  getModerationQueue,
  getMostDislikedPosts,
  getPendingProofs,
  proofImageUrls,
} from "@/lib/community";
import type { Author, CatalogCard, ReportReason } from "@/types";
import { countryName, flagOf } from "@/lib/countries";
import { formatFullDateTime } from "@/lib/format";
import { inquiryStatus, type Inquiry } from "@/lib/inquiries";
import { CATALOG_FOLDER } from "@/lib/image";
import { getTranslationUsage } from "@/lib/translate";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import {
  addLiveLink,
  adminDeletePost,
  approveProof,
  approveSuggestion,
  attachSuggestion,
  rejectSuggestion,
  moveProof,
  moveCatalogImage,
  banMember,
  renameMember,
  sendMemberMessage,
  clearDislikes,
  clearReports,
  deleteVote,
  closeInquiry,
  clearCatalogImage,
  updateCatalogMember,
  repairCatalog,
  deleteInquiry,
  deleteLiveLink,
  endLiveLink,
  hidePost,
  rejectProof,
  replyInquiry,
  restorePost,
  setAdmin,
  unbanMember,
  updateSetSourceUrl,
  setShareRejected } from "./actions";

export const metadata: Metadata = { title: "운영자", robots: { index: false } };

export const dynamic = "force-dynamic";

function groupBySet(cards: CatalogCard[]) {
  const sets = new Map<string, CatalogCard[]>();
  for (const c of cards) {
    const key = `${c.source ?? "앨범"} · ${c.album}`;
    sets.set(key, [...(sets.get(key) ?? []), c]);
  }
  return sets;
}

/** 지금까지 나온 앨범 (도감 등록할 때 고르기 쉽게) */
const KNOWN_ALBUMS = ["Re:Scene", "Dearest", "SCENEDROME", "Glow Up", "lip bomb", "PULSE", "CU 리센느빵 2탄"];

const TABS = [
  { key: "summary", label: "요약" },
  { key: "stats", label: "통계" },
  { key: "board", label: "게시판" },
  { key: "members", label: "회원" },
  { key: "pokedex", label: "포카 도감" },
  { key: "live", label: "라이브" },
  { key: "inquiries", label: "문의" },
  { key: "event", label: "초대 이벤트" },
] as const;
type AdminTab = (typeof TABS)[number]["key"];

const sectionTitle = "mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold";

export default async function AdminPage({ params, searchParams }: LocaleParams & { searchParams: Promise<{ tab?: string; q?: string; move?: string; note?: string }> }) {
  await setRequestLocale(params);
  if (!isSupabaseConfigured) return <SupabaseNotice />;

  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) {
    return <EmptyState>운영자만 들어올 수 있는 페이지예요.</EmptyState>;
  }

  const { tab: rawTab, q, move, note } = await searchParams;
  // 예전 "퀴즈" 탭 주소는 통계로
  const tab: AdminTab = TABS.find((t) => t.key === (rawTab === "quiz" ? "stats" : rawTab))?.key ?? "summary";

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Admin" title="운영자" description="운영자만 볼 수 있는 화면이에요. 통계를 보고 게시판·회원·포카 도감·라이브·문의를 관리해요." />
      <AdminEmbedSync />

      <nav aria-label="운영자 메뉴" className="-mx-4 flex overflow-x-auto border-b-2 border-lilac-500 px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "summary" ? "/admin" : `/admin?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold ${tab === t.key ? "bg-lilac-500 text-white" : "text-ink-soft hover:text-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "summary" && <SummarySection />}
      {tab === "board" && <BoardSection />}
      {tab === "members" && <MembersSection q={q ?? ""} myId={user.id} note={note} />}
      {tab === "pokedex" && <PokedexSection move={move} />}
      {tab === "live" && <LiveSection />}
      {tab === "inquiries" && <InquiriesSection />}
      {tab === "stats" && <StatsSection />}
      {tab === "event" && <EventSection />}
    </div>
  );
}

/* ───────── 요약 ───────── */

async function SummarySection() {
  const supabase = await createClient();
  const [s, { data: eng }] = await Promise.all([getAdminSummary(), supabase.rpc("admin_engagement")]);
  const e = (Array.isArray(eng) ? eng[0] : null) as Record<string, number> | null;
  const tiles: { label: string; value: number; href?: string; alert?: boolean }[] = [
    { label: "회원", value: s.members, href: "/admin?tab=members" },
    { label: "오늘 새 회원", value: s.newMembersToday, href: "/admin?tab=members" },
    { label: "전체 글", value: s.posts, href: "/board" },
    { label: "오늘 새 글", value: s.postsToday, href: "/board" },
    { label: "신고 들어온 글", value: s.reportedPosts, href: "/admin?tab=board", alert: s.reportedPosts > 0 },
    { label: "숨김 글", value: s.hiddenPosts, href: "/admin?tab=board", alert: s.hiddenPosts > 0 },
    { label: "포카 인증 대기", value: s.pendingProofs, href: "/admin?tab=pokedex", alert: s.pendingProofs > 0 },
    { label: "답변 안 한 문의", value: s.openInquiries, href: "/admin?tab=inquiries", alert: s.openInquiries > 0 },
    { label: "이용 제한 중", value: s.bannedMembers, href: "/admin?tab=members" },
    { label: "도감 채운 카드", value: s.filledCards, href: "/photocards" },
    // 0037 SQL: 알림·투표 체크 (실행 전이면 0)
    { label: "🔔 투표 알림 켠 회원", value: Number(e?.push_members) || 0, href: "/admin?tab=stats" },
    { label: "🔔 오늘 알림 켠 회원", value: Number(e?.push_new_today) || 0, href: "/admin?tab=stats" },
    { label: "🗳️ 오늘 투표 체크한 회원", value: Number(e?.voters_today) || 0, href: "/votes" },
  ];
  return (
    <section className="space-y-4">
      <h2 className={sectionTitle}>한눈에 보기</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link href={t.href ?? "/admin"} className={`card btn block p-4 ${t.alert ? "border-blush-400 bg-blush-100" : ""}`}>
              <p className="text-xs text-ink-soft">{t.label}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{t.value}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────── 통계: 실시간 접속자 · 방문 통계 · 퀴즈 ───────── */

async function StatsSection() {
  return (
    <div className="space-y-10">
      <AdminOnlineCount />
      <SiteStatsSection />
      <MemberVisitsSection />
      <CountrySection />
      <StorageSection />
      <TranslationUsageSection />
      <PushSection />
      <QuizSection />
    </div>
  );
}

/* 회원 재방문 (0030 SQL): 회원마다 사이트에 온 날 수 */

async function MemberVisitsSection() {
  const supabase = await createClient();
  const [{ data, error }, { data: st }] = await Promise.all([
    supabase.rpc("admin_member_visits", { p_limit: 1000 }),
    supabase.rpc("admin_retention_stats"),
  ]);
  if (error || !Array.isArray(data)) {
    return <section className="card p-4 text-sm text-ink-soft">🔁 회원 재방문을 불러오지 못했어요. (0030 SQL을 실행했는지 확인)</section>;
  }
  const rows = data.map((r) => ({
    id: String(r.user_id),
    nickname: String(r.nickname ?? ""),
    days: Number(r.days) || 0,
    last: r.last_day ? String(r.last_day) : null,
    joined: String(r.joined_at),
  }));
  // 0056 SQL: 최근 7일 기준 지표 (없으면 타일 대신 안내)
  const s = st && typeof st === "object" ? (st as Record<string, number>) : null;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const tiles = s
    ? [
        { label: "주간 활성 회원", value: `${s.wau}명`, note: `최근 7일 안에 온 회원 · 전체 ${s.members}명의 ${pct(s.wau, s.members)}%` },
        { label: "주간 재방문율", value: `${pct(s.w2, s.wau)}%`, note: `이번 주 방문자 중 2일 이상 온 ${s.w2}명` },
        { label: "주간 단골", value: `${s.w3}명`, note: `최근 7일 중 3일 이상 · 이번 주 방문자의 ${pct(s.w3, s.wau)}%` },
        { label: "신규 7일 잔존율", value: `${pct(s.d7, s.cohort)}%`, note: `7~28일 전 가입 ${s.cohort}명 중 7일 안에 다시 온 ${s.d7}명` },
        { label: "오늘 온 회원", value: `${s.today}명`, note: "로그인해서 들어온 회원" },
        { label: "누적 재방문", value: `${pct(s.lifetime2, s.members)}%`, note: `예전 방식 · 지금까지 2일 이상 온 ${s.lifetime2}명` },
      ]
    : [];
  return (
    <section className="space-y-3">
      <h2 className={sectionTitle}>🔁 회원 재방문</h2>
      {!s && <p className="card p-4 text-sm text-ink-soft">주간 지표를 불러오지 못했어요. (0056 SQL을 실행했는지 확인)</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.label} className="card p-4">
            <p className="text-xs text-ink-soft">{t.label}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{t.value}</p>
            <p className="mt-0.5 text-[11px] text-ink-soft">{t.note}</p>
          </li>
        ))}
      </ul>
      <details className="card p-4 text-sm">
        <summary className="cursor-pointer font-bold">회원별 방문한 날 보기 (많은 순)</summary>
        <table className="mt-3 w-full tabular-nums">
          <thead>
            <tr className="text-left text-xs text-ink-soft">
              <th className="py-1 font-semibold">닉네임</th>
              <th className="py-1 font-semibold">온 날</th>
              <th className="py-1 font-semibold">마지막</th>
              <th className="py-1 text-right font-semibold">가입</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lilac-100">
            {rows.slice(0, 200).map((r) => (
              <tr key={r.id}>
                <td className="max-w-0 truncate py-1.5 pr-2">
                  <Link href={`/admin?tab=members&q=${encodeURIComponent(r.nickname)}`} className="hover:underline">
                    {r.nickname}
                  </Link>
                </td>
                <td className={`py-1.5 pr-2 font-bold ${r.days >= 4 ? "text-lilac-700" : r.days >= 2 ? "" : "text-ink-soft"}`}>{r.days}일</td>
                <td className="py-1.5 pr-2 whitespace-nowrap">{r.last ? shortDay(r.last) : "-"}</td>
                <td className="py-1.5 text-right whitespace-nowrap text-ink-soft">{shortDay(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(r.joined)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-ink-soft">
          로그인해서 들어온 날을 하루 한 번씩 세요(한국 시간). 이 기능 전의 날짜는 글·댓글·추천·퀴즈·포카 인증·문의 기록으로 채워서, 구경만 하고 간 날은 빠져 있어요.
        </p>
      </details>
    </section>
  );
}

/* 나라별 회원 (0042 SQL): 회원이 직접 고른 나라만 */
async function CountrySection() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("country");
  if (error || !Array.isArray(data)) {
    return <section className="card p-4 text-sm text-ink-soft">🌏 나라별 회원을 불러오지 못했어요. (0042 SQL을 실행했는지 확인)</section>;
  }
  const counts = new Map<string, number>();
  for (const r of data) if (r.country) counts.set(String(r.country), (counts.get(String(r.country)) ?? 0) + 1);
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const picked = rows.reduce((n, [, c]) => n + c, 0);
  const overseas = rows.filter(([c]) => c !== "KR").reduce((n, [, c]) => n + c, 0);
  return (
    <section className="space-y-3">
      <h2 className={sectionTitle}>🌏 나라별 회원</h2>
      <p className="text-sm text-ink-soft">
        회원 {data.length}명 중 {picked}명이 나라를 골랐어요 · 해외 {overseas}명
      </p>
      {rows.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {rows.map(([code, n]) => (
            <li key={code} className="card px-3 py-1.5">
              {flagOf(code)} {countryName(code, "ko")} <b className="tabular-nums">{n}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* 푸시 알림 설정 상태 (0036 SQL). 환경 변수는 있는지만 확인하고 값은 화면에 내보내지 않음 */
async function PushSection() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_push_stats");
  const st = (Array.isArray(data) ? data[0] : null) as { devices: number; members: number } | null;
  return (
    <PushAdmin
      status={{
        publicKey: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
        privateKey: Boolean(process.env.VAPID_PRIVATE_KEY),
        serviceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
        cron: Boolean(process.env.CRON_SECRET),
        devices: Number(st?.devices) || 0,
        members: Number(st?.members) || 0,
      }}
    />
  );
}

/* 저장 공간: 버킷별 사용량 (0029 SQL). Supabase 무료 요금제는 1GB */

const FREE_STORAGE_BYTES = 1024 ** 3;
const BUCKET_NAMES: Record<string, string> = {
  "post-videos": "🎬 갤러리 영상",
  "post-images": "🖼️ 갤러리 사진",
  "pc-catalog": "🃏 도감 카드 이미지",
  "pc-proofs": "📸 포카 인증 사진",
};

function bytesText(n: number) {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)}GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)}MB`;
  return `${Math.round(n / 1024)}KB`;
}

/** 🌐 번역(DeepL) 이번 달 사용량 */
async function TranslationUsageSection() {
  const usage = await getTranslationUsage();
  if (!usage) return null;
  const pct = usage.limit ? Math.min(100, (usage.used / usage.limit) * 100) : 0;
  return (
    <section className="space-y-3">
      <h2 className={sectionTitle}>🌐 번역 사용량 (이번 달)</h2>
      <div className="card p-4 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">
            {usage.used.toLocaleString("ko-KR")}자{" "}
            <span className="font-normal text-ink-soft">/ {usage.limit.toLocaleString("ko-KR")}자</span>
          </span>
          <span className={`font-extrabold tabular-nums ${pct >= 80 ? "text-red-600" : "text-lilac-700"}`}>{pct.toFixed(1)}%</span>
        </div>
        <div className="mt-2 h-2.5 bg-lilac-100" aria-hidden>
          <div className={`h-full ${pct >= 80 ? "bg-red-500" : "bg-lilac-500"}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-ink-soft">한도를 다 쓰면 다음 달 초기화 전까지 번역 버튼이 &quot;한도 초과&quot;로 나와요. 같은 문장은 한 번만 번역해요.</p>
      </div>
    </section>
  );
}

async function StorageSection() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_storage_usage");
  if (error || !Array.isArray(data)) return null;
  const rows = data.map((r) => ({ bucket: String(r.bucket), files: Number(r.files) || 0, bytes: Number(r.bytes) || 0 }));
  const total = rows.reduce((n, r) => n + r.bytes, 0);
  const pct = Math.min(100, (total / FREE_STORAGE_BYTES) * 100);
  return (
    <section className="space-y-3">
      <h2 className={sectionTitle}>💾 저장 공간</h2>
      <div className="card p-4 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">
            {bytesText(total)} <span className="font-normal text-ink-soft">/ 1GB (무료 요금제)</span>
          </span>
          <span className={`font-extrabold tabular-nums ${pct >= 80 ? "text-red-600" : "text-lilac-700"}`}>{pct.toFixed(1)}%</span>
        </div>
        <div className="mt-2 h-2.5 bg-lilac-100" aria-hidden>
          <div className={`h-full ${pct >= 80 ? "bg-red-500" : "bg-lilac-500"}`} style={{ width: `${pct}%` }} />
        </div>
        <ul className="mt-3 divide-y divide-lilac-100">
          {rows.map((r) => (
            <li key={r.bucket} className="flex justify-between gap-3 py-1.5">
              <span>{BUCKET_NAMES[r.bucket] ?? r.bucket}</span>
              <span className="tabular-nums text-ink-soft">
                {r.files.toLocaleString("ko-KR")}개 · <b className="text-ink">{bytesText(r.bytes)}</b>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-ink-soft">
          80%가 넘으면 빨간색이 돼요. 꽉 차면 사진·영상 업로드가 안 되니, 그 전에 오래된 영상을 지우거나 요금제를 올려야 해요. 한 달 전송량(무료 5GB)은 Supabase 대시보드에서 확인해요.
        </p>
      </div>
    </section>
  );
}

/* 방문 통계: 하루 방문자·최대 동접(0024)·세션 시간(0026) */

type SiteStatRow = {
  day: string;
  visitors: number;
  peak: number;
  peak_at: string | null;
  sessions: number;
  avg: number | null;
  median: number | null;
};

/** 초 → "2분 05초" */
function duration(sec: number | null) {
  if (sec === null || !Number.isFinite(sec)) return "-";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? `${m}분 ${String(s).padStart(2, "0")}초` : `${s}초`;
}

function shortDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  const w = "일월화수목금토"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d} (${w})`;
}

function peakTime(iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

async function SiteStatsSection() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_site_stats", { p_days: 400 });
  if (error || !Array.isArray(data)) {
    return (
      <section className="card p-4 text-sm text-ink-soft">
        📈 방문 통계를 불러오지 못했어요. (0024 SQL을 실행했는지 확인)
      </section>
    );
  }
  const rows: SiteStatRow[] = data.map((r) => ({
    day: String(r.day),
    visitors: Number(r.visitors) || 0,
    peak: Number(r.peak) || 0,
    peak_at: r.peak_at ?? null,
    sessions: Number(r.sessions) || 0,
    avg: r.avg_seconds == null ? null : Number(r.avg_seconds),
    median: r.median_seconds == null ? null : Number(r.median_seconds),
  }));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const todayRow = rows.find((r) => r.day === today);
  const best = <K extends "visitors" | "peak">(k: K) =>
    rows.reduce<SiteStatRow | null>((a, r) => (r[k] > 0 && (!a || r[k] > a[k]) ? r : a), null);
  const bestVisitors = best("visitors");
  const bestPeak = best("peak");
  const total = rows.reduce((sum, r) => sum + r.visitors, 0);
  const recent = rows.slice(0, 30);
  // 최근 7일 세션 평균 (세션 수로 가중)
  const week = rows.slice(0, 7).filter((r) => r.sessions > 0 && r.avg !== null);
  const weekSessions = week.reduce((n, r) => n + r.sessions, 0);
  const weekAvg = weekSessions ? week.reduce((n, r) => n + (r.avg ?? 0) * r.sessions, 0) / weekSessions : null;
  const maxVisitors = Math.max(1, ...recent.map((r) => r.visitors));

  const tiles: { label: string; value: number | string; note: string }[] = [
    { label: "오늘 최대 동접", value: todayRow?.peak ?? 0, note: todayRow?.peak_at ? peakTime(todayRow.peak_at) : "" },
    { label: "역대 최대 동접", value: bestPeak?.peak ?? 0, note: bestPeak ? `${shortDay(bestPeak.day)} ${peakTime(bestPeak.peak_at)}` : "" },
    { label: "하루 최대 방문자", value: bestVisitors?.visitors ?? 0, note: bestVisitors ? shortDay(bestVisitors.day) : "" },
    { label: "누적 방문자", value: total, note: rows.length ? `${shortDay(rows[rows.length - 1].day)}부터` : "" },
    {
      label: "오늘 평균 세션 시간",
      value: duration(todayRow?.avg ?? null),
      note: todayRow?.sessions ? `방문 ${todayRow.sessions.toLocaleString("ko-KR")}번 · 중간값 ${duration(todayRow.median)}` : "",
    },
    { label: "최근 7일 평균 세션 시간", value: duration(weekAvg), note: weekSessions ? `방문 ${weekSessions.toLocaleString("ko-KR")}번` : "" },
  ];

  return (
    <section className="space-y-3">
      <h2 className={sectionTitle}>📈 방문 통계</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.label} className="card p-4">
            <p className="text-xs text-ink-soft">{t.label}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{typeof t.value === "number" ? t.value.toLocaleString("ko-KR") : t.value}</p>
            {t.note && <p className="mt-0.5 text-[11px] text-ink-soft">{t.note}</p>}
          </li>
        ))}
      </ul>
      {recent.length > 0 && (
        <details className="card p-4 text-sm">
          <summary className="cursor-pointer font-bold">최근 {recent.length}일 보기</summary>
          <table className="mt-3 w-full tabular-nums">
            <thead>
              <tr className="text-left text-xs text-ink-soft">
                <th className="py-1 font-semibold">날짜</th>
                <th className="py-1 font-semibold">방문자</th>
                <th className="py-1 pr-3 text-right font-semibold">최대 동접</th>
                <th className="py-1 text-right font-semibold">평균 세션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lilac-100">
              {recent.map((r) => (
                <tr key={r.day}>
                  <td className="whitespace-nowrap py-1.5 pr-3">{shortDay(r.day)}</td>
                  <td className="w-full py-1.5 pr-3">
                    <span className="flex items-center gap-2">
                      <span className="inline-block h-2 bg-lilac-300" style={{ width: `${(r.visitors / maxVisitors) * 70}%` }} aria-hidden />
                      {r.visitors.toLocaleString("ko-KR")}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-3 text-right">
                    {r.peak ? (
                      <>
                        {r.peak}명 <span className="text-[11px] text-ink-soft">{peakTime(r.peak_at)}</span>
                      </>
                    ) : (
                      <span className="text-ink-soft">-</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-right">{r.sessions ? duration(r.avg) : <span className="text-ink-soft">-</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-ink-soft">
            방문자는 한 브라우저당 하루 1번(한국 시간). 최대 동접은 사이트를 열어 둔 화면(탭) 수의 하루 최고치. 세션 시간은 방문 한 번에 화면을 보고 있던 시간(다른 탭에 가 있던 시간 제외, 30분 넘게 안 보면 새 방문)이에요. 최대 동접·세션 시간은 기능을 넣은 날부터 쌓여요.
          </p>
        </details>
      )}
    </section>
  );
}

/* ───────── 게시판: 신고·숨김 글, 비추천 많은 글 ───────── */

async function BoardSection() {
  const [moderation, disliked] = await Promise.all([getModerationQueue(), getMostDislikedPosts(20)]);
  // 누가 비추천했는지 (운영자만, 0027 SQL)
  const supabase = await createClient();
  const { data: voteRows } = disliked.length
    ? await supabase
        .from("post_votes")
        .select("id, post_id, user_id, created_at")
        .eq("value", -1)
        .in("post_id", disliked.map((p) => p.id))
        .order("created_at", { ascending: false })
    : { data: [] };
  const votes = (voteRows ?? []) as { id: number; post_id: number; user_id: string; created_at: string }[];
  const voterIds = [...new Set(votes.map((v) => v.user_id))];
  const { data: voterRows } = voterIds.length ? await supabase.from("profiles").select("id, nickname").in("id", voterIds) : { data: [] };
  const voterName = new Map((voterRows ?? []).map((r) => [r.id as string, String(r.nickname ?? "")]));
  const votesByPost = new Map<number, typeof votes>();
  for (const v of votes) votesByPost.set(v.post_id, [...(votesByPost.get(v.post_id) ?? []), v]);
  return (
    <div className="space-y-10">
      {/* 게시판: 신고·숨김 글 */}
      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">
          신고·숨김 글 <span className="text-lilac-500">{moderation.length}</span>건
        </h2>
        {moderation.length === 0 ? (
          <EmptyState>신고되거나 숨겨진 글이 없어요.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {moderation.map((post) => {
              const reasons = new Map<string, number>();
              for (const r of post.post_reports) reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1);
              const details = post.post_reports.map((r) => r.detail).filter(Boolean);
              return (
                <li key={post.id} className="card p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    {post.hidden_at ? (
                      <span className="bg-ink-soft px-1.5 text-xs font-bold text-white">
                        숨김 · {hiddenReasons[post.hidden_reason ?? "admin"]}
                      </span>
                    ) : post.restored_at ? (
                      <span className="border border-lilac-500 px-1.5 text-xs font-bold text-lilac-700">복구됨</span>
                    ) : (
                      <span className="border border-blush-400 px-1.5 text-xs font-bold">공개 중</span>
                    )}
                    <Link href={`/board/${post.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                      {post.title}
                    </Link>
                    <Nickname author={post.profiles} className="text-xs text-ink-soft" />
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    신고 {post.report_count ?? 0} · 추천 {post.like_count ?? 0} · 비추천 {post.dislike_count ?? 0}
                    {reasons.size > 0 &&
                      ` · ${[...reasons].map(([r, n]) => `${reportReasons[r as ReportReason] ?? r} ${n}`).join(", ")}`}
                  </p>
                  {details.length > 0 && (
                    <ul className="mt-1 list-inside list-disc text-xs text-ink-soft">
                      {details.slice(0, 5).map((d, i) => (
                        <li key={i} className="truncate">
                          {d}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <form action={post.hidden_at ? restorePost : hidePost}>
                      <input type="hidden" name="id" value={post.id} />
                      <button type="submit" className="border border-lilac-200 bg-surface px-3 py-1 hover:bg-lilac-50">
                        {post.hidden_at ? "복구 (다시 보이게)" : "숨기기"}
                      </button>
                    </form>
                    {(post.report_count ?? 0) > 0 && (
                      <form action={clearReports}>
                        <input type="hidden" name="id" value={post.id} />
                        <button type="submit" className="border border-lilac-200 bg-surface px-3 py-1 hover:bg-lilac-50">
                          신고 기록 지우기
                        </button>
                      </form>
                    )}
                    <form action={adminDeletePost}>
                      <input type="hidden" name="id" value={post.id} />
                      <button type="submit" className="border border-ink bg-ink px-3 py-1 font-bold text-white">
                        완전히 삭제
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className={sectionTitle}>
          비추천 많은 글 <span className="text-xs font-normal text-ink-soft">비추천 순 · 최대 20개</span>
        </h2>
        {disliked.length === 0 ? (
          <EmptyState>비추천을 받은 글이 없어요.</EmptyState>
        ) : (
          <table className="w-full border-collapse bg-surface text-sm">
            <thead className="bg-lilac-50 text-xs text-ink-soft">
              <tr>
                <th className="py-2 text-left font-medium">제목</th>
                <th className="w-32 py-2 font-medium">글쓴이</th>
                <th className="w-14 py-2 font-medium">비추</th>
                <th className="w-14 py-2 font-medium">추천</th>
                <th className="w-28 py-2 font-medium">처리</th>
              </tr>
            </thead>
            <tbody>
              {disliked.flatMap((post) => [
                <tr key={post.id} className="border-t border-lilac-100">
                  <td className="max-w-0 truncate py-2 pr-2">
                    {post.hidden_at && <span className="mr-1 bg-ink-soft px-1 text-[10px] font-bold text-white">숨김</span>}
                    <Link href={`/board/${post.id}`} className="hover:underline">
                      {post.title}
                    </Link>
                  </td>
                  <td className="py-2 text-center">
                    <Nickname author={post.profiles} className="max-w-full justify-center text-xs" />
                  </td>
                  <td className="py-2 text-center font-bold text-red-600 tabular-nums">{post.dislike_count ?? 0}</td>
                  <td className="py-2 text-center tabular-nums">{post.like_count ?? 0}</td>
                  <td className="py-2 text-center">
                    <form action={post.hidden_at ? restorePost : hidePost}>
                      <input type="hidden" name="id" value={post.id} />
                      <button type="submit" className="border border-lilac-200 bg-surface px-2 py-0.5 text-xs hover:bg-lilac-50">
                        {post.hidden_at ? "복구" : "숨기기"}
                      </button>
                    </form>
                  </td>
                </tr>,
                <tr key={`${post.id}-voters`}>
                  <td colSpan={5} className="pb-3 pl-2 text-xs text-ink-soft">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>비추한 회원:</span>
                      {(votesByPost.get(post.id) ?? []).map((v) => (
                        <form key={v.id} action={deleteVote} className="flex items-center border border-lilac-200 bg-surface">
                          <input type="hidden" name="id" value={post.id} />
                          <input type="hidden" name="voteId" value={v.id} />
                          <Link href={`/admin?tab=members&q=${encodeURIComponent(voterName.get(v.user_id) ?? "")}`} className="px-1.5 py-0.5 font-semibold text-ink hover:underline">
                            {voterName.get(v.user_id) || "(알 수 없음)"}
                          </Link>
                          <span className="pr-1 tabular-nums">{formatFullDateTime(v.created_at)}</span>
                          <button type="submit" title="이 비추천 지우기" className="border-l border-lilac-200 px-1.5 py-0.5 text-red-600 hover:bg-red-50">
                            ✕
                          </button>
                        </form>
                      ))}
                      {(votesByPost.get(post.id) ?? []).length === 0 && <span>(확인 안 됨)</span>}
                      {(votesByPost.get(post.id) ?? []).length > 1 && (
                        <form action={clearDislikes}>
                          <input type="hidden" name="id" value={post.id} />
                          <button type="submit" className="border border-red-300 bg-surface px-1.5 py-0.5 font-semibold text-red-600 hover:bg-red-50">
                            비추 모두 지우기
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>,
              ])}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

/* ───────── 회원: 검색, 이용 제한, 운영자 지정 ───────── */

async function MembersSection({ q, myId, note }: { q: string; myId: string; note?: string }) {
  const members = await getMembersForAdmin(q);
  return (
    <section className="space-y-4">
      <h2 className={sectionTitle}>회원 관리</h2>
      {note && (
        <p role="status" className={`card p-3 text-sm font-semibold ${note.startsWith("❌") ? "text-red-600" : "text-emerald-700"}`}>
          {note.slice(0, 200)}
        </p>
      )}
      <form action="/admin" className="flex max-w-md gap-1.5" role="search">
        <input type="hidden" name="tab" value="members" />
        <input
          name="q"
          defaultValue={q}
          placeholder="닉네임 검색"
          aria-label="닉네임 검색"
          className="min-w-0 flex-1 border border-lilac-200 bg-surface px-3 py-1.5 text-sm"
        />
        <button type="submit" className="border border-lilac-500 bg-lilac-500 px-4 py-1.5 text-sm font-bold text-white">
          검색
        </button>
      </form>
      <p className="text-xs text-ink-soft">
        최근 가입 순 50명{q && ` · ‘${q}’ 검색 결과`}. 운영자로 지정하면 이 화면과 숨기기·삭제·이용 제한을 모두 쓸 수 있어요.
      </p>
      {members.length === 0 ? (
        <EmptyState>회원이 없어요.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {members.map((m) => {
            const banned = m.banned_until && new Date(m.banned_until) > new Date();
            return (
              <li key={m.id} className={`card p-4 text-sm ${banned ? "border-blush-400" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Nickname author={m} className="font-semibold" />
                  {m.id === myId && <span className="text-xs text-ink-soft">(나)</span>}
                  <span className="text-xs text-ink-soft">
                    가입 {formatFullDateTime(m.created_at)} · 글 {m.posts[0]?.count ?? 0} · 댓글 {m.comments[0]?.count ?? 0}
                  </span>
                  {banned && (
                    <span className="bg-blush-400 px-1.5 text-xs font-bold text-white">
                      이용 제한 ~{new Date(m.banned_until!).getFullYear() >= 2999 ? "영구" : formatFullDateTime(m.banned_until!)}
                    </span>
                  )}
                </div>
                {banned && m.ban_reason && <p className="mt-1 text-xs text-ink-soft">사유: {m.ban_reason}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {m.id !== myId && (
                    <form action={setAdmin}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="make" value={m.is_admin ? "0" : "1"} />
                      <button
                        type="submit"
                        className={`border px-2.5 py-1 font-semibold ${m.is_admin ? "border-lilac-200 bg-surface" : "border-ink bg-ink text-white"}`}
                      >
                        {m.is_admin ? "운영자 해제" : "🛠 운영자로 지정"}
                      </button>
                    </form>
                  )}
                  {!m.is_admin &&
                    (banned ? (
                      <form action={unbanMember}>
                        <input type="hidden" name="id" value={m.id} />
                        <button type="submit" className="border border-lilac-200 bg-surface px-2.5 py-1">
                          이용 제한 풀기
                        </button>
                      </form>
                    ) : (
                      <form action={banMember} className="flex flex-wrap items-center gap-1.5">
                        <input type="hidden" name="id" value={m.id} />
                        <select name="days" defaultValue="7" aria-label="제한 기간" className="border border-lilac-200 bg-surface px-1.5 py-1">
                          <option value="1">1일</option>
                          <option value="7">7일</option>
                          <option value="30">30일</option>
                          <option value="forever">영구</option>
                        </select>
                        <input
                          name="reason"
                          maxLength={200}
                          placeholder="사유 (회원에게 보여요)"
                          aria-label="제한 사유"
                          className="w-48 border border-lilac-200 bg-surface px-2 py-1"
                        />
                        <button type="submit" className="border border-blush-400 bg-blush-100 px-2.5 py-1 font-semibold">
                          이용 제한
                        </button>
                      </form>
                    ))}
                </div>
                <form action={sendMemberMessage} className="mt-2 flex flex-wrap items-start gap-1.5 text-xs">
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="name" value={m.nickname} />
                  <input type="hidden" name="q" value={q} />
                  <textarea
                    name="message"
                    required
                    maxLength={500}
                    rows={2}
                    placeholder="메시지 (회원 알림·휴대폰 푸시로 가요, 500자까지)"
                    aria-label="회원에게 보낼 메시지"
                    className="w-96 max-w-full border border-lilac-200 bg-surface px-2 py-1"
                  />
                  <button type="submit" className="border border-lilac-500 bg-lilac-500 px-2.5 py-1 font-semibold text-white">
                    📢 메시지 보내기
                  </button>
                </form>
                {!m.is_admin && (
                  <form action={renameMember} className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="old" value={m.nickname} />
                    <input
                      name="nickname"
                      maxLength={20}
                      placeholder="새 닉네임 (비우면 임시 이름 → 회원이 다시 정함)"
                      aria-label="새 닉네임"
                      className="w-72 max-w-full border border-lilac-200 bg-surface px-2 py-1"
                    />
                    <button type="submit" className="border border-lilac-500 bg-surface px-2.5 py-1 font-semibold text-lilac-700">
                      ✏️ 이름 강제 변경
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ───────── 포카 도감: 인증 확인, 카드 등록, 등록된 카드 ───────── */

/** 도감에 없는 카드 제보 (0072). 이름을 다듬어 승인하면 새 카드 + 제보자 인증 + 도감 이미지 */
async function SuggestionSection({ catalog }: { catalog: CatalogCard[] }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("photocard_suggestions")
    .select("id, user_id, member, source, album, label, note, photo_path, created_at")
    .eq("status", "pending")
    .order("created_at")
    .limit(50);
  const list = data ?? [];
  if (!list.length) return null;
  const urls = await proofImageUrls(list.map((x) => x.photo_path as string));
  const sources = [...new Set(catalog.map((c) => c.source ?? "앨범"))];
  const albums = [...new Set(catalog.map((c) => c.album))];
  const memberName = (slug: string) => pokedexMembers.find((mm) => mm.slug === slug)?.name ?? slug;
  // 기존 카드로 옮기기: "#번호 세트 · 구분 · 멤버 (출처)" 를 검색해서 고름
  const cardOption = (c: CatalogCard) => `#${c.id} ${c.album} · ${c.label || "-"} · ${memberName(c.member)} (${c.source ?? "앨범"})`;
  return (
    <section>
      <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">
        도감에 없는 카드 제보 <span className="text-lilac-500">{list.length}</span>건
      </h2>
      <p className="mb-3 text-xs text-ink-soft">출처·세트 이름은 아래 목록의 기존 이름과 맞추면 같은 탭·세트로 묶여요. 같은 카드가 이미 있으면 새로 만들지 않고 그 카드에 인증·사진이 들어가요.</p>
      <datalist id="sug-sources">{sources.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="sug-albums">{albums.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="sug-cards">{catalog.map((c) => <option key={c.id} value={cardOption(c)} />)}</datalist>
      <ul className="space-y-3">
        {list.map((x) => (
          <AdminQueueItem key={x.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
            <figure className="w-40 shrink-0">
              {urls.get(x.photo_path) ? (
                <a href={urls.get(x.photo_path)} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 제보 사진(임시 주소) */}
                  <img src={urls.get(x.photo_path)} alt="제보 사진" className="max-h-60 w-full border border-lilac-200 object-contain" />
                </a>
              ) : (
                <div className="flex h-40 items-center justify-center bg-lilac-50 text-xs text-ink-soft">사진을 불러오지 못했어요</div>
              )}
            </figure>
            <div className="min-w-0 flex-1 space-y-2 text-sm">
              <p className="text-xs text-ink-soft">
                {formatFullDateTime(x.created_at)} · 회원이 적은 것: {x.source} / {x.album} / {x.label || "-"}
                {x.note && <span className="block">메모: {x.note}</span>}
              </p>
              <form action={approveSuggestion} data-done className="grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="id" value={x.id} />
                <label className="text-xs">출처 탭<input name="source" list="sug-sources" defaultValue={x.source} required className={inputClass} /></label>
                <label className="text-xs">세트(앨범)<input name="album" list="sug-albums" defaultValue={x.album} required className={inputClass} /></label>
                <label className="text-xs">멤버
                  <select name="member" defaultValue={x.member} className={inputClass}>
                    {pokedexMembers.map((mm) => <option key={mm.slug} value={mm.slug}>{mm.name}</option>)}
                  </select>
                </label>
                <label className="text-xs">구분(버전)<input name="label" defaultValue={x.label} className={inputClass} /></label>
                <button type="submit" className="border border-mint-dream-200 bg-mint-dream-100 px-3 py-2 text-sm font-semibold sm:col-span-2">승인 · 도감에 추가</button>
              </form>
              <form action={attachSuggestion} data-done className="flex flex-col gap-2 border-t border-lilac-200 pt-2 sm:flex-row sm:items-end">
                <input type="hidden" name="id" value={x.id} />
                <label className="min-w-0 flex-1 text-xs">이미 도감에 있는 카드면 (세트·구분·멤버로 검색)
                  <input name="card" list="sug-cards" required placeholder={`예: ${x.album} 스탠다드`} autoComplete="off" className={inputClass} />
                </label>
                <button type="submit" className="border border-lilac-300 bg-lilac-100 px-3 py-2 text-sm font-semibold">기존 카드로 옮겨서 승인</button>
              </form>
              <form action={rejectSuggestion} data-done>
                <input type="hidden" name="id" value={x.id} />
                <button type="submit" className="border border-blush-400 bg-blush-100 px-3 py-1.5 text-xs font-semibold">반려 (사진 삭제)</button>
              </form>
            </div>
          </AdminQueueItem>
        ))}
      </ul>
    </section>
  );
}

async function PokedexSection({ move }: { move?: string }) {
  const [pending, catalog] = await Promise.all([getPendingProofs(), getCatalog()]);
  const missingCards = missingCatalogCards(catalog);
  // 예전 방식(캐시 1시간·큰 사진)으로 저장된 도감 사진 수
  const unoptimized = catalog.filter((c) => c.image_path && !c.image_path.startsWith(`${CATALOG_FOLDER}/`)).length;
  const proofUrls = await proofImageUrls(pending.map((p) => p.photo_path));
  const albums = [...new Set([...KNOWN_ALBUMS, ...catalog.map((c) => c.album)])];
  const catalogAlbums = [...new Set(catalog.map((c) => c.album))];

  return (
    <div className="space-y-10">
      {missingCards.length > 0 && (
        <section className="card space-y-3 p-4">
          <h2 className="font-bold">확인된 누락 카드 추가·복원 ({missingCards.length}장)</h2>
          <p className="text-sm text-ink-soft">기존 카드와 이미지는 유지합니다. 삭제된 카드 항목을 복원해도 이미 지워진 사진과 회원 인증 기록은 돌아오지 않습니다.</p>
          <details><summary className="cursor-pointer text-sm underline">추가할 카드와 출처 보기</summary>
            <ul className="mt-2 space-y-1 text-xs">{missingCards.map((card) => (
              <li key={`${card.source}-${card.album}-${card.member}-${card.label}`}>{card.album} · {pokedexMemberName(card.member)} · {card.label}
                {card.source_url && <a href={card.source_url} target="_blank" rel="noopener noreferrer" className="ml-2 underline">출처</a>}
              </li>
            ))}</ul>
          </details>
          <form action={repairCatalog}><button type="submit" className="border border-lilac-300 bg-lilac-100 px-3 py-2 text-sm font-semibold">확인된 누락 카드 추가·복원</button></form>
        </section>
      )}
      <SuggestionSection catalog={catalog} />
      {/* 인증 확인 */}
      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">
          인증 대기 <span className="text-lilac-500">{pending.length}</span>건
        </h2>
        {move === "imgok" && (
          <p className="mb-3 border border-mint-dream-200 bg-mint-dream-100 px-3 py-2 text-sm">도감 이미지를 옮겼어요. 원래 카드는 빈 카드로 돌아갔어요.</p>
        )}
        {move && move !== "imgok" && (
          <p className="mb-3 border border-blush-400 bg-blush-100 px-3 py-2 text-sm">
            {move === "imgfull"
              ? "옮기려는 카드에 이미 도감 이미지가 있어요. 그 카드 이미지를 먼저 지우거나 다른 빈 카드를 골라주세요."
              : move === "dup"
              ? "그 회원은 옮기려는 카드를 이미 인증했어요. 이 인증은 반려하거나, 기존 인증을 먼저 정리해 주세요."
              : "카드를 옮기지 못했어요. 이미 처리된 인증인지 확인해 주세요."}
          </p>
        )}
        {/* AI 일괄 처리는 판단이 틀려 잠시 꺼 둠 (2026-12-08 운영자 제보: 전혀 다른 카드를 같다고 함). 검증 방식 개선 후 다시 켜기 */}
        {pending.length === 0 ? (
          <EmptyState>확인할 인증이 없어요.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {pending.map((p) => (
              <AdminQueueItem key={p.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
                <div className="flex gap-3">
                  <figure className="w-28 shrink-0">
                    {p.photocard_catalog && <CardImage card={p.photocard_catalog} />}
                    <figcaption className="mt-1 text-center text-[11px] text-ink-soft">도감 카드</figcaption>
                  </figure>
                  <figure className="w-40 shrink-0">
                    {proofUrls.get(p.photo_path) ? (
                      <a href={proofUrls.get(p.photo_path)} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 인증 사진(임시 주소) */}
                        <img src={proofUrls.get(p.photo_path)} alt="회원 인증 사진" className="max-h-60 w-full border border-lilac-200 object-contain" />
                      </a>
                    ) : (
                      <div className="flex h-40 items-center justify-center bg-lilac-50 text-xs text-ink-soft">사진을 불러오지 못했어요</div>
                    )}
                    <figcaption className="mt-1 text-center text-[11px] text-ink-soft">회원이 찍은 사진 (누르면 크게)</figcaption>
                  </figure>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
                  {proofUrls.get(p.photo_path) && <AdminProofCheck proofId={p.id} photoUrl={proofUrls.get(p.photo_path)!} cardId={p.card_id} />}
                  <p>
                    <b>{p.profiles?.nickname ?? "알 수 없음"}</b>
                    <span className="ml-2 text-xs text-ink-soft">{formatFullDateTime(p.created_at)}</span>
                  </p>
                  {p.photocard_catalog && (
                    <p className="text-ink-soft">
                      {p.photocard_catalog.album} · {pokedexMemberName(p.photocard_catalog.member)}
                      {p.photocard_catalog.label && ` · ${p.photocard_catalog.label}`}
                    </p>
                  )}
                  {/* 회원이 카드를 잘못 골랐으면 맞는 카드로 옮기기 */}
                  <form action={moveProof} className="flex flex-wrap items-center gap-2 text-xs">
                    <input type="hidden" name="id" value={p.id} />
                    <select name="cardId" defaultValue={p.card_id} className="min-w-0 max-w-full flex-1 border border-lilac-200 bg-surface px-2 py-1.5">
                      {catalogAlbums.map((al) => (
                        <optgroup key={al} label={al}>
                          {catalog
                            .filter((c) => c.album === al)
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {pokedexMemberName(c.member)}
                                {c.label ? ` · ${c.label}` : ""}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                    <button type="submit" className="border border-lilac-300 bg-surface px-3 py-1.5 font-semibold text-lilac-700 hover:bg-lilac-50">
                      카드 바꾸기
                    </button>
                  </form>
                  <p className="text-xs">
                    {p.share_image ? (
                      <span className="font-semibold text-lilac-700">✓ 도감 이미지 공개 동의</span>
                    ) : (
                      <span className="text-ink-soft">공개 동의 안 함 (수집 인증만)</span>
                    )}
                  </p>
                  <div className="mt-auto flex flex-wrap items-end gap-2">
                    <form action={approveProof} data-done>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="border border-lilac-500 bg-lilac-500 px-4 py-1.5 font-bold text-white hover:bg-lilac-700">
                        {p.share_image && !p.photocard_catalog?.image_path ? "승인 + 도감 채우기" : "승인"}
                      </button>
                    </form>
                    {p.share_image && (
                      <form action={approveProof} data-done>
                        <input type="hidden" name="id" value={p.id} />
                        {p.photocard_catalog?.image_path ? (
                          <input type="hidden" name="useAsImage" value="1" />
                        ) : (
                          <input type="hidden" name="skipImage" value="1" />
                        )}
                        <button type="submit" className="border border-lilac-200 bg-surface px-3 py-1.5 font-bold text-ink-soft hover:bg-lilac-50">
                          {p.photocard_catalog?.image_path ? "승인 + 도감 이미지 교체" : "승인만 (사진은 도감에 안 씀)"}
                        </button>
                      </form>
                    )}
                    <form action={rejectProof} data-done className="flex flex-1 gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        name="reason"
                        maxLength={200}
                        placeholder="반려 사유 (비우면 기본 문구)"
                        className="min-w-0 flex-1 border border-lilac-200 px-2 py-1.5 text-sm"
                      />
                      <button type="submit" className="border border-lilac-200 bg-surface px-3 py-1.5 hover:bg-lilac-50">
                        반려
                      </button>
                    </form>
                  </div>
                </div>
              </AdminQueueItem>
            ))}
          </ul>
        )}
      </section>

      {/* 도감 카드 등록 */}
      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">도감에 카드 등록</h2>
        <div className="card p-5">
          <CatalogForm albums={albums} />
        </div>
      </section>

      {/* 도감 사진 최적화 (Supabase 전송량 절약) */}
      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">도감 사진 최적화</h2>
        <div className="card space-y-2 p-5">
          <p className="text-sm text-ink-soft">
            예전에 올린 사진을 작게 다시 저장하고, 방문자 브라우저가 1년 동안 다시 받지 않게 합니다. 한 번만 누르면 돼요.
          </p>
          <CatalogOptimizeButton remaining={unoptimized} />
        </div>
      </section>

      {/* 등록된 카드 (세트별) */}
      <section>
        <h2 className="mb-3 border-b-2 border-lilac-500 pb-1.5 font-bold">
          등록된 카드 <span className="text-lilac-500">{catalog.length}</span>장
          <span className="ml-2 text-xs font-normal text-ink-soft">
            이미지 없는 카드 {catalog.filter((c) => !c.image_path).length}장
          </span>
        </h2>
        {catalog.length === 0 ? (
          <EmptyState>아직 등록된 카드가 없어요.</EmptyState>
        ) : (
          <div className="space-y-2">
            {[...groupBySet(catalog).entries()].map(([set, cards]) => (
              <details key={set} className="card">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
                  {set} <span className="font-normal text-ink-soft">· {cards.length}장 (이미지 없음 {cards.filter((c) => !c.image_path).length})</span>
                </summary>
                <form action={updateSetSourceUrl} className="flex gap-2 border-t border-lilac-100 px-4 pt-3 text-xs">
                  <input type="hidden" name="source" value={cards[0].source ?? "앨범"} />
                  <input type="hidden" name="album" value={cards[0].album} />
                  <input
                    name="url"
                    type="url"
                    maxLength={500}
                    defaultValue={cardSourceUrl(cards[0]) ?? ""}
                    placeholder="공식 공지·기사 링크 (https://…)"
                    aria-label="세트 출처 링크"
                    className="min-w-0 flex-1 border border-lilac-200 px-2 py-1.5"
                  />
                  <button type="submit" className="shrink-0 border border-lilac-200 bg-surface px-3 py-1.5 hover:bg-lilac-50">
                    출처 링크 저장
                  </button>
                </form>
                <ul className="grid grid-cols-3 gap-3 p-4 sm:grid-cols-6">
                  {cards.map((c) => (
                    <li key={c.id} className="text-xs">
                      <CardImage card={c} />
                      <p className="mt-1 truncate font-semibold">{pokedexMemberName(c.member)}</p>
                      {c.label && <p className="truncate text-ink-soft">{c.label}</p>}
                      <details className="mt-1">
                        <summary className="cursor-pointer text-lilac-700 underline">멤버 분류 수정</summary>
                        <form action={updateCatalogMember} className="mt-1 flex gap-1">
                          <input type="hidden" name="id" value={c.id} />
                          <select name="member" defaultValue={c.member} aria-label={`멤버 분류 #${c.id}`} className="min-w-0 flex-1 border border-lilac-200 bg-surface px-1 py-1">
                            {pokedexMembers.map((member) => <option key={member.slug} value={member.slug}>{member.name}</option>)}
                          </select>
                          <button type="submit" className="border border-lilac-200 px-2 py-1">저장</button>
                        </form>
                      </details>
                      {c.image_path && (
                        <details className="mt-0.5">
                          <summary className="cursor-pointer text-lilac-700 underline">다른 카드로 옮기기</summary>
                          <form action={moveCatalogImage} className="mt-1 space-y-1">
                            <input type="hidden" name="id" value={c.id} />
                            <select name="toId" required className="w-full border border-lilac-200 bg-surface px-1 py-1">
                              {catalogAlbums.map((al) => (
                                <optgroup key={al} label={al}>
                                  {catalog
                                    .filter((x) => x.album === al && !x.image_path)
                                    .map((x) => (
                                      <option key={x.id} value={x.id}>
                                        {pokedexMemberName(x.member)}
                                        {x.label ? ` · ${x.label}` : ""}
                                      </option>
                                    ))}
                                </optgroup>
                              ))}
                            </select>
                            <button type="submit" className="w-full border border-lilac-300 bg-surface py-1 font-semibold text-lilac-700 hover:bg-lilac-50">
                              옮기기
                            </button>
                          </form>
                        </details>
                      )}
                      <div className="mt-0.5 flex gap-2">
                        <CatalogImageButton card={c} />
                      </div>
                      {c.image_path && (
                          <form action={clearCatalogImage} className="mt-2 space-y-1">
                            <input type="hidden" name="id" value={c.id} />
                            <input type="hidden" name="confirmClear" value="yes" />
                            <button type="submit" className="border border-lilac-200 px-2 py-1 text-ink-soft">삭제 (이미지만 제거)</button>
                            <p className="text-ink-soft">카드 항목과 회원 수집 기록은 유지됩니다.</p>
                          </form>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────── 라이브 ───────── */

type LiveLinkRow = { id: number; title: string; url: string; starts_at: string; ends_at: string };

/** 입력칸 기본값: 지금 한국 시간 "2026-10-28T15:40" */
function kstInputNow() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 16).replace(" ", "T");
}

async function LiveSection() {
  const supabase = await createClient();
  // 끝난 지 7일 안 된 것까지 보여줌
  const { data } = await supabase
    .from("live_links")
    .select("id, title, url, starts_at, ends_at")
    .gt("ends_at", new Date(Date.now() - 7 * 86_400_000).toISOString())
    .order("starts_at", { ascending: false })
    .limit(30);
  const rows = (data ?? []) as LiveLinkRow[];
  const now = Date.now();
  const status = (r: LiveLinkRow) =>
    Date.parse(r.ends_at) <= now ? "끝남" : Date.parse(r.starts_at) <= now ? "방송 중" : "예정";

  return (
    <div className="space-y-8">
      <section>
        <h2 className={sectionTitle}>라이브 링크 추가</h2>
        <p className="mb-3 text-sm text-ink-soft">
          넣은 시간 동안 사이트 위쪽에 빨간 LIVE 줄이 뜨고 /live 에서 바로 볼 수 있어요. 시작 30분 전부터는 &quot;곧 LIVE&quot;로
          보여요. 유튜브 주소면 사이트 안에서 바로 재생돼요 (방송사가 퍼가기를 막은 영상은 유튜브로 안내).
        </p>
        <form action={addLiveLink} className="card grid gap-3 p-4 text-sm sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="font-semibold">제목</span>
            <input name="title" required maxLength={80} placeholder="예: 쇼! 음악중심 리센느 컴백 무대" className={`${inputClass} mt-1`} />
          </label>
          <label className="sm:col-span-2">
            <span className="font-semibold">라이브 주소</span>
            <input
              name="url"
              type="url"
              required
              pattern="https://.*"
              placeholder="https://www.youtube.com/watch?v=..."
              className={`${inputClass} mt-1`}
            />
          </label>
          <label>
            <span className="font-semibold">시작 (한국 시간)</span>
            <input name="startsAt" type="datetime-local" required defaultValue={kstInputNow()} className={`${inputClass} mt-1`} />
          </label>
          <label>
            <span className="font-semibold">길이</span>
            <select name="hours" defaultValue="2" className={`${inputClass} mt-1`}>
              {[1, 2, 3, 4, 6].map((h) => (
                <option key={h} value={h}>
                  {h}시간
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="border border-red-500 bg-red-500 px-4 py-2 font-bold text-white sm:col-span-2">
            LIVE 추가
          </button>
        </form>
      </section>

      <section>
        <h2 className={sectionTitle}>라이브 목록</h2>
        {rows.length === 0 ? (
          <EmptyState>아직 넣은 라이브가 없어요.</EmptyState>
        ) : (
          <ul className="card divide-y divide-lilac-100 text-sm">
            {rows.map((r) => {
              const st = status(r);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
                  <span
                    className={`px-1.5 py-0.5 text-xs font-bold ${
                      st === "방송 중" ? "bg-red-500 text-white" : st === "예정" ? "bg-lilac-100 text-lilac-700" : "bg-ink/10 text-ink-soft"
                    }`}
                  >
                    {st}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{r.title}</span>
                    <span className="block text-xs text-ink-soft tabular-nums">
                      {formatFullDateTime(r.starts_at)} ~ {formatFullDateTime(r.ends_at).slice(-5)} ·{" "}
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline">
                        주소 열기
                      </a>
                    </span>
                  </span>
                  {st !== "끝남" && (
                    <form action={endLiveLink}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="border border-lilac-300 bg-surface px-2.5 py-1">
                        {st === "예정" ? "취소" : "지금 끝내기"}
                      </button>
                    </form>
                  )}
                  <form action={deleteLiveLink}>
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className="border border-lilac-200 bg-surface px-2.5 py-1 text-ink-soft">
                      삭제
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ───────── 문의 ───────── */

const inquiryCategoryLabels: Record<Inquiry["category"], string> = {
  suggestion: "건의·제안",
  report: "신고",
  bug: "오류 제보",
  other: "기타",
};

type AdminInquiry = Inquiry & { profiles: Author };

async function InquiriesSection() {
  const supabase = await createClient();
  // 답변 안 한 문의는 전부, 처리한 문의는 최근 30개
  const [{ data: open }, { data: done }] = await Promise.all([
    supabase
      .from("inquiries")
      .select(`*, profiles(${PROFILE_COLUMNS})`)
      .is("replied_at", null)
      .is("closed_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("inquiries")
      .select(`*, profiles(${PROFILE_COLUMNS})`)
      .or("replied_at.not.is.null,closed_at.not.is.null")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const openRows = (open ?? []) as unknown as AdminInquiry[];
  const doneRows = (done ?? []) as unknown as AdminInquiry[];

  return (
    <div className="space-y-8">
      <section>
        <h2 className={sectionTitle}>
          답변 안 한 문의 <span className="text-lilac-500">{openRows.length}</span>건
        </h2>
        <p className="mb-3 text-sm text-ink-soft">
          오래된 문의가 위에 있어요. 답변을 보내면 회원에게 알림이 가고, 회원은 문의 화면에서 답변을 봐요.
        </p>
        {openRows.length === 0 ? (
          <EmptyState>답변할 문의가 없어요. 👍</EmptyState>
        ) : (
          <ul className="space-y-3">
            {openRows.map((q) => (
              <InquiryItem key={q.id} q={q} />
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={sectionTitle}>처리한 문의 (최근 30개)</h2>
        {doneRows.length === 0 ? (
          <EmptyState>아직 처리한 문의가 없어요.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {doneRows.map((q) => (
              <InquiryItem key={q.id} q={q} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function InquiryItem({ q }: { q: AdminInquiry }) {
  const status = inquiryStatus(q);
  return (
    <li className={`card p-4 text-sm ${status === "open" ? "border-lilac-500" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className={`px-1.5 py-0.5 font-bold ${q.category === "report" ? "bg-blush-400 text-white" : "bg-lilac-100 text-lilac-700"}`}>
          {inquiryCategoryLabels[q.category] ?? q.category}
        </span>
        <Nickname author={q.profiles} className="font-semibold" />
        <span className="text-ink-soft tabular-nums">{formatFullDateTime(q.created_at)}</span>
        {status === "answered" && <span className="font-bold text-lilac-700">답변 완료</span>}
        {status === "closed" && <span className="font-bold text-ink-soft">답변 없이 처리</span>}
      </div>
      <p className="mt-2 break-words whitespace-pre-wrap">{q.content}</p>

      <form action={replyInquiry} className="mt-3 space-y-2">
        <input type="hidden" name="id" value={q.id} />
        <textarea
          name="reply"
          required
          maxLength={2000}
          rows={3}
          defaultValue={q.reply ?? ""}
          placeholder="답변을 적어주세요. 회원에게 그대로 보여요."
          className={`${inputClass} leading-relaxed`}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="submit" className="border border-lilac-500 bg-lilac-500 px-3 py-1.5 font-bold text-white">
            {q.reply ? "답변 고치기" : "답변 보내기"}
          </button>
        </div>
      </form>
      <div className="mt-2 flex flex-wrap justify-end gap-2 text-xs">
        {status !== "answered" && (
          <form action={closeInquiry}>
            <input type="hidden" name="id" value={q.id} />
            {status === "closed" && <input type="hidden" name="reopen" value="1" />}
            <button type="submit" className="border border-lilac-300 bg-surface px-2.5 py-1">
              {status === "closed" ? "다시 열기" : "답변 없이 처리"}
            </button>
          </form>
        )}
        <form action={deleteInquiry}>
          <input type="hidden" name="id" value={q.id} />
          <button type="submit" className="border border-lilac-200 bg-surface px-2.5 py-1 text-ink-soft">
            삭제
          </button>
        </form>
      </div>
    </li>
  );
}

type QuizGameRow = {
  id: number;
  created_at: string;
  name: string;
  nickname: string | null;
  mode: "duel" | "solo";
  score: number;
  ms: number;
  opponent: string | null;
  opponent_score: number | null;
  result: "win" | "lose" | "draw" | "forfeit" | "unknown" | null;
  locale: string | null;
};

const QUIZ_RESULT: Record<string, string> = { win: "🏆 승", lose: "패", draw: "무", forfeit: "🏆 부전승", unknown: "결과 모름" };
const LOCALE_FLAG: Record<string, string> = { ko: "🇰🇷", ja: "🇯🇵", en: "🌐" };

/** 퀴즈 배틀 대전 기록 (0021 SQL). 비회원 포함 최근 150판 */
async function QuizSection() {
  const supabase = await createClient();
  const [{ data: statRows }, { data }] = await Promise.all([supabase.rpc("admin_quiz_stats"), supabase.rpc("admin_quiz_games", { p_limit: 150 })]);
  const st = (Array.isArray(statRows) ? statRows[0] : null) as { today: number; total: number; duels: number; member_games: number; avg_score: number | null } | null;
  const rows = (data ?? []) as QuizGameRow[];
  const entries = pairQuizGames(rows);
  const stats = [
    { label: "오늘 판 수", value: st?.today ?? 0 },
    { label: "전체 판 수", value: st?.total ?? 0 },
    // 사람끼리 대결은 두 줄, AI 대결은 한 줄이라 나누지 않고 기록 수 그대로
    { label: "대결 기록 (AI 포함)", value: st?.duels ?? 0 },
    { label: "회원이 한 판", value: st?.member_games ?? 0 },
    { label: "평균 점수", value: st?.avg_score ?? "-" },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h2 className={sectionTitle}>퀴즈 배틀 요약</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {stats.map((x) => (
            <div key={x.label} className="card p-3">
              <p className="text-xs text-ink-soft">{x.label}</p>
              <p className="text-xl font-extrabold tabular-nums">{x.value}</p>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className={sectionTitle}>최근 대전 기록 (최근 150판)</h2>
        <p className="mb-3 text-xs text-ink-soft">
          비회원 판도 포함돼요. 대결은 한 줄에 이긴 사람이 왼쪽으로 보여요. 이름은 각자 정한 별명이고, 회원이면 옆에 닉네임이 붙어요.
        </p>
        {entries.length === 0 ? (
          <EmptyState>아직 기록이 없어요.</EmptyState>
        ) : (
          <ul className="space-y-1.5">
            {entries.map((e) => {
              const time = <span className="w-24 shrink-0 text-xs text-ink-soft tabular-nums">{formatFullDateTime(e.a.created_at).slice(5, 16)}</span>;
              if (e.kind === "pair") {
                // 이긴 사람을 왼쪽에 (부전승 포함)
                const wins = (r: QuizGameRow) => r.result === "win" || r.result === "forfeit";
                const [w, l] = wins(e.b) && !wins(e.a) ? [e.b, e.a] : [e.a, e.b];
                return (
                  <li key={e.a.id} className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                    {time}
                    <span className="text-xs font-bold text-lilac-700">⚔️ 대결</span>
                    <QuizPlayer r={w} badge={QUIZ_RESULT[w.result ?? "unknown"]} strong={wins(w)} />
                    <span className="text-xs font-bold text-blush-400">VS</span>
                    <QuizPlayer r={l} badge={QUIZ_RESULT[l.result ?? "unknown"]} />
                  </li>
                );
              }
              const r = e.a;
              return (
                <li key={r.id} className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                  {time}
                  {r.mode === "duel" ? (
                    <>
                      <span className="text-xs font-bold text-lilac-700">⚔️ 대결</span>
                      <QuizPlayer r={r} badge={QUIZ_RESULT[r.result ?? "unknown"]} strong={r.result === "win" || r.result === "forfeit"} />
                      <span className="text-xs text-ink-soft">
                        vs {r.opponent ?? "?"}
                        {r.opponent_score !== null && ` (${r.opponent_score}/10)`}
                        {r.opponent === "🤖 AI" ? " · AI 대결" : " · 상대 기록 없음"}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-bold text-ink-soft">혼자</span>
                      <QuizPlayer r={r} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * 대결은 두 사람이 각자 기록을 남겨서, 서로 상대 이름이 맞고 2분 안에 남은 두 줄을 한 대결로 묶음.
 * 짝을 못 찾은 대결(상대가 기록 전에 나감 등)과 혼자 풀기는 한 줄 그대로
 */
function pairQuizGames(rows: QuizGameRow[]) {
  const used = new Set<number>();
  const out: ({ kind: "pair"; a: QuizGameRow; b: QuizGameRow } | { kind: "single"; a: QuizGameRow })[] = [];
  for (const a of rows) {
    if (used.has(a.id)) continue;
    used.add(a.id);
    if (a.mode === "duel") {
      const b = rows.find(
        (x) =>
          !used.has(x.id) &&
          x.mode === "duel" &&
          x.name === a.opponent &&
          x.opponent === a.name &&
          Math.abs(Date.parse(x.created_at) - Date.parse(a.created_at)) < 120_000,
      );
      if (b) {
        used.add(b.id);
        out.push({ kind: "pair", a, b });
        continue;
      }
    }
    out.push({ kind: "single", a });
  }
  return out;
}

function QuizPlayer({ r, badge, strong = false }: { r: QuizGameRow; badge?: string; strong?: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {r.locale && <span>{LOCALE_FLAG[r.locale] ?? ""}</span>}
      <span className={strong ? "font-extrabold" : "font-semibold"}>{r.name}</span>
      {r.nickname && <span className="bg-lilac-100 px-1 text-xs text-lilac-700">회원 {r.nickname}</span>}
      <span className="font-bold tabular-nums">
        {r.score}/10 · {(r.ms / 1000).toFixed(3)}초
      </span>
      {badge && <span className={`text-xs ${strong ? "font-bold text-lilac-700" : "text-ink-soft"}`}>{badge}</span>}
      {/* 맞힌 문제당 0.5초보다 빠르면 사람이 풀기 어려움 (0064 SQL 랭킹 기준과 같음) */}
      {r.score > 0 && r.ms < 500 * r.score && (
        <span className="bg-red-100 px-1 text-xs font-bold text-red-700" title="맞힌 문제당 0.5초보다 빠름: 매크로 의심, 랭킹에는 안 올라감">
          ⚠️ 매크로 의심
        </span>
      )}
    </span>
  );
}

type ReferralRow = {
  referrer_id: string;
  referrer: string;
  referred_id: string;
  referred: string;
  joined_at: string | null;
  claimed_at: string;
  days: number;
  confirmed: boolean;
};

/** 친구 초대 이벤트 (0049·0050): 누가 누구를 초대했는지, 확정 여부, 티켓 */
async function EventSection() {
  const supabase = await createClient();
  const [{ data: rows }, { data: stats }, { data: tickets }, { data: shareRows }] = await Promise.all([
    supabase.rpc("admin_referral_list"),
    supabase.rpc("admin_referral_stats"),
    supabase.rpc("admin_referral_tickets"),
    supabase.rpc("admin_event_shares"),
  ]);
  const shares = (shareRows ?? []) as { user_id: string; nickname: string; url: string; rejected: boolean; created_at: string }[];
  const list = (rows ?? []) as ReferralRow[];
  const st = (stats ?? { codes: 0, new_users: 0 }) as { codes: number; new_users: number };
  const tk = (tickets ?? []) as { user_id: string; nickname: string; tickets: number; invited: number }[];
  const confirmed = list.filter((r) => r.confirmed).length;
  const cards = [
    { label: "초대 링크 만든 회원", value: st.codes },
    { label: "이벤트 기간 새 가입", value: st.new_users },
    { label: "초대로 가입", value: list.length },
    { label: "확정 (출석 1일)", value: confirmed },
    { label: "X 공유 인증", value: shares.filter((x) => !x.rejected).length },
    { label: "확정 티켓 합계", value: tk.reduce((a, b) => a + b.tickets, 0) },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h2 className={sectionTitle}>한눈에 보기</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {cards.map((c) => (
            <div key={c.label} className="card p-3 text-center">
              <p className="text-xs font-semibold text-ink-soft">{c.label}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{c.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          초대 링크는 회원이 /event 에 들어가면 만들어져요. 확정은 초대받은 회원이 12/13까지 하루라도 출석했을 때예요. 운영자 계정은 티켓에서 빠져요.
        </p>
      </section>

      <section>
        <h2 className={sectionTitle}>초대 기록 ({list.length})</h2>
        {list.length === 0 ? (
          <EmptyState>아직 초대 링크로 가입한 회원이 없어요.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="card w-full text-sm">
              <thead>
                <tr className="border-b border-lilac-200 bg-lilac-50 text-left text-xs">
                  <th className="px-3 py-2">초대한 사람</th>
                  <th className="px-3 py-2">가입한 사람</th>
                  <th className="px-3 py-2">가입</th>
                  <th className="px-3 py-2">출석</th>
                  <th className="px-3 py-2">상태</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.referred_id} className="border-b border-lilac-100">
                    <td className="px-3 py-2 font-semibold">{r.referrer}</td>
                    <td className="px-3 py-2">{r.referred}</td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap text-ink-soft tabular-nums">{r.joined_at ? formatFullDateTime(r.joined_at) : "-"}</td>
                    <td className="px-3 py-2 tabular-nums">{r.days}일</td>
                    <td className="px-3 py-2">
                      {r.confirmed ? <span className="bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-700">확정</span> : <span className="bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-700">대기</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitle}>X 공유 인증 ({shares.length})</h2>
        <p className="mb-2 text-xs text-ink-soft">링크를 열어 글이 있는지 확인해 주세요. 지워졌거나 이벤트와 상관없는 글이면 무효로 바꾸면 티켓 1장이 빠져요.</p>
        {shares.length === 0 ? (
          <EmptyState>아직 공유 인증이 없어요.</EmptyState>
        ) : (
          <ul className="card divide-y divide-lilac-100 text-sm">
            {shares.map((x) => (
              <li key={x.user_id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <span className="font-semibold">{x.nickname}</span>
                <a href={x.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-lilac-700 underline">
                  {x.url}
                </a>
                <span className="text-xs text-ink-soft tabular-nums">{formatFullDateTime(x.created_at)}</span>
                <form action={setShareRejected}>
                  <input type="hidden" name="user" value={x.user_id} />
                  <input type="hidden" name="rejected" value={x.rejected ? "0" : "1"} />
                  <button className={`px-2 py-1 text-xs font-bold ${x.rejected ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                    {x.rejected ? "무효 · 되살리기" : "유효 · 무효로"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={sectionTitle}>확정 티켓 ({tk.length}명)</h2>
        {tk.length === 0 ? (
          <EmptyState>아직 확정된 티켓이 없어요.</EmptyState>
        ) : (
          <ol className="card divide-y divide-lilac-100 text-sm">
            {tk.map((t, i) => (
              <li key={t.user_id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-6 text-center font-bold text-lilac-500">{i + 1}</span>
                <span className="flex-1 font-semibold">{t.nickname}</span>
                <span className="text-xs text-ink-soft">초대 {t.invited}명</span>
                <span className="font-extrabold tabular-nums">🎟️ {t.tickets}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
