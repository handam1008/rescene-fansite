import type { Metadata } from "next";
import Link from "next/link";
import AttendanceWidget from "@/components/AttendanceWidget";
import BattleBanner from "@/components/BattleBanner";
import ComebackBanner from "@/components/ComebackBanner";
import VoteChecklist from "@/components/VoteChecklist";
import { getDailyVotes } from "@/lib/daily-votes";
import Countdown from "@/components/Countdown";
import BalanceGame from "@/components/BalanceGame";
import HomeHero from "@/components/HomeHero";
import ReferralHomeCard from "@/components/ReferralHomeCard";
import ReferralNudge from "@/components/ReferralNudge";
import NewsBanner from "@/components/NewsBanner";
import RegularThanks from "@/components/RegularThanks";
import PokedexNews from "@/components/PokedexNews";
import SiteGoalCard from "@/components/SiteGoalCard";
import PopularPosts from "@/components/PopularPosts";
import UpcomingSchedule from "@/components/UpcomingSchedule";
import YouTubeLite from "@/components/YouTubeLite";
import { MoreLink, SampleBadge } from "@/components/ui";
import { getContributorRanking, getPokedexNews, getPopularPosts } from "@/lib/community";
import { getLatestComeback, getSongs } from "@/lib/data";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { albumLabel } from "@/lib/album";
import { localizeComeback } from "@/lib/localize";
import { getSchedule } from "@/lib/schedule";
import { formatDate, formatDateTime } from "@/lib/format";
import { SITE_URL } from "@/lib/site-url";

/**
 * 구글 검색 결과 위에 "Vercel" 대신 사이트 이름이 나오게 하는 정보 (구글 사이트 이름 구조화 데이터, 홈에만)
 */
const SITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "리센느 팬사이트",
  alternateName: ["RESCENE 팬 커뮤니티", "RESCENE 팬사이트", "RESCENE Fan Site", "리센느 비공식 팬사이트"],
  url: `${SITE_URL}/`,
});

/** 구글 검색 결과에서 눈에 띄게: 홈은 사이트 이름 + 할 수 있는 것 */
async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: { absolute: m.meta.homeTitle }, description: m.meta.description, openGraph: { title: m.meta.homeTitle, description: m.meta.description } };
}

// 인기글·투표 상태가 시간에 따라 바뀌므로 5분마다 다시 생성
export const revalidate = 300;

