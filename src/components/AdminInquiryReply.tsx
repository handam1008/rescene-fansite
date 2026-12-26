"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { replyInquiry } from "@/app/[locale]/admin/actions";
import { inputClass } from "@/components/ui";
import { fileStore } from "@/lib/files";
import { shrinkImage } from "@/lib/image";
import { INQUIRY_REPLY_IMAGE_LIMIT } from "@/lib/inquiries";
import { createClient } from "@/lib/supabase/client";
import { PROOF_BUCKET } from "@/lib/supabase/env";

/**
 * 운영자 문의 답변 (사진 첨부 가능, 0076). 사진은 브라우저에서 줄여 비공개 저장소 inquiry/ 에 올린 뒤 경로만 저장.
 * existing: 이미 붙인 사진 경로와 잠깐 볼 수 있는 주소 (빼면 저장할 때 파일도 지움)
 */
export default function AdminInquiryReply({
  id,
  reply,
  existing,
}: {
  id: number;
  reply: string | null;
  existing: { path: string; url?: string }[];
}) {
  const router = useRouter();
  const [text, setText] = useState(reply ?? "");
  const [kept, setKept] = useState(existing);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  // 이미 답변한 문의를 고칠 때 회원에게 다시 알릴지
  const [notifyAgain, setNotifyAgain] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const room = INQUIRY_REPLY_IMAGE_LIMIT - kept.length - files.length;

  function pick(list: FileList | null) {
    const picked = [...(list ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    setFiles((prev) => [...prev, ...picked]);
    if (input.current) input.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || body.length > 2000) return setError("답변은 1~2000자로 적어주세요.");
    setPending(true);
    setError(undefined);
    const supabase = createClient();
    const store = fileStore(supabase, PROOF_BUCKET);
    const uploaded: string[] = [];
    for (const f of files) {
      const small = await shrinkImage(f);
      const ext = small.type === "image/png" ? "png" : small.type === "image/webp" ? "webp" : "jpg";
      const path = `inquiry/${id}-${crypto.randomUUID()}.${ext}`;
      const { error: upError } = await store.upload(path, small, { contentType: small.type || "image/jpeg" });
      if (upError) {
        await store.remove(uploaded);
        setPending(false);
        return setError(`사진을 올리지 못했어요: ${upError.message}`);
      }
      uploaded.push(path);
    }
    const form = new FormData();
    form.set("id", String(id));
    form.set("reply", body);
    form.set("images", JSON.stringify([...kept.map((k) => k.path), ...uploaded]));
    if (reply && notifyAgain) form.set("notifyAgain", "1");
    try {
      await replyInquiry(form);
    } catch (err) {
      await store.remove(uploaded);
      setPending(false);
      return setError(err instanceof Error ? err.message : "답변을 저장하지 못했어요.");
    }
    setFiles([]);
    setPending(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        required
        maxLength={2000}
        rows={3}
        placeholder="답변을 적어주세요. 회원에게 그대로 보여요."
        className={`${inputClass} leading-relaxed`}
      />
      {(kept.length > 0 || files.length > 0) && (
        <ul className="flex flex-wrap gap-2">
          {kept.map((k) => (
            <li key={k.path} className="relative">
              {k.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- 비공개 사진(임시 주소)
                <img src={k.url} alt="" className="h-20 w-20 border border-lilac-200 object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center border border-lilac-200 text-xs text-ink-soft">사진</div>
              )}
              <button type="button" onClick={() => setKept((p) => p.filter((x) => x.path !== k.path))} className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-blush-400 text-xs font-bold text-white" aria-label="사진 빼기">×</button>
            </li>
          ))}
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="relative">
              {previews[i] && (
                // eslint-disable-next-line @next/next/no-img-element -- 올리기 전 미리보기
                <img src={previews[i]} alt="" className="h-20 w-20 border border-lilac-300 object-cover" />
              )}
              <button type="button" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-blush-400 text-xs font-bold text-white" aria-label="사진 빼기">×</button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-xs font-semibold text-blush-500">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {reply && (
          <label className="mr-auto flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={notifyAgain} onChange={(e) => setNotifyAgain(e.target.checked)} />
            회원에게 다시 알림
          </label>
        )}
        {room > 0 && (
          <label className="cursor-pointer border border-lilac-300 bg-surface px-3 py-1.5 text-xs font-semibold">
            📷 사진 첨부 ({kept.length + files.length}/{INQUIRY_REPLY_IMAGE_LIMIT})
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => pick(e.target.files)} />
          </label>
        )}
        <button type="submit" disabled={pending} className="border border-lilac-500 bg-lilac-500 px-3 py-1.5 font-bold text-white disabled:opacity-60">
          {pending ? "보내는 중…" : reply ? "답변 고치기" : "답변 보내기"}
        </button>
      </div>
    </form>
  );
}
