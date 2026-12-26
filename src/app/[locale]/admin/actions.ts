"use server";

import { revalidateLocalized } from "@/lib/revalidate";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CATALOG_FOLDER, sharePath } from "@/lib/image";
import { CATALOG_BUCKET, POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, PROOF_BUCKET } from "@/lib/supabase/env";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { missingCatalogCards } from "@/data/catalog-maintenance";
import { pokedexMembers } from "@/data/members";
import { copyFile, removeFiles } from "@/lib/files-server";
import { INQUIRY_REPLY_IMAGE_LIMIT, isInquiryImagePath } from "@/lib/inquiries";

// 관리자 기능. 화면에서도 확인하지만, 실제로 막는 건 DB 보안 규칙(public.is_admin())입니다.

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user?.isAdmin) throw new Error("관리자만 할 수 있어요.");
}

/** 카드의 멤버 분류만 수정합니다. 이미지·제공자·수집 인증은 그대로 둡니다. */
export async function updateCatalogMember(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const member = String(formData.get("member") ?? "");
  if (!Number.isSafeInteger(id) || id < 1 || !pokedexMembers.some((entry) => entry.slug === member)) {
    throw new Error("카드 번호와 멤버를 확인해 주세요.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("photocard_catalog").update({ member }).eq("id", id).select("id").maybeSingle();
  if (error || !data) throw new Error("멤버 분류를 변경하지 못했습니다. 같은 구분의 카드가 이미 있는지 확인해 주세요.");
  revalidateLocalized("/admin");
  revalidateLocalized("/photocards", "layout");
}

/** 사전 확인된 누락 카드만 추가. 기존 이미지·수집 기록은 갱신하지 않습니다. */
export async function repairCatalog() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error: readError } = await supabase.from("photocard_catalog").select("id,source,album,member,label");
  if (readError || !data) throw new Error("도감 목록을 확인하지 못했습니다.");
  const missing = missingCatalogCards(data);
  if (missing.some((card) => card.id && data.some((existing) => existing.id === card.id))) {
    throw new Error("복원할 카드 번호가 이미 사용 중입니다. 목록을 다시 확인해 주세요.");
  }
  if (missing.length) {
    // ID는 generated always identity이므로 복원 항목도 새 번호를 발급받습니다.
    const rows = missing.map((card) => ({ source: card.source, album: card.album, member: card.member,
      label: card.label, sort: card.sort, source_url: card.source_url }));
    const { error } = await supabase.from("photocard_catalog").insert(rows);
    if (error) throw new Error("누락 카드 추가에 실패했습니다. 새로고침 후 다시 확인해 주세요.");
  }
  revalidateLocalized("/admin");
  revalidateLocalized("/photocards", "layout");
  revalidateLocalized("/");
}

/**
 * 승인. 회원이 공개에 동의했으면:
 * - 도감 이미지가 빈 카드는 자동으로 이 사진으로 채우고 첫 제공자로 기록 (skipImage=1 이면 승인만)
 * - 이미 이미지가 있는 카드는 useAsImage=1 일 때만 사진 교체 (첫 제공자는 그대로)
 */
export async function approveProof(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: entry } = await supabase
    .from("photocard_collections")
    .update({ status: "approved", reject_reason: null, reviewed_at: new Date().toISOString() })
    .eq("id", Number(formData.get("id")))
    .select("card_id, user_id, photo_path, share_image")
    .maybeSingle();
  let imageChanged = false;

  if (entry?.share_image && formData.get("skipImage") !== "1") {
    const { data: card } = await supabase
      .from("photocard_catalog")
      .select("image_path, first_contributor")
      .eq("id", entry.card_id)
      .maybeSingle();
    const replace = formData.get("useAsImage") === "1";
    if (card && (!card.image_path || replace)) {
      // 공개 동의 때 함께 올린 작은 사본을 씀 (원본 화질은 공개하지 않음)
      const dest = `${CATALOG_FOLDER}/${crypto.randomUUID()}.jpg`;
      const copied = await copyFile(supabase, PROOF_BUCKET, sharePath(entry.photo_path), CATALOG_BUCKET, dest);
      if (copied) {
        const first = card.first_contributor ? {} : { first_contributor: entry.user_id, filled_at: new Date().toISOString() };
        await supabase
          .from("photocard_catalog")
          .update({ image_path: dest, image_contributor: entry.user_id, ...first })
          .eq("id", entry.card_id);
        if (card.image_path) await removeFiles(supabase, CATALOG_BUCKET, [card.image_path]);
        imageChanged = true;
      }
    }
  }
  // 운영자 화면은 누른 칸을 바로 숨기므로(AdminQueueItem) 운영자 페이지 전체를 다시 그리지 않음.
  // 도감 이미지가 바뀐 경우에만 카드 목록 저장분까지 비움
  revalidateLocalized("/photocards", undefined, { keepData: !imageChanged });
  revalidateLocalized("/", undefined, { keepData: !imageChanged });
}

