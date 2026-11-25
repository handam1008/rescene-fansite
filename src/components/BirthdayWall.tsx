"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { NOTE_COLORS, STICKERS, type BirthdayPaper } from "@/data/birthday-papers";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { countryName, flagOf } from "@/lib/countries";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import AdminBadge from "./AdminBadge";
import BirthdayLetterFlight from "./BirthdayLetterFlight";
import { getMember } from "@/data/members";

type Note = {
  id: number;
  user_id: string;
  content: string;
  color: number;
  sticker: string;
  created_at: string;
  profiles: { nickname: string; is_admin: boolean; country: string | null } | null;
};

const PAGE = 60;
const kstDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

/** 생일 D-day (한국 날짜 기준). 페이지는 미리 만들어 두니 브라우저에서 계산 */
export function BirthdayDday({ birthday }: { birthday: string }) {
  const { m } = useI18n();
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    const today = new Date(`${kstDay(new Date())}T00:00:00+09:00`).getTime();
    setN(Math.round((new Date(`${birthday}T00:00:00+09:00`).getTime() - today) / 86_400_000));
  }, [birthday]);
  if (n === null) return null;
  return (
    <span className="rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-3 py-1 text-sm font-extrabold text-white">
      {n > 0 ? fmt(m.bday.dday, { n }) : n === 0 ? m.bday.today : m.bday.passed}
    </span>
  );
}

/**
 * 생일 롤링페이퍼 판 (0057 SQL). 읽기는 누구나, 쓰기는 로그인 회원 한 사람당 한 장(다시 쓰면 고침).
 * 쪽지는 파스텔 종이에 스티커, 살짝 기울여 붙인 모양. 글자는 늘 어두운 색(다크 모드에서도 종이는 밝음)
 */
