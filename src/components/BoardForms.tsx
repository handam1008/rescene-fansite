"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/[locale]/auth/actions";
import { addComment, refreshPost } from "@/app/[locale]/board/actions";
import { boardCategories } from "@/data/board-categories";
import { members, nameOf } from "@/data/members";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { parseEmbed } from "@/lib/embed";
import { LONG_CACHE, shrinkImage, storagePath } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { POST_IMAGE_BUCKET, POST_VIDEO_BUCKET } from "@/lib/supabase/env";
import { postImageUrl, postVideoUrl } from "@/lib/storage-url";
import { buttonClass, FormMessage, inputClass } from "./ui";
import { fileStore } from "@/lib/files";

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/gif"];
/** 영상 (0029 SQL 의 저장소 설정과 같게) */
const VIDEO_ACCEPT = ["video/mp4", "video/webm", "video/quicktime"];
// 10MB: 영상은 재생할 때마다 Supabase 전송량(무료 월 5GB)을 그대로 써서 30MB → 10MB (2026-12-16). 긴 영상은 유튜브 링크 권장
const MAX_VIDEO_BYTES = 10 * 1024 * 1024;

/** 수정할 때 폼에 채워 넣는 원래 글 */
export type EditablePost = {
  id: number;
  title: string;
  content: string;
  member: string | null;
  image_paths: string[];
  category?: string;
  video_path?: string | null;
  embed_url?: string | null;
  is_notice?: boolean;
};

/**
 * 글쓰기·글 수정 폼.
 * 사진은 서버를 거치지 않고 브라우저에서 Supabase Storage로 바로 올린 뒤 글을 저장합니다.
 * (Vercel 서버 요청 용량 제한을 피하기 위해. 본인 글만 쓸 수 있는 건 DB 보안 규칙이 지킵니다)
 * editing 이 있으면 수정: 기존 사진은 빼거나 남기고, 새 사진을 더할 수 있음. 뺀 사진 파일은 저장 후 지움.
 */
