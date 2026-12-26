"use server";

import { revalidateLocalized } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/[locale]/auth/actions";
import { safeNext } from "@/lib/auth-providers";
import { fmt, LOCALES } from "@/i18n/config";
import { dictionaries } from "@/i18n/messages";
import { getI18n } from "@/i18n/server";
import { isCountryCode } from "@/lib/countries";
import { nicknameFormatOk } from "@/lib/nickname";
import { POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, PROOF_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { listUserFiles, removeFiles } from "@/lib/files-server";

export async function updateNickname(_prev: FormState, formData: FormData): Promise<FormState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  const { m } = await getI18n();
  if (!nicknameFormatOk(nickname)) return { error: fmt(m.authPage.errNickRule, { rule: m.authPage.nickRule }) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  // 대소문자·공백만 다른 닉네임, user_ 로 시작, 운영자 사칭 단어도 막음 (0010 nickname_available)
  const { data: available } = await supabase.rpc("nickname_available", { n: nickname });
  if (available === false) return { error: m.authPage.errNickUnavailable };

  const { error } = await supabase.from("profiles").update({ nickname }).eq("id", user.id);
  if (error) return { error: error.code === "23505" ? m.authPage.errNickInUse : m.account.errNickChange };

  // 예전엔 사이트 전체(모든 페이지·3개 언어)를 비웠음. 가입 직후 닉네임 정할 때도 매번 그래서 홈·갤러리 목록만 바로 바꾸고
  // 나머지(글 상세·포카 등)는 1시간 안에 저절로 바뀜 (2026-12-16 Vercel Hobby 대비)
  revalidateLocalized("/");
  const next = formData.get("next");
  if (next) redirect(safeNext(next));
  return { message: m.account.nickChanged };
}

/** 내 나라 (닉네임 옆 국기). 빈 값이면 지움 */
export async function updateCountry(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = String(formData.get("country") ?? "");
  const { m } = await getI18n();
  if (raw && !isCountryCode(raw)) return { error: m.account.countryError };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const { error } = await supabase.from("profiles").update({ country: raw || null }).eq("id", user.id);
  if (error) return { error: m.account.countryError };
  revalidateLocalized("/"); // 닉네임과 같은 이유로 홈·갤러리 목록만 바로
  return { message: m.account.countrySaved };
}

/**
 * 회원 탈퇴: 내 사진 파일을 지우고 → 계정 삭제(글·댓글·인증 기록이 함께 지워짐, 0009)
 * 확인 단어는 언어마다 다름 (탈퇴 / 退会 / DELETE). 폼을 연 뒤 언어를 바꿔도 되게 셋 다 받음
 */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const { m } = await getI18n();
  const typed = String(formData.get("confirm") ?? "").trim();
  if (!LOCALES.some((l) => dictionaries[l].account.deleteWord === typed)) {
    return { error: fmt(m.account.errDeleteConfirm, { word: m.account.deleteWord }) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  // 저장소에 있는 내 사진·영상(글 첨부·포카 인증). 내 폴더(<회원 id>/)만 지울 수 있음
  for (const bucket of [POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, PROOF_BUCKET] as const) {
    const paths = await listUserFiles(supabase, bucket, user.id).catch(() => [] as string[]);
    await removeFiles(supabase, bucket, paths, user.id);
  }

  // 내 문의에 운영자가 붙인 답변 사진 (0076). 문의 기록은 계정과 함께 지워지므로 먼저 파일을 지움
  const { data: myInquiries } = await supabase.from("inquiries").select("reply_images").eq("user_id", user.id);
  const inquiryImages = (myInquiries ?? []).flatMap((q) => (q.reply_images as string[] | null) ?? []);
  if (inquiryImages.length) await removeFiles(supabase, PROOF_BUCKET, inquiryImages).catch(() => {});

  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: m.account.errDelete };

  await supabase.auth.signOut();
  revalidateLocalized("/", "layout");
  redirect("/?bye=1");
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const t = (await getI18n()).m.authPage;
  if (password.length < 6) return { error: t.errPasswordLength };
  if (password !== String(formData.get("confirm") ?? "")) return { error: t.errPasswordMismatch };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.message.toLowerCase().includes("different from the old")) return { error: t.errPasswordSame };
    if (error.message.toLowerCase().includes("session")) return { error: t.errLinkExpired };
    return { error: t.errPasswordChange };
  }
  return { message: t.passwordChanged };
}
