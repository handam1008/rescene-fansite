import Link from "next/link";
import AttendanceWidget from "@/components/AttendanceWidget";
import BattleBanner from "@/components/BattleBanner";
import ComebackBanner from "@/components/ComebackBanner";
import PushToggle from "@/components/PushToggle";
import VoteChecklist from "@/components/VoteChecklist";
import { getDailyVotes } from "@/lib/daily-votes";
import Countdown from "@/components/Countdown";
import HomeHero from "@/components/HomeHero";
import PokedexNews from "@/components/PokedexNews";
import PopularPosts from "@/components/PopularPosts";
import QuickPoll from "@/components/QuickPoll";
import UpcomingSchedule from "@/components/UpcomingSchedule";
import YouTubeLite from "@/components/YouTubeLite";
import { VoteStatusBadge } from "@/components/VoteCard";
import { EmptyState, MoreLink, SampleBadge } from "@/components/ui";
import { getContributorRanking, getPokedexNews, getPopularPosts } from "@/lib/community";
import { getLatestComeback, getSongs, getVotes } from "@/lib/data";
import { fmt } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { albumLabel } from "@/lib/album";
import { localizeComeback, localizeVote } from "@/lib/localize";
import { getSchedule } from "@/lib/schedule";
import { formatDate, formatDateTime } from "@/lib/format";
import { SITE_URL } from "@/lib/site-url";

/**
 * 구글 검색 결과 위에 "Vercel" 대신 사이트 이름이 나오게 하는 정보 (구글 사이트 이름 구조화 데이터, 홈에만)
 */
const SITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "RESCENE 팬사이트",
  alternateName: ["리센느 팬사이트", "RESCENE Fan Site", "리센느 비공식 팬사이트"],
  url: `${SITE_URL}/`,
});

// 인기글·투표 상태가 시간에 따라 바뀌므로 5분마다 다시 생성
export const revalidate = 300;

export default async function HomePage() {
  const [rawComeback, songs, votes, popularPosts, schedule, pokedex, ranking] = await Promise.all([
    getLatestComeback(),
    getSongs(),
    getVotes(),
    getPopularPosts(5),
    getSchedule(),
    getPokedexNews(5),
    getContributorRanking(10),
  ]);
  const { m, locale } = await getI18n();
  const dailyVotes = await getDailyVotes(locale);
  const comeback = rawComeback && localizeComeback(rawComeback, locale);
  const latestSong = songs[0];
  const activeVotes = votes
    .filter((v) => v.status !== "ended")
    .slice(0, 2)
    .map((v) => localizeVote(v, locale));

  return (
    <div className="space-y-8">
      {/* 직접 만든 고정 JSON (사용자 입력 없음) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      <HomeHero />

      {/* 컴백 24시간 전부터: 빨간 카운트다운 띠 (공개 뒤 24시간은 "지금 공개!") */}
      {comeback && <ComebackBanner target={comeback.releaseDate} album={comeback.albumTitle} />}

      {/* 들어오자마자 보이게: 실시간 대기 인원이 보이는 퀴즈 배틀 배너 */}
      {/* 오늘의 투표: 매일 들어올 이유 (체크·연속 기록·경험치) */}
      {/* 매일 투표 알림 받기 (켜면 사라짐) */}
      {dailyVotes.length > 0 && <PushToggle variant="banner" />}
      {dailyVotes.length > 0 && <VoteChecklist votes={dailyVotes} />}

      <BattleBanner />

      <QuickPoll />

      {/* 컴백 응원 가이드 · 컴백 응원 롤링페이퍼 */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/guide" className="card btn flex items-center justify-between gap-3 border-lilac-400 p-4 hover:bg-lilac-50">
          <span>
            <span className="block font-extrabold">{m.guide.homeLink}</span>
            <span className="mt-0.5 block text-xs text-ink-soft">{m.guide.homeDesc}</span>
          </span>
          <span aria-hidden className="text-lilac-500">→</span>
        </Link>
        <Link href="/cheer" className="card btn flex items-center justify-between gap-3 p-4 hover:bg-lilac-50">
          <span>
            <span className="block font-extrabold">{m.cheer.homeLink}</span>
            <span className="mt-0.5 block text-xs text-ink-soft">{m.cheer.desc}</span>
          </span>
          <span aria-hidden className="text-lilac-500">→</span>
        </Link>
      </div>

      {/* 출석 체크 + 경험치 TOP10: 휴대폰·좁은 화면은 여기(홈 중간), 넓은 PC 는 오른쪽 사이드바 아래 */}
      <AttendanceWidget className="wide:hidden" />

      <div className="grid gap-5 md:grid-cols-3">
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

        {/* 투표 */}
        <section className="card flex flex-col p-5">
          <h2 className="font-bold">{m.home.voteTitle}</h2>
          {activeVotes.length > 0 ? (
            <ul className="mt-4 flex-1 space-y-3">
              {activeVotes.map((vote) => (
                <li key={vote.id} className="border border-lilac-100 bg-lilac-50 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <VoteStatusBadge status={vote.status} />
                    <SampleBadge show={vote.isSample} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{vote.awardName}</p>
                  <p className="text-xs text-ink-soft">{fmt(m.home.voteEnds, { date: formatDateTime(vote.endDate, locale) })}</p>
                  {vote.alert && <p className="mt-1.5 text-xs font-bold text-red-600">⚠️ {vote.alert}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 flex-1">
              <EmptyState>{m.home.noVote}</EmptyState>
            </div>
          )}
          <div className="mt-4">
            <MoreLink href="/votes">{m.home.voteMore}</MoreLink>
          </div>
        </section>
      </div>

      {/* 넓은 PC 화면에서는 양옆 사이드바에 같은 내용이 있어서 숨김 */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 wide:hidden">
        <PopularPosts posts={popularPosts} />
        <UpcomingSchedule events={schedule.upcoming.slice(0, 5)} />
      </div>

      {pokedex && pokedex.total > 0 && <PokedexNews {...pokedex} ranking={ranking} />}
    </div>
  );
}
