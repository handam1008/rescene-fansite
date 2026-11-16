"use client";

import { useMemo, useState } from "react";
import { cafeSpots, distanceKm, mapLinks, type BirthdayCafe } from "@/data/birthday-cafes";
import { getMember, nameOf } from "@/data/members";
import { fmt, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";

/** "2026-11-27" → "11/27 (금)" */
function dayLabel(day: string, locale: Locale) {
  const md = `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
  const wd = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : locale === "ja" ? "ja-JP" : "en-US", { weekday: "short", timeZone: "Asia/Seoul" }).format(
    new Date(`${day}T12:00:00+09:00`),
  );
  return `${md} (${wd})`;
}

type Origin = { lat: number; lng: number; label: string };

/**
 * 생일카페 카드 목록. 기본은 날짜 순, "내 위치"나 숙소 근처 장소를 고르면 가까운 순으로 정렬하고 거리를 보여줌.
 * 위치는 이 브라우저 안에서 거리 계산에만 쓰고 저장하거나 서버로 보내지 않음
 */
export default function CafeList({ cafes }: { cafes: BirthdayCafe[] }) {
  const { m, locale } = useI18n();
  const t = m.cafes;
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [spot, setSpot] = useState("");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(false);

  const sorted = useMemo(() => {
    if (!origin) return cafes.map((c) => ({ cafe: c, km: undefined as number | undefined }));
    return cafes.map((c) => ({ cafe: c, km: distanceKm(origin, c) })).sort((a, b) => a.km - b.km);
  }, [cafes, origin]);

  function useMyLocation() {
    if (!navigator.geolocation) return setError(true);
    setLocating(true);
    setError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setSpot("");
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: t.myLocation });
      },
      () => {
        setLocating(false);
        setError(true);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function pickSpot(id: string) {
    setSpot(id);
    setError(false);
    const s = cafeSpots.find((x) => x.id === id);
    setOrigin(s ? { lat: s.lat, lng: s.lng, label: s.name[locale] } : null);
  }

  return (
    <>
      <section className="card mb-5 p-4">
        <h2 className="text-sm font-bold">🧭 {t.nearTitle}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="border border-lilac-500 bg-lilac-500 px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            📍 {locating ? t.locating : t.myLocation}
          </button>
          <select
            value={spot}
            onChange={(e) => pickSpot(e.target.value)}
            aria-label={t.pickSpot}
            className="border border-lilac-200 bg-surface px-3 py-2 text-sm focus:border-lilac-500 focus:outline-none"
          >
            <option value="">{t.pickSpot}</option>
            {cafeSpots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name[locale]}
              </option>
            ))}
          </select>
          {origin && (
            <button type="button" onClick={() => { setOrigin(null); setSpot(""); }} className="text-xs font-semibold text-ink-soft underline">
              {t.byDate}
            </button>
          )}
        </div>
        {origin && <p className="mt-2 text-xs font-semibold text-lilac-700">{fmt(t.sortedFrom, { place: origin.label })}</p>}
        {error && <p role="alert" className="mt-2 text-xs text-red-600">{t.locError}</p>}
        <p className="mt-1 text-[11px] text-ink-soft">{t.locNote}</p>
      </section>

      <ul className="grid gap-4 md:grid-cols-2">
        {sorted.map(({ cafe: c, km }) => {
          const links = mapLinks(c.mapQuery);
          const members = c.members.map((slug) => getMember(slug)).filter((x) => x !== undefined);
          return (
            <li key={c.id} className="card flex flex-col p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {members.map((mem) => (
                  <span key={mem.slug} className="px-1.5 text-xs font-bold text-ink" style={{ background: mem.color }}>
                    {nameOf(mem, locale)}
                  </span>
                ))}
                <span className="ml-auto text-xs font-bold text-lilac-700 tabular-nums">
                  {c.start === c.end ? dayLabel(c.start, locale) : `${dayLabel(c.start, locale)} ~ ${dayLabel(c.end, locale)}`}
                </span>
              </div>
              {c.host ? (
                <h2 className="mt-2 font-bold break-words">
                  <a href={`https://x.com/${c.host}`} target="_blank" rel="noopener noreferrer" className="hover:text-lilac-700 hover:underline">
                    {c.title} <span aria-hidden className="text-xs text-ink-soft">↗</span>
                  </a>
                  <a
                    href={`https://x.com/${c.host}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 block text-xs font-semibold text-ink-soft hover:text-ink"
                  >
                    𝕏 {fmt(t.host, { id: c.host })}
                  </a>
                </h2>
              ) : (
                <h2 className="mt-2 font-bold break-words">{c.title}</h2>
              )}
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
                <span>📍 {c.place}</span>
                {km !== undefined && (
                  <span className="text-xs font-bold text-[#d9467f]">{fmt(t.distance, { km: km < 10 ? km.toFixed(1) : Math.round(km) })}</span>
                )}
              </p>
              <p className="text-xs break-keep text-ink-soft">{c.address}</p>
              {c.hours && (
                <p className="mt-1 text-xs text-ink-soft">
                  🕐 {t.hours} {c.hours}
                </p>
              )}
              <div className="mt-3 grid grid-cols-3 gap-1.5 pt-1 text-center text-xs font-bold">
                <a href={links.naver} target="_blank" rel="noopener noreferrer" className="border border-[#03c75a] px-1 py-1.5 text-[#03a94d] hover:bg-[#03c75a]/10">
                  {t.naver}
                </a>
                <a href={links.kakao} target="_blank" rel="noopener noreferrer" className="border border-[#f2c800] px-1 py-1.5 text-[#8a6d00] hover:bg-[#fee500]/30">
                  {t.kakao}
                </a>
                <a href={links.google} target="_blank" rel="noopener noreferrer" className="border border-[#4285f4] px-1 py-1.5 text-[#1a5fd0] hover:bg-[#4285f4]/10">
                  {t.google}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