export default function BirthdayWall({ paper, name }: { paper: BirthdayPaper; name: string }) {
  const { m, locale } = useI18n();
  const t = m.bday;
  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const [me, setMe] = useState<{ id: string; admin: boolean } | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [color, setColor] = useState(0);
  const [sticker, setSticker] = useState<string>(STICKERS[0]);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [open, setOpen] = useState(true);
  const [flying, setFlying] = useState(false);
  // 편지 날려 보내기: 생일 당일(한국 날짜) 0시부터 모두에게, 그 전에는 운영자만 미리보기
  const [flyOpen, setFlyOpen] = useState(false);
  useEffect(() => {
    const check = () => setFlyOpen(kstDay(new Date()) >= paper.birthday);
    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [paper.birthday]);

  useEffect(() => {
    setOpen(Date.now() < new Date(paper.closes).getTime());
  }, [paper.closes]);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data, count } = await createClient()
      .from("birthday_messages")
      .select("id, user_id, content, color, sticker, created_at, profiles(nickname, is_admin, country)", { count: "exact" })
      .eq("member", paper.slug)
      .eq("year", paper.year)
      .order("created_at", { ascending: false })
      .limit(limit);
    setNotes((data ?? []) as unknown as Note[]);
    setTotal(count ?? 0);
  }, [paper.slug, paper.year, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return setMe(null);
      const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
      setMe({ id: user.id, admin: p?.is_admin === true });
    });
  }, []);

  // 내 쪽지가 있으면 고치기 모드로 채워 둠
  const mine = useMemo(() => (me ? notes.find((n) => n.user_id === me.id) : undefined), [me, notes]);
  useEffect(() => {
    if (!mine) return;
    setText((v) => v || mine.content);
    setColor(mine.color);
    setSticker(mine.sticker);
  }, [mine]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || pending) return;
    setPending(true);
    setMsg(undefined);
    const { error } = await createClient().rpc("write_birthday_message", { p_member: paper.slug, p_content: body, p_color: color, p_sticker: sticker });
    setPending(false);
    if (error) {
      const e2 = error.message ?? "";
      setMsg({ ok: false, text: e2.includes("too fast") ? t.tooFast : e2.includes("banned") ? t.banned : e2.includes("closed") ? t.closed : t.error });
      return;
    }
    setMsg({ ok: true, text: t.done });
    void load();
  }

  async function remove(id: number) {
    if (!window.confirm(t.removeConfirm)) return;
    await createClient().from("birthday_messages").delete().eq("id", id);
    if (mine?.id === id) setText("");
    void load();
  }

  const closesLabel = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(
    new Date(new Date(paper.closes).getTime() - 1000),
  );

  return (
    <div className="space-y-6">
      {/* 쓰기 */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">✍️ {mine ? t.edit : t.write}</h2>
          <p className="text-xs text-ink-soft">{open ? fmt(t.closesAt, { date: closesLabel }) : ""}</p>
        </div>
        {!open ? (
          <p className="mt-2 text-sm text-ink-soft">{t.closed}</p>
        ) : me ? (
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div className="relative rounded-lg p-3 shadow-inner" style={{ backgroundColor: NOTE_COLORS[color] }}>
              <span aria-hidden className="absolute -top-3 -right-1 text-2xl">{sticker}</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                rows={4}
                placeholder={fmt(t.placeholder, { name })}
                aria-label={fmt(t.placeholder, { name })}
                className="w-full resize-none bg-transparent text-sm leading-relaxed font-semibold text-[#3a2d4d] placeholder:text-[#3a2d4d]/50 focus:outline-none"
              />
              <p className="text-right text-[11px] text-[#3a2d4d]/60 tabular-nums">{text.length}/300</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t.color}>
                <span className="mr-1 text-xs text-ink-soft">{t.color}</span>
                {NOTE_COLORS.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={color === i}
                    aria-label={`${t.color} ${i + 1}`}
                    onClick={() => setColor(i)}
                    className={`h-6 w-6 rounded-full border ${color === i ? "border-lilac-700 ring-2 ring-lilac-500" : "border-lilac-200"}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label={t.sticker}>
                <span className="mr-1 text-xs text-ink-soft">{t.sticker}</span>
                {STICKERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={sticker === s}
                    onClick={() => setSticker(s)}
                    className={`h-8 w-8 rounded-md text-lg ${sticker === s ? "bg-lilac-100 ring-2 ring-lilac-500" : "hover:bg-lilac-50"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={pending || !text.trim()}
                className="rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-6 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {pending ? t.posting : mine ? t.update : t.submit}
              </button>
              {msg && (
                <p role="status" className={`text-sm ${msg.ok ? "font-semibold text-lilac-700" : "text-red-600"}`}>
                  {msg.text}
                </p>
              )}
            </div>
          </form>
        ) : me === null ? (
          <Link
            href={`/login?next=/birthday/${paper.slug}`}
            className="mt-3 inline-block rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-6 py-2 text-sm font-bold text-white"
          >
            {t.login}
          </Link>
        ) : null}
      </section>

      {/* 편지 날려 보내기: 생일 당일부터 모두에게, 그 전엔 운영자만 */}
      {(flyOpen || me?.admin) && notes.length > 0 && (
        <section className={`card flex flex-wrap items-center gap-2 p-4 ${flyOpen ? "justify-center border-lilac-400" : "justify-between border-dashed border-lilac-400"}`}>
          {!flyOpen && <span className="text-xs font-bold text-lilac-700">🔒 {t.flyAdminOnly}</span>}
          <button
            type="button"
            onClick={() => setFlying(true)}
            className="rounded-full bg-gradient-to-r from-[#f0609f] to-[#8d6ae0] px-6 py-2 text-sm font-bold text-white"
          >
            {t.flySend}
          </button>
        </section>
      )}
      {flying && (
        <BirthdayLetterFlight
          notes={notes.map((n) => ({ id: n.id, content: n.content, color: n.color, sticker: n.sticker, nickname: n.profiles?.nickname ?? m.home.unknownUser }))}
          total={total}
          name={name}
          kicker={fmt(t.flyKicker, { en: (getMember(paper.slug)?.english ?? paper.slug).toUpperCase(), date: paper.birthday.slice(5).replace("-", ".") })}
          onClose={() => setFlying(false)}
        />
      )}

      {/* 판 */}
      <section>
        <h2 className="mb-3 flex items-baseline gap-2 border-b-2 border-lilac-500 pb-1.5 font-bold">
          💌 {fmt(t.count, { n: total })}
        </h2>
        {notes.length === 0 ? (
          <p className="card p-6 text-center text-sm text-ink-soft">{t.empty}</p>
        ) : (
          <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4">
            {notes.map((n) => {
              const tilt = ["-rotate-1", "rotate-1", "rotate-0", "-rotate-2", "rotate-2", "rotate-0"][n.id % 6];
              const own = me?.id === n.user_id;
              return (
                <li
                  key={n.id}
                  className={`relative mb-4 break-inside-avoid rounded-md p-3 pt-4 shadow-[0_3px_10px_rgba(60,30,90,0.12)] ${tilt} ${own ? "ring-2 ring-[#f0609f]" : ""}`}
                  style={{ backgroundColor: NOTE_COLORS[n.color] ?? NOTE_COLORS[0] }}
                >
                  <span aria-hidden className="absolute -top-3 -right-1 text-2xl drop-shadow">{n.sticker}</span>
                  <p className="text-[11px] font-bold text-[#3a2d4d]/60">To. {name}</p>
                  <p className="mt-1 text-sm leading-snug font-semibold break-words whitespace-pre-wrap text-[#3a2d4d]">{n.content}</p>
                  <p className="mt-2 flex items-center justify-end gap-1 text-[11px] font-semibold text-[#3a2d4d]/70">
                    {n.profiles?.is_admin && <AdminBadge label={m.auth.admin} />}
                    {n.profiles?.country && flagOf(n.profiles.country) && (
                      <span title={countryName(n.profiles.country, locale)}>{flagOf(n.profiles.country)}</span>
                    )}
                    <span className="truncate">From. {n.profiles?.nickname ?? m.home.unknownUser}</span>
                  </p>
                  {me && (own || me.admin) && (
                    <button
                      type="button"
                      onClick={() => remove(n.id)}
                      className="absolute bottom-1 left-2 text-[10px] text-[#3a2d4d]/50 hover:text-[#3a2d4d]"
                    >
                      {t.remove}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {total > notes.length && (
          <button type="button" onClick={() => setLimit((v) => v + PAGE)} className="mt-2 text-sm font-semibold text-lilac-700 hover:underline">
            {t.more}
          </button>
        )}
      </section>
    </div>
  );
}