export function PostForm({
  userId,
  defaultMember = "",
  defaultCategory = "post",
  defaultTitle,
  editing,
  isAdmin = false,
}: {
  userId: string;
  defaultMember?: string;
  defaultCategory?: string;
  /** 새 글 제목 미리 채우기 (예: 밸런스 게임 질문 추천) */
  defaultTitle?: string;
  editing?: EditablePost;
  /** 운영자면 "공지로 고정" 체크 칸을 보여줌 (안 고르면 일반 글) */
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const { locale, m } = useI18n();
  const [kept, setKept] = useState<string[]>(editing?.image_paths ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  /** 남겨 둘 기존 영상 (수정할 때), 새로 고른 영상 */
  const [keptVideo, setKeptVideo] = useState<string | null>(editing?.video_path ?? null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>();
  const [embedText, setEmbedText] = useState(editing?.embed_url ?? "");
  const [notice, setNotice] = useState(editing?.is_notice ?? false);
  const embed = parseEmbed(embedText);

  useEffect(() => {
    if (!video) return setVideoPreview(undefined);
    const url = URL.createObjectURL(video);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [video]);

  function pickVideo(list: FileList | null) {
    setError(undefined);
    const file = list?.[0];
    if (!file) return;
    if (!VIDEO_ACCEPT.includes(file.type)) return setError(m.board.errVideoType);
    if (file.size > MAX_VIDEO_BYTES) return setError(m.board.errVideoSize);
    setVideo(file);
    setKeptVideo(null);
  }

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  async function addFiles(list: FileList | null) {
    setError(undefined);
    const picked = Array.from(list ?? []);
    if (picked.some((f) => !ACCEPT.includes(f.type))) return setError(m.board.errImgType);
    // 휴대폰 사진은 크기를 줄여서 올림 (GIF는 그대로)
    const shrunk = await Promise.all(picked.map((f) => shrinkImage(f)));
    if (shrunk.some((f) => f.size > MAX_BYTES)) return setError(m.board.errImgSize);
    const next = [...files, ...shrunk];
    const room = MAX_IMAGES - kept.length;
    if (next.length > room) setError(fmt(m.board.errImgMax, { n: MAX_IMAGES }));
    setFiles(next.slice(0, room));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const content = String(form.get("content") ?? "").trim();
    const member = String(form.get("member") ?? "");
    const category = String(form.get("category") ?? "post");
    setError(undefined);
    if (!title || title.length > 100) return setError(m.board.errTitle);
    if (!content || content.length > 5000) return setError(m.board.errContent);
    if (embedText.trim() && !embed) return setError(m.board.errEmbed);
    const embedUrl = embed?.url ?? null;

    setPending(true);
    const supabase = createClient();
    const uploaded: string[] = [];

    for (const file of files) {
      const path = storagePath(userId, file);
      const { error: uploadError } = await fileStore(supabase, POST_IMAGE_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: LONG_CACHE });
      if (uploadError) {
        if (uploaded.length) await fileStore(supabase, POST_IMAGE_BUCKET).remove(uploaded);
        setPending(false);
        return setError(fmt(m.board.errUpload, { msg: uploadError.message }));
      }
      uploaded.push(path);
    }

    // 영상 (하나)
    let videoPath: string | null = keptVideo;
    if (video) {
      const path = storagePath(userId, video);
      const { error: videoError } = await fileStore(supabase, POST_VIDEO_BUCKET).upload(path, video, { contentType: video.type, cacheControl: LONG_CACHE });
      if (videoError) {
        if (uploaded.length) await fileStore(supabase, POST_IMAGE_BUCKET).remove(uploaded);
        setPending(false);
        return setError(fmt(m.board.errUpload, { msg: videoError.message }));
      }
      videoPath = path;
    }
    const dropNewVideo = async () => {
      if (video && videoPath) await fileStore(supabase, POST_VIDEO_BUCKET).remove([videoPath]);
    };

    if (editing) {
      const { error: updateError } = await supabase
        .from("posts")
        .update({ title, content, member: member || null, image_paths: [...kept, ...uploaded], category, video_path: videoPath, embed_url: embedUrl, ...(isAdmin ? { is_notice: notice } : {}) })
        .eq("id", editing.id);
      if (updateError) {
        if (uploaded.length) await fileStore(supabase, POST_IMAGE_BUCKET).remove(uploaded);
        await dropNewVideo();
        setPending(false);
        return setError(m.board.errEdit);
      }
      const removed = editing.image_paths.filter((p) => !kept.includes(p));
      if (removed.length) await fileStore(supabase, POST_IMAGE_BUCKET).remove(removed);
      if (editing.video_path && editing.video_path !== videoPath) await fileStore(supabase, POST_VIDEO_BUCKET).remove([editing.video_path]);
      // 글 보기 페이지는 미리 만들어 둔 거라, 고친 내용으로 새로 만들게 한 뒤 이동
      await refreshPost(editing.id).catch(() => {});
      router.push(`/board/${editing.id}`);
      router.refresh();
      return;
    }

    // 새 칸(사진·멤버)은 값이 있을 때만 보냄
    const row: Record<string, unknown> = { title, content };
    if (category !== "post") row.category = category;
    if (videoPath) row.video_path = videoPath;
    if (embedUrl) row.embed_url = embedUrl;
    if (uploaded.length) row.image_paths = uploaded;
    if (member) row.member = member;
    if (isAdmin && notice) row.is_notice = true;
    const { data, error: insertError } = await supabase.from("posts").insert(row).select("id").single();
    if (insertError) {
      if (uploaded.length) await fileStore(supabase, POST_IMAGE_BUCKET).remove(uploaded);
      await dropNewVideo();
      setPending(false);
      return setError(m.board.errSave);
    }

    router.push(`/board/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="border border-lilac-200 bg-surface">
      <div className="border-b border-lilac-200 bg-lilac-50 px-4 py-2.5 text-sm font-bold">{editing ? m.board.editPost : m.board.writePost}</div>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={m.board.categoryAria}>
          {boardCategories.map((c) => (
            <label key={c.key} className="cursor-pointer">
              <input
                type="radio"
                name="category"
                value={c.key}
                defaultChecked={(editing?.category ?? defaultCategory) === c.key}
                className="peer sr-only"
              />
              <span className="block border border-lilac-200 bg-surface px-3 py-1.5 text-sm font-bold text-ink-soft peer-checked:border-lilac-500 peer-checked:bg-lilac-500 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-lilac-500">
                {c.emoji} {c.label[locale]}
              </span>
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <select
            name="member"
            defaultValue={editing ? (editing.member ?? "") : defaultMember}
            aria-label={m.board.boardSelect}
            // inputClass 의 w-full 과 겹치지 않게 너비를 따로 지정 (겹치면 제목 칸이 밀려 사라짐)
            className="w-28 shrink-0 border border-lilac-200 bg-surface px-2 py-2 text-sm outline-none focus:border-lilac-500"
          >
            <option value="">{m.board.boardAll}</option>
            {members.map((member) => (
              <option key={member.slug} value={member.slug}>
                {nameOf(member, locale)}
              </option>
            ))}
          </select>
          <input
            name="title"
            required
            maxLength={100}
            defaultValue={editing?.title ?? defaultTitle}
            className={`${inputClass} min-w-0 flex-1`}
            placeholder={m.board.titlePlaceholder}
          />
        </div>
        <textarea
          name="content"
          required
          maxLength={5000}
          rows={14}
          defaultValue={editing?.content}
          className={`${inputClass} leading-relaxed`}
          placeholder={m.board.contentPlaceholder}
        />

        <div className="border border-dashed border-lilac-300 bg-lilac-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              {m.board.attach}{" "}
              <span className="font-normal text-ink-soft">
                {fmt(m.board.attachInfo, { n: kept.length + files.length, max: MAX_IMAGES })}
              </span>
            </span>
            <label
              className={`cursor-pointer border border-lilac-300 bg-surface px-3 py-1 text-sm font-semibold hover:bg-lilac-100 ${
                kept.length + files.length >= MAX_IMAGES ? "pointer-events-none opacity-40" : ""
              }`}
            >
              {m.board.pickPhotos}
              <input
                type="file"
                accept={ACCEPT.join(",")}
                multiple
                className="sr-only"
                disabled={kept.length + files.length >= MAX_IMAGES}
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {kept.length + previews.length > 0 && (
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {kept.map((path, i) => (
                <li key={path} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 이미 올린 사진 */}
                  <img src={postImageUrl(path)} alt={fmt(m.board.oldPhotoAlt, { n: i + 1 })} className="aspect-square w-full border border-lilac-200 object-cover" />
                  <button
                    type="button"
                    onClick={() => setKept(kept.filter((p) => p !== path))}
                    className="absolute top-1 right-1 bg-ink/70 px-1.5 text-xs text-white hover:bg-ink"
                    aria-label={fmt(m.board.removeOldPhoto, { n: i + 1 })}
                  >
                    ✕
                  </button>
                </li>
              ))}
              {previews.map((src, i) => (
                <li key={src} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 미리보기 */}
                  <img src={src} alt={fmt(m.board.attachAlt, { n: i + 1 })} className="aspect-square w-full border border-lilac-200 object-cover" />
                  <button
                    type="button"
                    onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    className="absolute top-1 right-1 bg-ink/70 px-1.5 text-xs text-white hover:bg-ink"
                    aria-label={fmt(m.board.removePhoto, { n: i + 1 })}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="block border border-dashed border-lilac-300 bg-lilac-50 p-3">
          <span className="text-sm font-semibold">{m.board.embedLabel}</span>
          <span className="mt-0.5 block text-xs text-ink-soft">{m.board.embedHint}</span>
          <input
            type="url"
            inputMode="url"
            value={embedText}
            onChange={(e) => setEmbedText(e.target.value)}
            maxLength={300}
            placeholder={m.board.embedPlaceholder}
            className={`${inputClass} mt-2 bg-surface`}
          />
          {embedText.trim() && (
            <span className={`mt-1 block text-xs font-semibold ${embed ? "text-emerald-700" : "text-red-600"}`}>
              {embed ? (embed.kind === "x" ? m.board.embedX : m.board.embedYoutube) : m.board.errEmbed}
            </span>
          )}
        </label>

        <div className="border border-dashed border-lilac-300 bg-lilac-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              🎬 {m.board.attachVideo} <span className="font-normal text-ink-soft">{m.board.videoInfo}</span>
            </span>
            <label
              className={`cursor-pointer border border-lilac-300 bg-surface px-3 py-1 text-sm font-semibold hover:bg-lilac-100 ${
                video || keptVideo ? "pointer-events-none opacity-40" : ""
              }`}
            >
              {m.board.pickVideo}
              <input
                type="file"
                accept={VIDEO_ACCEPT.join(",")}
                className="sr-only"
                disabled={Boolean(video || keptVideo)}
                onChange={(e) => {
                  pickVideo(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <p className="mt-1 text-xs text-ink-soft">{m.board.videoYoutubeTip}</p>
          {(videoPreview || keptVideo) && (
            <div className="relative mt-3 max-w-xs">
              <video
                src={videoPreview ?? postVideoUrl(keptVideo!)}
                controls
                playsInline
                // 새로 고른 영상은 내 기기 파일이라 미리 읽어도 되지만, 이미 올라간 영상은 누를 때만 받음 (Supabase 전송량)
                preload={videoPreview ? "metadata" : "none"}
                className="max-h-80 w-full border border-lilac-200 bg-black"
              />
              <button
                type="button"
                onClick={() => {
                  setVideo(null);
                  setKeptVideo(null);
                }}
                className="absolute top-1 right-1 bg-ink/70 px-1.5 text-xs text-white hover:bg-ink"
                aria-label={m.board.removeVideo}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {isAdmin && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notice} onChange={(e) => setNotice(e.target.checked)} />
            📌 공지로 맨 위에 고정 (안 고르면 일반 글로 올라가요)
          </label>
        )}

        <FormMessage error={error} />

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => router.back()} className="border border-lilac-200 bg-surface px-4 py-2 text-sm hover:bg-lilac-50">
            {m.board.cancel}
          </button>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? (video ? m.board.uploadingVideo : files.length ? m.board.uploadingPhotos : m.board.saving) : editing ? m.board.saveEdit : m.board.post}
          </button>
        </div>
      </div>
    </form>
  );
}

export function CommentForm({ postId, parentId, replyTo, placeholder, onDone }: { postId: number; parentId?: number; replyTo?: number; placeholder?: string; onDone?: () => void }) {
  const { m } = useI18n();
  const [state, formAction, pending] = useActionState<FormState, FormData>(addComment, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // 댓글이 등록되면 입력창 비우기
  useEffect(() => {
    if (state && !state.error) {
      formRef.current?.reset();
      onDone?.();
    }
  }, [state, onDone]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      <input type="hidden" name="postId" value={postId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      {parentId && replyTo && <input type="hidden" name="replyTo" value={replyTo} />}
      <div className="flex gap-2">
        <textarea
          name="content"
          required
          maxLength={1000}
          rows={parentId ? 2 : 3}
          autoFocus={Boolean(parentId)}
          className={`${inputClass} flex-1 resize-none`}
          placeholder={placeholder ?? m.board.commentPlaceholder}
        />
        <button type="submit" disabled={pending} className={`${buttonClass} w-20 shrink-0`}>
          {pending ? "…" : m.board.post}
        </button>
      </div>
      <FormMessage error={state?.error} />
    </form>
  );
}
