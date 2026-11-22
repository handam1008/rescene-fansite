import { setRequestLocale, type LocaleParams } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/notices/2026-11-22-server-upgrade" },
  title: "사이트 일부 기능이 멈췄던 이유와 서버 업그레이드",
  description: "2026년 11월 21일 로그인·글쓰기·출석 기능 중단 원인과 Supabase Pro 업그레이드, 자율 후원에 관한 운영자 공지입니다.",
};

/** 운영자 공지 (한국어만). 영수증 이미지는 주소·이메일·인보이스 번호를 가린 것 */
export default async function ServerUpgradeNoticePage({ params }: LocaleParams) {
  await setRequestLocale(params);
  return (
    <article lang="ko" className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Notice" title="사이트 일부 기능이 멈췄던 이유와 서버 업그레이드" />
      <p className="mb-5 text-sm text-ink-soft">
        운영자 공지 · <time dateTime="2026-11-22">2026년 11월 22일</time>
      </p>
      <div className="card space-y-5 p-5 text-sm leading-7 break-keep sm:p-8 sm:text-base">
        <p>안녕하세요, 리센느 팬사이트 운영자입니다.</p>
        <p>11월 21일 한동안 로그인·글쓰기·출석 같은 기능이 멈췄어요. 불편을 드려 정말 죄송합니다. 🙏</p>
        <p>사이트 데이터를 저장하는 서버(Supabase)의 무료 사용량을 넘어서 서비스가 일시적으로 제한됐던 거예요.</p>
        <p>
          <strong>바로 유료 플랜(Supabase Pro)으로 업그레이드해서 지금은 정상적으로 이용하실 수 있어요.</strong> 아래에 결제 영수증을 첨부합니다.
        </p>
        <figure className="space-y-2">
          <Image
            src="/notices/2026-11-22-supabase-receipt.png"
            alt="Supabase Pro 플랜 결제 영수증: 2026년 11월 22일 결제, 결제 금액 27.50달러(Pro 플랜 25달러와 세금 2.50달러), 이용 기간 11월 22일부터 12월 21일까지"
            width={850}
            height={800}
            className="mx-auto w-full max-w-xl border border-lilac-200 bg-white"
          />
          <figcaption className="text-center text-xs text-ink-soft">개인정보(주소·이메일·인보이스 번호)는 가렸어요.</figcaption>
        </figure>
        <p>이번 업그레이드로 사이트 운영비는 한 달에 약 6만 원 정도가 들어요.</p>
        <p>개인이 운영하다 보니 적은 금액은 아니지만, 그만큼 많은 분들이 찾아와 주셨다는 뜻이라 오히려 감사한 마음이 더 커요.</p>
        <p>매일 출석해 주시고, 글 써 주시고, 투표 함께해 주시는 리마인 여러분 정말 고마워요. 💜</p>
        <p>앞으로는 해외 리마인분들도 더 많이 모일 수 있도록 일본어·영어 지원도 계속 다듬어서, 전 세계 리마인이 함께하는 커뮤니티가 되도록 노력할게요.</p>
        <p>
          혹시 사이트 운영에 마음을 보태 주실 분은 편하게{" "}
          <Link href="/contact" prefetch={false} className="font-semibold text-lilac-700 underline">
            문의해 주세요
          </Link>
          .
        </p>
        <p>
          <strong>후원은 전적으로 자율이며, 후원 여부와 관계없이 이용에는 아무런 차이가 없어요.</strong> 지금처럼 와서 즐겨 주시는 것만으로도 충분히 큰 힘이 됩니다.
        </p>
        <p>리센느에게 닿는 날까지, 앞으로도 잘 지켜 갈게요.</p>
        <p>감사합니다. 💜</p>
      </div>
      <p className="mt-6 text-center">
        <Link href="/" prefetch={false} className="text-sm font-semibold text-lilac-700 underline">
          홈으로 돌아가기
        </Link>
      </p>
    </article>
  );
}
