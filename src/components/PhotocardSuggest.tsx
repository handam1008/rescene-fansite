"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { LONG_CACHE, sharePath, shrinkImage, storagePath } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { PROOF_BUCKET } from "@/lib/supabase/env";
import { useViewer } from "@/lib/viewer";
import { buttonClass, FormMessage, inputClass } from "./ui";
import { fileStore } from "@/lib/files";

/**
 * "도감에 없는 카드" 제보 (0072 photocard_suggestions). AI 찾기에서 고른 사진·멤버를 그대로 씀.
 * 사진은 인증과 같은 방식: 원본은 비공개 저장소, 공개용 작은 사본(-share)도 함께 → 승인되면 도감 이미지
 */
export default function PhotocardSuggest({
  file,
  member: initialMember,
  members,
}: {
  file: File | null;
  member: string;
  members: { slug: string; name: string }[];
}) {
  const { m } = useI18n();
  const viewer = useViewer();
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState(initialMember);
  const [source, setSource] = useState("");
  const [album, setAlbum] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  if (done) return <p className="card p-4 text-sm font-semibold">✅ {m.pokedex.sugDone}</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-full border border-dashed border-lilac-300 px-4 py-3 text-sm font-semibold text-lilac-700 hover:bg-lilac-50 dark:text-lilac-200">
        {m.pokedex.sugOpen}
      </button>
    );

  async function submit() {
    if (pending || !viewer) return;
    if (!file) return setError(m.pokedex.sugNeedPhoto);
    if (!member || !source.trim() || !album.trim()) return setError(m.pokedex.sugNeedFields);
    if (!consent) return setError(m.pokedex.sugConsent);
    setError(undefined);
    setPending(true);
    const supabase = createClient();
    let path = "";
    try {
      const photo = await shrinkImage(file, 1280);
      path = storagePath(viewer.id, photo);
      const up = await fileStore(supabase, PROOF_BUCKET).upload(path, photo, { contentType: photo.type });
      if (up.error) throw up.error;
      const small = await shrinkImage(file, 600, 0.8);
      const upShare = await fileStore(supabase, PROOF_BUCKET).upload(sharePath(path), small, { contentType: "image/jpeg", cacheControl: LONG_CACHE });
      if (upShare.error) throw upShare.error;
      const { error: insertError } = await supabase.from("photocard_suggestions").insert({
        member,
        source: source.trim().slice(0, 40),
        album: album.trim().slice(0, 60),
        label: label.trim().slice(0, 60),
        note: note.trim().slice(0, 300),
        photo_path: path,
      });
      if (insertError) throw insertError;
      setDone(true);
    } catch {
      if (path) await fileStore(supabase, PROOF_BUCKET).remove([path, sharePath(path)]);
      setError(m.pokedex.sugError);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card space-y-3 p-5">
      <h2 className="font-bold">{m.pokedex.sugTitle}</h2>
      <p className="text-sm text-ink-soft">{m.pokedex.sugDesc}</p>
      {viewer === null ? (
        <p className="text-sm">
          {m.pokedex.sugLogin}{" "}
          <Link href="/login?next=/photocards/scan" className="font-semibold text-lilac-700 underline">→</Link>
        </p>
      ) : (
        <>
          <label className="block text-sm font-semibold">
            {m.pokedex.scanMember}
            <select className={`${inputClass} mt-1`} value={member} onChange={(e) => setMember(e.target.value)}>
              <option value="">-</option>
              {members.map((x) => (
                <option key={x.slug} value={x.slug}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            {m.pokedex.sugSource}
            <input className={`${inputClass} mt-1`} value={source} maxLength={40} placeholder={m.pokedex.sugSourcePh} onChange={(e) => setSource(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            {m.pokedex.sugAlbum}
            <input className={`${inputClass} mt-1`} value={album} maxLength={60} placeholder={m.pokedex.sugAlbumPh} onChange={(e) => setAlbum(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            {m.pokedex.sugLabel}
            <input className={`${inputClass} mt-1`} value={label} maxLength={60} placeholder={m.pokedex.sugLabelPh} onChange={(e) => setLabel(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            {m.pokedex.sugNote}
            <textarea className={`${inputClass} mt-1`} rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className="flex items-start gap-2 text-xs leading-relaxed">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>{m.pokedex.sugConsent}</span>
          </label>
          <FormMessage error={error} />
          <button type="button" onClick={submit} disabled={pending} className={`${buttonClass} w-full`}>
            {pending ? m.pokedex.sugSending : m.pokedex.sugSubmit}
          </button>
        </>
      )}
    </section>
  );
}
