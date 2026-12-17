"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { CATALOG_FOLDER, LONG_CACHE, shrinkImage, storagePath } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { CATALOG_BUCKET } from "@/lib/supabase/env";
import CardUploadReview, { uploadText, type UploadCard } from "./CardUploadReview";
import { buttonClass, FormMessage } from "./ui";
import { fileStore } from "@/lib/files";

/** 관리자: 도감 카드 하나에 이미지 올리기·바꾸기 */
export default function CatalogImageButton({ card }: { card: UploadCard }) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const t = uploadText[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!file) {
      dialog.current?.close();
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function upload() {
    if (pending || !file) return;
    if (!confirmed) return setError(t.confirmError);
    setPending(true);
    setError(undefined);
    try {
      const supabase = createClient();
      const image = await shrinkImage(file, 700, 0.82);
      if (!["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
        setError(m.pokedex.errType);
        return;
      }
      const path = storagePath(CATALOG_FOLDER, image);
      const { error } = await fileStore(supabase, CATALOG_BUCKET).upload(path, image, { contentType: image.type, cacheControl: LONG_CACHE });
      if (error) return setError(t.error);
      const { error: updateError } = await supabase.from("photocard_catalog").update({ image_path: path, image_contributor: null }).eq("id", card.id);
      if (updateError) {
        await fileStore(supabase, CATALOG_BUCKET).remove([path]);
        return setError(t.error);
      }
      if (card.image_path) await fileStore(supabase, CATALOG_BUCKET).remove([card.image_path]);
      setFile(null);
      router.refresh();
    } catch {
      setError(t.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <label className="cursor-pointer text-ink-soft underline hover:text-ink">
        {pending ? t.busy : t.choose}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const selected = e.target.files?.[0];
            e.target.value = "";
            if (!selected) return;
            setConfirmed(false);
            setError(undefined);
            setFile(selected);
          }}
        />
      </label>
      <dialog
        ref={dialog}
        aria-label={t.target}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto border border-lilac-300 bg-surface p-5 text-left text-ink shadow-xl backdrop:bg-black/40"
        onCancel={(e) => { if (pending) e.preventDefault(); }}
        onClose={() => { setFile(null); setConfirmed(false); }}
      >
        <div className="space-y-4">
          <CardUploadReview card={card} preview={preview} fileName={file?.name} confirmed={confirmed} onConfirm={setConfirmed} disabled={pending} />
          <FormMessage error={error} />
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button type="button" disabled={pending} onClick={() => setFile(null)} className="text-xs text-ink-soft underline">{t.cancel}</button>
            <button type="button" disabled={pending || !file || !confirmed} onClick={upload} className={buttonClass}>
              {pending ? t.busy : card.image_path ? t.replace : t.upload}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
