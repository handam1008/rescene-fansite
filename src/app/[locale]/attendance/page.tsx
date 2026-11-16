import type { Metadata } from "next";
import Link from "next/link";
import CheckInButton from "@/components/CheckInButton";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { levelProgress, levels } from "@/data/levels";
import TitleChip, { type ChipVariant } from "@/components/TitleChip";
import { fmt } from "@/i18n/config";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { formatMonthYear } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.attend.title, description: m.attend.desc };
}

export const dynamic = "force-dynamic";

const kst = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

export default async function AttendancePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m, locale } = await getI18n();
  if (!isSupabaseConfigured) return <SupabaseNotice />;
  const a = m.attend;
  const user = await getCurrentUser();
  const supabase = await createClient();

  const today = kst(new Date());
  const [year, month] = today.split("-").map(Number);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [{ data: rankRows }, mine] = await Promise.all([
    supabase.rpc("exp_ranking", { p_limit: 20 }),
    user
      ? Promise.all([
          supabase.from("attendance").select("day, streak").eq("user_id", user.id).order("day", { ascending: false }).limit(400),
          supabase.from("exp_events").select("id, kind, amount, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(15),
        ])
      : null,
  ]);
  const ranking = (Array.isArray(rankRows) ? rankRows : []) as { user_id: string; nickname: string; exp: number }[];
  const days = ((mine?.[0].data ?? []) as { day: string; streak: number }[]).map((d) => ({ day: String(d.day), streak: d.streak }));
  const history = (mine?.[1].data ?? []) as { id: number; kind: keyof typeof a.kinds; amount: number; created_at: string }[];
  const checkedToday = days[0]?.day === today;
  const yesterday = kst(new Date(Date.now() - 86_400_000));
  // 오늘이나 어제 출석했으면 연속 기록이 살아 있음
  const streak = days[0] && (days[0].day === today || days[0].day === yesterday) ? days[0].streak : 0;
  const monthDays = new Set(days.filter((d) => d.day >= monthStart).map((d) => Number(d.day.slice(8))));
  const exp = user?.exp ?? 0;
  const prog = levelProgress(exp);

  // 이번 달 달력 칸 (일요일 시작)
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: last }, (_, i) => i + 1)];
  const todayNum = Number(today.slice(8));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader eyebrow="Check-in" title={a.title} description={a.desc} />

      {!user ? (
        <section className="card p-6 text-center">
          <p className="text-lg font-extrabold">{a.loginTitle}</p>
          <p className="mt-1 text-sm text-ink-soft">{a.loginDesc}</p>
          <Link href="/login?next=/attendance" className="btn mt-4 inline-block border-2 border-lilac-500 bg-lilac-500 px-6 py-2.5 font-bold text-white">
            {a.loginButton}
          </Link>
        </section>
      ) : (
        <>
          <section className="card space-y-5 p-5 sm:p-6">
            <CheckInButton done={checkedToday} />
            <p className="-mt-3 text-center text-xs text-ink-soft">{a.autoNote}</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-lilac-50 p-3">
                <p className="text-xs text-ink-soft">{a.streak}</p>
                <p className="mt-0.5 text-2xl font-extrabold text-lilac-700 tabular-nums">🔥 {fmt(a.streakDays, { n: streak })}</p>
              </div>
              <div className="bg-lilac-50 p-3">
                <p className="text-xs text-ink-soft">{a.totalDays}</p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{fmt(a.streakDays, { n: days.length })}</p>
              </div>
              <div className="bg-lilac-50 p-3">
                <p className="text-xs text-ink-soft">{a.myExp}</p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{exp.toLocaleString()}</p>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <TitleChip big label={`Lv.${prog.now.level} ${prog.now.name[locale]}`} variant={`lv${prog.now.level}` as ChipVariant} />
                <span className="text-xs text-ink-soft">
                  {prog.next ? fmt(a.toNext, { n: prog.left, name: `Lv.${prog.next.level} ${prog.next.name[locale]}` }) : a.maxLevel}
                </span>
              </div>
              <div className="mt-2 h-3 bg-lilac-100" aria-hidden>
                <div className="h-full bg-gradient-to-r from-lilac-400 to-blush-400 transition-[width]" style={{ width: `${prog.pct}%` }} />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">📅 {fmt(a.calendar, { month: formatMonthYear(year, month, locale) })}</h2>
            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
              {a.weekdays.map((w) => (
                <span key={w} className="py-1 font-semibold text-ink-soft">
                  {w}
                </span>
              ))}
              {cells.map((d, i) =>
                d === null ? (
                  <span key={`e${i}`} />
                ) : (
                  <span
                    key={d}
                    className={`flex aspect-square items-center justify-center text-sm tabular-nums ${
                      monthDays.has(d) ? "bg-lilac-500 font-bold text-white" : d === todayNum ? "border-2 border-lilac-400 font-bold" : "bg-lilac-50 text-ink-soft"
                    }`}
                  >
                    {monthDays.has(d) ? "💜" : d}
                  </span>
                ),
              )}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">{a.historyTitle}</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">{a.historyEmpty}</p>
            ) : (
              <ul className="mt-2 divide-y divide-lilac-100 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between gap-3 py-1.5">
                    <span>{a.kinds[h.kind] ?? h.kind}</span>
                    <span className="font-bold text-lilac-700 tabular-nums">+{h.amount}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold">{a.howTitle}</h2>
          <ul className="mt-2 divide-y divide-lilac-100 text-sm">
            {a.how.map(([what, gain]) => (
              <li key={what} className="flex justify-between gap-3 py-1.5">
                <span>{what}</span>
                <span className="shrink-0 font-semibold text-lilac-700">{gain}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 font-bold">{a.levelsTitle}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {levels.map((l) => (
              <li key={l.level} className="flex items-center justify-between gap-2">
                <TitleChip big label={`Lv.${l.level} ${l.name[locale]}`} variant={`lv${l.level}` as ChipVariant} />
                <span className="text-xs text-ink-soft tabular-nums">{fmt(a.levelMin, { n: l.min })}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-bold">{a.rankingTitle}</h2>
          {ranking.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">{a.rankingEmpty}</p>
          ) : (
            <ol className="mt-2 divide-y divide-lilac-100 text-sm">
              {ranking.map((r, i) => {
                const lv = levelProgress(r.exp).now;
                const isMe = r.user_id === user?.id;
                return (
                  <li key={r.user_id} className={`flex items-center gap-2 py-1.5 ${isMe ? "bg-lilac-50 font-bold" : ""}`}>
                    <span className="w-6 shrink-0 text-center font-extrabold text-lilac-700 tabular-nums">{i + 1}</span>
                    <TitleChip label={`Lv.${lv.level}`} title={`Lv.${lv.level} ${lv.name[locale]}`} variant={`lv${lv.level}` as ChipVariant} />
                    <span className="min-w-0 flex-1 truncate">
                      {r.nickname}
                      {isMe && <span className="ml-1 text-xs text-lilac-700">({a.me})</span>}
                    </span>
                    <span className="shrink-0 tabular-nums">{r.exp.toLocaleString()} EXP</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
