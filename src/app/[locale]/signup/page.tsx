import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import SocialLogin from "@/components/SocialLogin";
import { getEnabledProviders } from "@/lib/auth-providers";
import { PageHeader, SupabaseNotice } from "@/components/ui";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.authPage.signupTitle };
}

export default async function SignupPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const providers = isSupabaseConfigured ? await getEnabledProviders() : [];
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-md">
      <PageHeader eyebrow="Sign up" title={m.authPage.signupTitle} description={m.authPage.signupDesc} />
      {isSupabaseConfigured ? (
        <AuthForm mode="signup" social={<SocialLogin providers={providers} />} />
      ) : (
        <SupabaseNotice />
      )}
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/signup 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/signup") };
}