/**
 * 회원이 카드를 잘못 골라 올린 인증을 맞는 카드로 옮김 (예: 리센느빵 1탄 → 2탄). 승인 전에만.
 * 그 회원이 옮길 카드를 이미 인증했으면 옮길 수 없어서 안내와 함께 돌아감
 */
export async function moveProof(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const cardId = Number(formData.get("cardId"));
  if (!id || !cardId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("photocard_collections").update({ card_id: cardId }).eq("id", id).eq("status", "pending");
  revalidateLocalized("/admin");
  if (error) redirect(`/admin?tab=pokedex&move=${error.code === "23505" ? "dup" : "fail"}`);
}

/**
 * 도감 이미지를 다른 (비어 있는) 카드로 옮김: 잘못된 카드로 승인했을 때 (예: 리센느빵 1탄 → 2탄).
 * 이미지·제공자·첫 제공자·채운 때를 그대로 옮기고 원래 카드는 빈 카드로 되돌림.
 * 그 사진을 올린 회원의 인증(수집 기록)도 같은 카드로 옮김 (이미 그 카드를 인증했으면 그대로 둠)
 */
export async function moveCatalogImage(formData: FormData) {
  await requireAdmin();
  const fromId = Number(formData.get("id"));
  const toId = Number(formData.get("toId"));
  if (!fromId || !toId || fromId === toId) return;
  const supabase = await createClient();
  const [{ data: from }, { data: to }] = await Promise.all([
    supabase.from("photocard_catalog").select("image_path, image_contributor, first_contributor, filled_at").eq("id", fromId).maybeSingle(),
    supabase.from("photocard_catalog").select("image_path").eq("id", toId).maybeSingle(),
  ]);
  if (!from?.image_path || !to) redirect("/admin?tab=pokedex&move=fail");
  if (to.image_path) redirect("/admin?tab=pokedex&move=imgfull");

  const { error } = await supabase
    .from("photocard_catalog")
    .update({
      image_path: from.image_path,
      image_contributor: from.image_contributor,
      first_contributor: from.first_contributor,
      filled_at: from.filled_at,
    })
    .eq("id", toId);
  if (error) redirect("/admin?tab=pokedex&move=fail");
  await supabase
    .from("photocard_catalog")
    .update({ image_path: null, image_contributor: null, first_contributor: null, filled_at: null })
    .eq("id", fromId);
  if (from.image_contributor) {
    await supabase.from("photocard_collections").update({ card_id: toId }).eq("card_id", fromId).eq("user_id", from.image_contributor);
  }
  revalidateLocalized("/admin");
  revalidateLocalized("/photocards");
  redirect("/admin?tab=pokedex&move=imgok");
}

export async function rejectProof(formData: FormData) {
  await requireAdmin();
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200) || "사진으로 확인이 어려워요. 카드가 잘 보이게 다시 찍어주세요.";
  const supabase = await createClient();
  await supabase
    .from("photocard_collections")
    .update({ status: "rejected", reject_reason: reason, reviewed_at: new Date().toISOString() })
    .eq("id", Number(formData.get("id")));
}

export async function deleteCatalogCard(formData: FormData) {
  // 오래된 화면에서 삭제를 눌러도 카드 항목·회원 인증을 삭제하지 않습니다.
  formData.set("confirmClear", "yes");
  await clearCatalogImage(formData);
}

