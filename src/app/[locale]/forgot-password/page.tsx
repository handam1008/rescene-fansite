import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/PasswordForms";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.authPage.forgotTitle };
}

export default async function ForgotPasswordPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-md">
      <PageHeader eyebrow="Password" title={m.authPage.forgotTitle} description={m.authPage.forgotDesc} />
      {isSupabaseConfigured ? <ForgotPasswordForm /> : <SupabaseNotice />}
      <p className="mt-4 text-center text-sm">
        <Link href="/login" className="text-lilac-700 underline">
          {m.authPage.backToLogin}
        </Link>
      </p>
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/forgot-password 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/forgot-password") };
}
