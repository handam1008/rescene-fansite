import { setRequestLocale, type LocaleParams } from "@/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { alternates: { canonical: "/notices/2026-11-06-service-recovery" },
  title: "사이트 이용에 불편을 드려 죄송합니다",
  description: "2026년 11월 6일 서버 장애와 Vercel Pro 전환·복구 및 자율 후원에 관한 운영자 공지입니다.",
};

export default async function ServiceRecoveryNoticePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  return (
    <article lang="ko" className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Notice" title="사이트 이용에 불편을 드려 죄송합니다." />
      <p className="mb-5 text-sm text-ink-soft">
        운영자 공지 · <time dateTime="2026-11-06">2026년 11월 6일</time>
      </p>
      <div className="card space-y-5 p-5 text-sm leading-7 break-keep sm:p-8 sm:text-base">
        <p>안녕하세요. 리센느 팬사이트 운영자입니다.</p>
        <p>2026년 11월 6일 오후 2시부터 3시경까지 사이트 접속이 원활하지 않은 문제가 발생했습니다.</p>
        <p>오픈 5일 만에 약 400명의 리마인분들이 가입해 주시는 등 예상보다 많은 관심을 받으면서, 무료 호스팅 서비스의 CPU 사용 한도를 초과해 사이트가 일시적으로 중단되었습니다.</p>
        <p>이를 해결하기 위해 <strong>Vercel Pro 유료 요금제로 전환하고 결제를 완료하였으며, 현재는 정상적으로 사이트를 이용하실 수 있습니다.</strong> 같은 문제가 반복되지 않도록 서버 최적화 작업도 진행하였습니다.</p>
        <p>학생인 저에게 매달 발생하는 운영비가 적은 금액은 아니지만, 리마인분들이 편하게 소통할 수 있는 공간을 유지하기 위해 제 사비로 운영을 이어갈 생각입니다.</p>
        <p>혹시 사이트 운영을 도와주시거나 후원해 주실 의향이 있으시다면 편하게 <Link href="/contact" prefetch={false} className="font-semibold text-lilac-700 underline">문의해 주세요</Link>.</p>
        <p><strong>후원은 절대 강제나 의무가 아니며, 후원 여부에 따라 사이트 이용에 어떠한 차별이나 불이익도 없습니다.</strong> 사이트를 이용하고 응원해 주시는 것만으로도 정말 감사합니다.</p>
        <p>갑작스러운 사이트 중단으로 불편을 드린 점 다시 한번 사과드립니다.</p>
        <p>앞으로도 리마인분들을 위해 더 좋은 팬사이트를 만들어 나가겠습니다.</p>
        <p>항상 감사드립니다. 💜</p>
      </div>
      <p className="mt-6 text-center">
        <Link href="/" prefetch={false} className="text-sm font-semibold text-lilac-700 underline">홈으로 돌아가기</Link>
      </p>
    </article>
  );
}