export default async function HomePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const [rawComeback, songs, popularPosts, schedule, pokedex, ranking] = await Promise.all([
    getLatestComeback(),
    getSongs(),
    getPopularPosts(5),
    getSchedule(),
    getPokedexNews(5),
    getContributorRanking(10),
  ]);
  const { m, locale } = await getI18n();
  const dailyVotes = await getDailyVotes(locale);
  const comeback = rawComeback && localizeComeback(rawComeback, locale);
  const latestSong = songs[0];

  return (
    <div className="space-y-8">
      {/* 직접 만든 고정 JSON (사용자 입력 없음) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      {/* 고정 소식 (pin: true): 대문 사진보다 위, 페이지 맨 위 */}
      {/* 친구 초대로 가입한 새 회원: "n일 더 접속하고 응모권 가져가세요!" */}
      <ReferralNudge />
      <NewsBanner locale={locale} pinned />
      {/* 로그인 회원: 내 응모 티켓 + 초대 링크 복사 (친구 초대 이벤트) */}
      <ReferralHomeCard />

      <HomeHero />

      {/* 단골(최근 2주 중 7일 이상 출석)에게만 보이는 감사 인사 */}
      <RegularThanks />

      {/* 단체 사진 바로 아래에 최신 컴백 퀴즈 배틀 표시 */}
      <BattleBanner />

      {/* 오늘의 밸런스 게임: 매일 자정 새 질문, 로그인 없이 원클릭 (data/balance.ts) */}
      <BalanceGame />

      {/* 큰 소식 띠 (초동·1위 등, data/news.ts) */}
      <NewsBanner locale={locale} />

      {/* 컴백 24시간 전부터: 빨간 카운트다운 띠 (공개 뒤 24시간은 "지금 공개!") */}
      {comeback && <ComebackBanner target={comeback.releaseDate} album={comeback.albumTitle} />}

      {/* 오늘의 투표: 매일 들어올 이유 (체크·연속 기록·경험치, 안에 투표 알림 켜기) */}
      {dailyVotes.length > 0 && <VoteChecklist votes={dailyVotes} />}

      <div className="grid gap-5 md:grid-cols-2">
        {/* 컴백 */}
        <section className="card flex flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">{m.home.comebackTitle}</h2>
            {comeback && <SampleBadge show={comeback.isSample} />}
          </div>
          {comeback ? (
            <div className="mt-4 flex-1">
              <Countdown target={comeback.releaseDate} compact />
              <p className="mt-2 font-semibold">{comeback.albumTitle}</p>
              <p className="text-sm text-ink-soft">{fmt(m.home.titleTrack, { t: comeback.titleTrack })}</p>
              <p className="mt-1 text-sm text-ink-soft">{fmt(m.home.releaseAt, { date: formatDateTime(comeback.releaseDate, locale) })}</p>
            </div>
          ) : (
            <p className="mt-4 flex-1 text-sm text-ink-soft">{m.home.noComeback}</p>
          )}
          <div className="mt-4">
            <MoreLink href="/comeback">{m.home.comebackMore}</MoreLink>
            <Link href="/today" className="mt-2 block text-sm font-semibold text-lilac-700 hover:underline">
              {m.today.homeLink} →
            </Link>
          </div>
        </section>

        {/* 신곡 */}
        <section className="card flex flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">{m.home.songTitle}</h2>
            {latestSong && <SampleBadge show={latestSong.isSample} />}
          </div>
          {latestSong ? (
            <div className="mt-4 flex-1">
              {/* 뮤직비디오가 있으면 눌러서 바로 재생, 없으면 앨범 사진, 둘 다 없으면 그라데이션 */}
              {latestSong.youtubeId ? (
                <YouTubeLite
                  videoId={latestSong.youtubeId}
                  title={fmt(m.songs.mvTitle, { title: latestSong.title })}
                  playLabel={fmt(m.songs.playAria, { title: latestSong.title })}
                />
              ) : latestSong.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- 작은 앨범 사진 한 장
                <img src={latestSong.image} alt="" className="aspect-video w-full object-cover" />
              ) : (
                <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-lilac-200 via-blush-100 to-sky-dream-100 text-4xl">
                  ♪
                </div>
              )}
              <p className="mt-3 text-lg font-semibold">{latestSong.title}</p>
              <p className="text-sm text-ink-soft">
                {albumLabel(latestSong.album, locale)} · {formatDate(latestSong.releaseDate, locale)}
              </p>
            </div>
          ) : (
            <p className="mt-4 flex-1 text-sm text-ink-soft">{m.home.noSong}</p>
          )}
          <div className="mt-4">
            <MoreLink href="/songs">{m.home.songMore}</MoreLink>
          </div>
        </section>

      </div>

      {/* 출석 체크 + 경험치 TOP5: 휴대폰·좁은 화면은 여기, 넓은 PC 는 오른쪽 사이드바 아래(TOP10) */}
      <AttendanceWidget className="wide:hidden" limit={5} />

      {/* 넓은 PC 화면에서는 양옆 사이드바에 같은 내용이 있어서 숨김 */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 wide:hidden">
        <PopularPosts posts={popularPosts} />
        <UpcomingSchedule events={schedule.upcoming.slice(0, 5)} />
      </div>

      {pokedex && pokedex.total > 0 && <PokedexNews {...pokedex} ranking={ranking} />}

      {/* 사이트 목표: 리센느에게 닿는 날까지 (CLAUDE.md Site goal) */}
      <SiteGoalCard />

    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: { canonical: "/" } };
}
