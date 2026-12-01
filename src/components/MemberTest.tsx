"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { members, nameOf, type MemberSlug } from "@/data/members";
import { testQuestions, testResults } from "@/data/member-test";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import ShareButtons from "./ShareButtons";

/**
 * 나와 닮은 리센느 멤버는? 테스트. 계산은 전부 브라우저에서 하고 아무것도 저장하지 않음 (서버 부담·개인정보 없음).
 * 결과 주소 /member-test?r=minami 를 열면 그 결과를 보여 줌 (공유용)
 */
export default function MemberTest() {
  const { m, locale } = useI18n();
  const [step, setStep] = useState(-1); // -1 시작 화면, 0.. 질문, 문제 수 = 결과
  const [picks, setPicks] = useState<number[]>([]);
  // 보기 순서: 시작할 때 문제마다 무작위로 섞음 (그냥 두면 첫 보기가 늘 같은 멤버가 되기 때문). 값은 원래 보기 번호
  const [orders, setOrders] = useState<number[][]>(() =>
    testQuestions.map((qn) => qn.options.map((_, i) => i)),
  );
  const shuffleOrders = () =>
    setOrders(
      testQuestions.map((qn) => {
        const a = qn.options.map((_, i) => i);
        for (let i = a.length - 1; i > 0; i--) {
          const k = Math.floor(Math.random() * (i + 1));
          [a[i], a[k]] = [a[k], a[i]];
        }
        return a;
      }),
    );
  const [shared, setShared] = useState<MemberSlug | null>(null);

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("r");
    if (r && members.some((x) => x.slug === r)) {
      setShared(r as MemberSlug);
      setStep(testQuestions.length);
    }
  }, []);

  const total = testQuestions.length;
  const scores = () => {
    const sum: Record<string, number> = {};
    picks.forEach((p, i) => {
      for (const [slug, v] of Object.entries(testQuestions[i].options[p].score))
        sum[slug] = (sum[slug] ?? 0) + (v ?? 0);
    });
    return sum;
  };
  const winner = (): MemberSlug => {
    if (shared) return shared;
    const sum = scores();
    // 점수가 같으면 members.ts 순서가 앞인 멤버
    return members.reduce(
      (best, cur) =>
        (sum[cur.slug] ?? 0) > (sum[best.slug] ?? 0) ? cur : best,
      members[0],
    ).slug;
  };

  const reset = () => {
    setPicks([]);
    setShared(null);
    setStep(-1);
    window.history.replaceState(null, "", window.location.pathname);
  };

  if (step < 0) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-ink-soft">{m.mtest.note}</p>
        <button
          type="button"
          onClick={() => {
            shuffleOrders();
            setStep(0);
          }}
          className="btn mt-5 border border-lilac-500 bg-lilac-500 px-8 py-3 font-bold text-white"
        >
          {m.mtest.start}
        </button>
      </div>
    );
  }

  if (step < total) {
    const qn = testQuestions[step];
    return (
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-ink-soft">
          <span>{fmt(m.mtest.progress, { n: step + 1, total })}</span>
          {step > 0 && (
            <button
              type="button"
              className="underline"
              onClick={() => {
                setPicks((p) => p.slice(0, -1));
                setStep(step - 1);
              }}
            >
              {m.mtest.back}
            </button>
          )}
        </div>
        <div className="mb-4 h-1.5 w-full bg-lilac-100" aria-hidden>
          <div
            className="h-full bg-lilac-500 transition-all"
            style={{ width: `${(step / total) * 100}%` }}
          />
        </div>
        <h2 className="text-lg font-bold">{qn.text[locale]}</h2>
        <div className="mt-4 grid gap-2">
          {orders[step].map((i) => {
            const opt = qn.options[i];
            return (
              <button
                key={i}
                type="button"
                className="btn border-2 border-lilac-200 bg-surface px-4 py-3 text-left text-sm font-semibold hover:border-lilac-400 hover:bg-lilac-50"
                onClick={() => {
                  const next = [...picks.slice(0, step), i];
                  setPicks(next);
                  setStep(step + 1);
                  if (step + 1 === total) {
                    // 결과 주소에 결과를 남겨 두면 새로고침·공유해도 같은 결과가 보임
                    const sum: Record<string, number> = {};
                    next.forEach((p, qi) => {
                      for (const [slug, v] of Object.entries(
                        testQuestions[qi].options[p].score,
                      ))
                        sum[slug] = (sum[slug] ?? 0) + (v ?? 0);
                    });
                    const w = members.reduce(
                      (best, cur) =>
                        (sum[cur.slug] ?? 0) > (sum[best.slug] ?? 0)
                          ? cur
                          : best,
                      members[0],
                    );
                    window.history.replaceState(
                      null,
                      "",
                      `${window.location.pathname}?r=${w.slug}`,
                    );
                  }
                }}
              >
                {opt.text[locale]}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const slug = winner();
  const member = members.find((x) => x.slug === slug)!;
  const res = testResults[slug];
  const name = nameOf(member, locale);
  return (
    <div className="space-y-4">
      {shared && (
        <p className="text-center text-sm font-semibold text-lilac-700">
          {m.mtest.sharedBanner}
        </p>
      )}
      <div className="card overflow-hidden text-center">
        {/* 멤버 색 위의 글자는 밝은 배경 기준 고정색 (다크 모드에서도 그대로) */}
        <div
          className="px-5 py-8 text-[#2b2540]"
          style={{
            background: `linear-gradient(135deg, ${member.color}, #ffffff)`,
          }}
        >
          <p className="text-xs font-bold tracking-widest uppercase">
            {m.mtest.resultLabel}
          </p>
          <p className="mt-3 text-4xl font-black">{name}</p>
          <p className="mt-1 text-lg font-bold">{res.type[locale]}</p>
          <p className="mt-3 text-sm font-semibold">{res.keywords[locale]}</p>
        </div>
        <p className="px-5 py-5 text-left text-sm leading-relaxed">
          {res.desc[locale]}
        </p>
        <p className="px-5 pb-4 text-xs text-ink-soft">{m.mtest.note}</p>
      </div>
      <ShareButtons
        className="justify-center"
        text={fmt(m.mtest.shareText, { name, type: res.type[locale] })}
        path={`${locale === "ko" ? "" : `/${locale}`}/member-test?r=${slug}`}
      />
      <div className="flex flex-wrap justify-center gap-2 text-sm">
        <button
          type="button"
          onClick={reset}
          className="btn border border-lilac-300 bg-surface px-4 py-2 font-bold text-lilac-700 hover:bg-lilac-50"
        >
          {shared ? m.mtest.tryMine : m.mtest.retry}
        </button>
        <Link
          href="/"
          className="btn border border-lilac-300 bg-surface px-4 py-2 font-bold text-lilac-700 hover:bg-lilac-50"
        >
          {m.mtest.visitSite}
        </Link>
      </div>
    </div>
  );
}