/** 카드 항목과 회원 수집 기록은 유지하고 공개 이미지만 비웁니다. */
export async function clearCatalogImage(formData: FormData) {
  await requireAdmin();
  if (formData.get("confirmClear") !== "yes") throw new Error("이미지만 비우기에 동의해 주세요.");
  const id = Number(formData.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("카드 번호를 확인해 주세요.");
  const supabase = await createClient();
  const { error } = await supabase.from("photocard_catalog")
    .update({ image_path: null, image_contributor: null })
    .eq("id", id);
  if (error) throw new Error("이미지를 비우지 못했습니다. 다시 시도해 주세요.");
  // 저장 파일을 지우지 않아 운영 백업에서 복구할 여지를 남깁니다.
  revalidateLocalized("/admin");
  revalidateLocalized("/photocards", "layout");
  revalidateLocalized("/");
}

/** 세트 전체(같은 출처·세트 이름) 카드의 출처 링크 바꾸기. 비우면 링크 없앰 */
export async function updateSetSourceUrl(formData: FormData) {
  await requireAdmin();
  const url = String(formData.get("url") ?? "").trim();
  if (url && !/^https?:\/\//.test(url)) throw new Error("링크는 http:// 또는 https:// 로 시작해야 해요.");
  const supabase = await createClient();
  await supabase
    .from("photocard_catalog")
    .update({ source_url: url || null })
    .eq("source", String(formData.get("source") ?? "앨범"))
    .eq("album", String(formData.get("album") ?? ""));
  revalidateLocalized("/admin");
  revalidateLocalized("/photocards");
}

/* ───────── 게시판 관리: 신고·숨김 글 ───────── */

function revalidateBoard(postId: number) {
  revalidateLocalized("/admin");
  revalidateLocalized("/board");
  revalidateLocalized(`/board/${postId}`);
  revalidateLocalized("/");
}

/** 운영자가 직접 숨김 */
export async function hidePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("posts").update({ hidden_at: new Date().toISOString(), hidden_reason: "admin" }).eq("id", id);
  revalidateBoard(id);
}

/** 복구: 다시 보이게 하고, 이후로는 자동 숨김에서 제외 */
export async function restorePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  await supabase
    .from("posts")
    .update({ hidden_at: null, hidden_reason: null, restored_at: new Date().toISOString() })
    .eq("id", id);
  revalidateBoard(id);
}

/** 신고 기록만 지우기 (문제없는 글) */
export async function clearReports(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("post_reports").delete().eq("post_id", id);
  revalidateBoard(id);
}

/** 비추천 하나 지우기 (0027 SQL). 숫자는 트리거가 다시 셈 */
export async function deleteVote(formData: FormData) {
  await requireAdmin();
  const voteId = Number(formData.get("voteId"));
  const postId = Number(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("post_votes").delete().eq("id", voteId).eq("value", -1);
  revalidateBoard(postId);
}

/** 이 글의 비추천 모두 지우기 */
export async function clearDislikes(formData: FormData) {
  await requireAdmin();
  const postId = Number(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("post_votes").delete().eq("post_id", postId).eq("value", -1);
  revalidateBoard(postId);
}

/** 완전히 삭제 (사진 파일도 함께). back 이 있으면 그 목록으로 이동 */
export async function adminDeletePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  const { data } = await supabase.from("posts").delete().eq("id", id).select("image_paths, video_path").maybeSingle();
  const imagePaths: string[] = data?.image_paths ?? [];
  await removeFiles(supabase, POST_IMAGE_BUCKET, imagePaths);
  if (data?.video_path) await removeFiles(supabase, POST_VIDEO_BUCKET, [data.video_path]);
  revalidateBoard(id);
  const back = String(formData.get("back") ?? "");
  if (back.startsWith("/")) redirect(back);
}

/* ───────── 회원 관리: 운영자 지정·해제, 이용 제한 (DB 함수가 운영자인지 한 번 더 확인, 0010) ───────── */

export async function setAdmin(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.rpc("admin_set_admin", { target: String(formData.get("id")), make_admin: formData.get("make") === "1" });
  revalidateLocalized("/admin");
}

export async function banMember(formData: FormData) {
  await requireAdmin();
  const days = String(formData.get("days") ?? "7");
  // 영구 제한은 아주 먼 날짜로
  const until = days === "forever" ? "2999-12-31T00:00:00Z" : new Date(Date.now() + Number(days) * 86_400_000).toISOString();
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200) || "게시판 규칙 위반";
  const supabase = await createClient();
  await supabase.rpc("admin_set_ban", { target: String(formData.get("id")), until, reason });
  revalidateLocalized("/admin");
}

/** 회원 한 명에게 운영자 메시지 보내기 (0047 SQL). 알림 화면 + 휴대폰 푸시로 감. 결과는 주소의 note 로 */
export async function sendMemberMessage(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "");
  const message = String(formData.get("message") ?? "").trim().slice(0, 500);
  const supabase = await createClient();
  const { error } = message
    ? await supabase.rpc("admin_send_message", { p_user: id, p_message: message })
    : { error: { message: "메시지를 적어 주세요." } };
  const note = error ? `❌ ${error.message.replace(/^.*?: /, "")}` : `✓ '${name}'님에게 메시지를 보냈어요.`;
  redirect(`/admin?tab=members&q=${encodeURIComponent(String(formData.get("q") ?? ""))}&note=${encodeURIComponent(note)}`);
}

/** 닉네임 강제 변경 (0028 SQL). 비워 두면 임시 닉네임으로 바꾸고 회원이 새로 정하게 함. 결과는 주소의 note 로 */
export async function renameMember(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const wanted = String(formData.get("nickname") ?? "").trim().slice(0, 20);
  const oldName = String(formData.get("old") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_rename_member", { p_user: id, p_nickname: wanted || null });
  revalidateLocalized("/admin");
  revalidateLocalized("/board");
  revalidateLocalized("/battle");
  const note = error
    ? `❌ ${error.message.replace(/^.*?: /, "")}`
    : wanted
      ? `✓ '${oldName}' → '${data}' 로 바꿨어요.`
      : `✓ '${oldName}' 을(를) 임시 닉네임 '${data}' 로 바꿨어요. 다음 접속 때 새 닉네임을 정하게 돼요.`;
  redirect(`/admin?tab=members&q=${encodeURIComponent(error ? oldName : String(data))}&note=${encodeURIComponent(note)}`);
}

export async function unbanMember(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.rpc("admin_set_ban", { target: String(formData.get("id")), until: null, reason: null });
  revalidateLocalized("/admin");
}

/* ───────── LIVE 링크 (0014) ───────── */

/** 입력칸 값 "2026-11-03T18:00" (한국 시간) → ISO. 형식이 틀리면 null */
function kstInputToIso(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  return new Date(`${v}:00+09:00`).toISOString();
}

async function revalidateLive() {
  revalidateLocalized("/admin");
  revalidateLocalized("/live");
  // 운영자 브라우저가 5분 동안 기억해 둔 LIVE 목록을 바로 버리게 (LiveStatus 가 이 쿠키를 봄)
  (await cookies()).set("live_v", String(Date.now()), { path: "/", maxAge: 86400, sameSite: "lax" });
}

export async function addLiveLink(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim().slice(0, 80);
  const url = String(formData.get("url") ?? "").trim();
  const hours = Math.min(12, Math.max(0.5, Number(formData.get("hours")) || 2));
  if (!title) throw new Error("제목을 적어주세요.");
  if (!/^https:\/\/\S+$/.test(url)) throw new Error("주소는 https:// 로 시작해야 해요.");
  const startsAt = kstInputToIso(String(formData.get("startsAt") ?? "")) ?? new Date().toISOString();
  const endsAt = new Date(Date.parse(startsAt) + hours * 3_600_000).toISOString();
  const supabase = await createClient();
  const { error } = await supabase.from("live_links").insert({ title, url, starts_at: startsAt, ends_at: endsAt });
  if (error) throw new Error("라이브 링크를 저장하지 못했어요.");
  await revalidateLive();
}

/** 지금 끝내기. 아직 시작 전이면 취소(삭제) */
export async function endLiveLink(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  const { data } = await supabase.from("live_links").select("starts_at").eq("id", id).maybeSingle();
  if (!data) return;
  if (Date.now() <= Date.parse(data.starts_at)) await supabase.from("live_links").delete().eq("id", id);
  else await supabase.from("live_links").update({ ends_at: new Date().toISOString() }).eq("id", id);
  await revalidateLive();
}

export async function deleteLiveLink(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("live_links").delete().eq("id", Number(formData.get("id")));
  await revalidateLive();
}

/* ───────── 문의 (0015) ───────── */

function revalidateInquiries() {
  revalidateLocalized("/admin");
  revalidateLocalized("/contact");
}

/** 답변 달기·고치기. 처음 답변하면 보낸 회원에게 알림이 감 (DB 트리거) */
export async function replyInquiry(formData: FormData) {
  await requireAdmin();
  const reply = String(formData.get("reply") ?? "").trim();
  if (!reply || reply.length > 2000) throw new Error("답변은 1~2000자로 적어주세요.");
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  const update: { reply: string; replied_at: string; closed_at: null; reply_images?: string[] } = {
    reply,
    replied_at: new Date().toISOString(),
    closed_at: null,
  };
  // 답변 사진 (0076): 이 문의 폴더의 경로만, 최대 4장. 빠진 예전 사진은 저장 뒤 파일도 지움
  let dropped: string[] = [];
  const rawImages = formData.get("images");
  if (rawImages !== null) {
    let list: unknown = [];
    try {
      list = JSON.parse(String(rawImages));
    } catch {}
    const images = (Array.isArray(list) ? list : []).filter((p) => isInquiryImagePath(id, p));
    if (images.length > INQUIRY_REPLY_IMAGE_LIMIT) throw new Error(`사진은 ${INQUIRY_REPLY_IMAGE_LIMIT}장까지 붙일 수 있어요.`);
    const { data: before } = await supabase.from("inquiries").select("reply_images").eq("id", id).maybeSingle();
    dropped = ((before?.reply_images as string[] | undefined) ?? []).filter((p) => !images.includes(p));
    update.reply_images = images;
  }
  const { error } = await supabase.from("inquiries").update(update).eq("id", id);
  if (error) throw new Error("답변을 저장하지 못했어요.");
  if (dropped.length) await removeFiles(supabase, PROOF_BUCKET, dropped);
  // 이미 답변한 문의를 고칠 때는 DB 트리거가 알림을 다시 보내지 않으므로, 원하면 운영자 메시지로 알림
  if (formData.get("notifyAgain") === "1") {
    const { data: q } = await supabase.from("inquiries").select("user_id").eq("id", id).maybeSingle();
    if (q?.user_id) {
      await supabase.rpc("admin_send_message", {
        p_user: q.user_id,
        p_message: "📮 운영자가 문의 답변을 새로 남겼어요. 문의 화면에서 확인해 주세요.\nrescene-fans.site/contact",
      });
    }
  }
  revalidateInquiries();
}

/** 답변 없이 처리 끝 (도배·이미 처리한 일 등). reopen=1 이면 다시 "확인 중"으로 */
export async function closeInquiry(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase
    .from("inquiries")
    .update({ closed_at: formData.get("reopen") === "1" ? null : new Date().toISOString() })
    .eq("id", Number(formData.get("id")));
  revalidateInquiries();
}

export async function deleteInquiry(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("inquiries").delete().eq("id", Number(formData.get("id"))).select("reply_images").maybeSingle();
  // 답변 사진도 함께 지움 (0076)
  const images = (data?.reply_images as string[] | undefined) ?? [];
  if (images.length) await removeFiles(supabase, PROOF_BUCKET, images);
  revalidateInquiries();
}

/** 친구 초대 이벤트 X 공유 인증 무효/되살리기 (0052) */
export async function setShareRejected(formData: FormData) {
  await requireAdmin();
  const user = String(formData.get("user") ?? "");
  const rejected = formData.get("rejected") === "1";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_share_rejected", { p_user: user, p_rejected: rejected });
  if (error) throw new Error("공유 인증 상태를 바꾸지 못했어요.");
  revalidateLocalized("/admin");
}


/**
 * 도감에 없는 카드 제보 승인 (0072): 운영자가 다듬은 출처·세트·멤버·구분으로 카드를 만들고(같은 카드가 있으면 그 카드),
 * 제보자의 인증을 만든 뒤 기존 인증 승인으로 사진을 도감 이미지로 씀
 */
export async function approveSuggestion(formData: FormData) {
  await requireAdmin();
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const source = text("source", 40);
  const album = text("album", 60);
  const member = text("member", 20);
  const label = text("label", 60);
  if (!source || !album || !pokedexMembers.some((e) => e.slug === member)) throw new Error("출처·세트·멤버를 확인해 주세요.");
  const supabase = await createClient();
  const { data: proofId, error } = await supabase.rpc("accept_photocard_suggestion", {
    p_id: Number(formData.get("id")),
    p_source: source,
    p_album: album,
    p_member: member,
    p_label: label,
  });
  if (error) throw new Error("제보를 승인하지 못했어요.");
  if (proofId) {
    const f = new FormData();
    f.set("id", String(proofId));
    await approveProof(f);
  }
  revalidateLocalized("/photocards", "layout");
}

/**
 * 제보를 도감에 이미 있는 카드로 옮겨서 승인 (새 카드를 만들지 않음).
 * 고른 카드의 출처·세트·멤버·구분을 그대로 넘기면 accept_photocard_suggestion 이 그 카드를 찾아 인증을 붙임.
 * 도감 이미지는 그 카드에 사진이 없을 때만 제보 사진으로 채움 (approveProof 기본 동작)
 */
export async function attachSuggestion(formData: FormData) {
  await requireAdmin();
  const picked = String(formData.get("card") ?? "");
  const cardId = Number(picked.match(/^#(\d+)/)?.[1] ?? picked);
  if (!Number.isInteger(cardId) || cardId < 1) throw new Error("옮길 카드를 목록에서 골라 주세요.");
  const supabase = await createClient();
  const { data: card } = await supabase
    .from("photocard_catalog")
    .select("source, album, member, label")
    .eq("id", cardId)
    .maybeSingle();
  if (!card) throw new Error("고른 카드를 찾지 못했어요.");
  const { data: proofId, error } = await supabase.rpc("accept_photocard_suggestion", {
    p_id: Number(formData.get("id")),
    p_source: card.source,
    p_album: card.album,
    p_member: card.member,
    p_label: card.label,
  });
  if (error) throw new Error("제보를 옮기지 못했어요.");
  if (proofId) {
    const f = new FormData();
    f.set("id", String(proofId));
    await approveProof(f);
  }
  revalidateLocalized(`/photocards/${cardId}`);
}

/** 제보 반려: 기록은 반려로 남기고 올린 사진은 지움 */
export async function rejectSuggestion(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("photocard_suggestions")
    .update({ status: "rejected", reviewed_at: new Date().toISOString() })
    .eq("id", Number(formData.get("id")))
    .eq("status", "pending")
    .select("photo_path")
    .maybeSingle();
  if (data?.photo_path) await removeFiles(supabase, PROOF_BUCKET, [data.photo_path, sharePath(data.photo_path)]);
}

/**
 * AI 일괄 처리 한 건 (AdminAiBatch). 판단은 운영자 브라우저의 AI 가 하고, 여기서는 실행만.
 * approve: 그대로 승인 / move: toId 카드로 옮긴 뒤 승인 / suggest: 맞는 카드가 없어 제보(0074)로 옮김
 */
export async function aiResolveProof(id: number, mode: "approve" | "move" | "suggest", toId?: number): Promise<string> {
  await requireAdmin();
  const supabase = await createClient();
  if (mode === "suggest") {
    const { data, error } = await supabase.rpc("proof_to_suggestion", { p_proof: id });
    revalidateLocalized("/admin");
    return error || !data ? "fail" : "suggested";
  }
  if (mode === "move") {
    if (!toId) return "fail";
    const { data, error } = await supabase.from("photocard_collections").update({ card_id: toId }).eq("id", id).eq("status", "pending").select("id").maybeSingle();
    if (error) return error.code === "23505" ? "dup" : "fail";
    if (!data) return "fail";
  }
  const f = new FormData();
  f.set("id", String(id));
  await approveProof(f);
  return mode === "move" ? "moved" : "approved";
}
