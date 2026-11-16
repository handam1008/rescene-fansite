"use client";

import { pokedexMemberName } from "@/data/members";
import { cardLabel, cardSourceUrl, setInfo, setName, sourceName } from "@/data/pokedex-sets";
import { useI18n } from "@/i18n/client";
import { catalogImageUrl } from "@/lib/storage-url";
import type { CatalogCard } from "@/types";

export type UploadCard = Pick<CatalogCard, "id" | "album" | "source" | "member" | "label" | "image_path" | "source_url">;

export const uploadText = {
  ko: {
    target: "사진을 등록할 카드", album: "앨범 / 세트", source: "출처", member: "멤버", label: "버전 / 구분",
    current: "현재 도감 이미지", selected: "선택한 사진", empty: "아직 비교할 이미지가 없어요",
    help: "사진만으로 카드를 자동 판별하지 않아요. 빈 카드의 ①·② 같은 번호만으로는 사진을 구별하기 어려워요. 구매한 앨범·이벤트, 버전과 카드 뒷면을 출처 자료와 대조해 주세요. 확실하지 않으면 다른 카드도 확인한 뒤 올려 주세요.",
    confirm: "앨범·출처·멤버·버전을 확인했고, 선택한 사진이 위 카드와 맞아요.",
    choose: "사진 선택", change: "다른 사진 선택", cancel: "선택 취소", upload: "확인한 사진 등록", replace: "확인한 사진으로 교체",
    busy: "올리는 중…", error: "사진을 등록하지 못했어요. 다시 시도해 주세요.", confirmError: "먼저 사진과 카드 정보가 맞는지 확인해 주세요.",
  },
  ja: {
    target: "写真を登録するカード", album: "アルバム / セット", source: "出典", member: "メンバー", label: "バージョン / 種類",
    current: "現在の図鑑画像", selected: "選択した写真", empty: "比較できる画像がまだありません",
    help: "写真からカードを自動判別する機能はありません。画像のないカードの①・②などの番号だけでは写真を特定できません。入手したアルバム・イベント、バージョン、カード裏面を出典資料と照合してください。迷う場合は他のカードも確認してから登録してください。",
    confirm: "アルバム・出典・メンバー・バージョンを確認し、この写真が上のカードと一致しています。",
    choose: "写真を選ぶ", change: "別の写真を選ぶ", cancel: "選択を取り消す", upload: "確認した写真を登録", replace: "確認した写真に変更",
    busy: "アップロード中…", error: "写真を登録できませんでした。もう一度お試しください。", confirmError: "写真とカード情報が一致することを確認してください。",
  },
  en: {
    target: "Card for this photo", album: "Album / set", source: "Source", member: "Member", label: "Version / type",
    current: "Current catalog image", selected: "Selected photo", empty: "No image to compare yet",
    help: "Photos are not identified automatically. Numbers such as ① and ② on empty cards are not enough to identify a photo. Compare the album or event, version, and card back with the source reference. If unsure, check other cards before uploading.",
    confirm: "I checked the album, source, member, and version. This photo matches the card above.",
    choose: "Choose a photo", change: "Choose another photo", cancel: "Cancel selection", upload: "Upload checked photo", replace: "Replace with checked photo",
    busy: "Uploading…", error: "Could not upload the photo. Please try again.", confirmError: "Please check that the photo matches the card information first.",
  },
};

/** 업로드 직전에도 카드 정보와 사진 비교를 표시합니다. */
export default function CardUploadReview({ card, preview, fileName, confirmed, onConfirm, disabled }: {
  card: UploadCard;
  preview: string | null;
  fileName?: string;
  confirmed: boolean;
  onConfirm: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { m, locale } = useI18n();
  const t = uploadText[locale];
  const sourceUrl = cardSourceUrl(card);
  const note = setInfo(card.album, locale)?.note;

  return (
    <div className="space-y-3 text-xs">
      <div className="border border-lilac-200 bg-lilac-50 p-3">
        <p className="font-bold text-lilac-700">{t.target} <span className="font-normal">#{card.id}</span></p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 leading-relaxed">
          <dt className="text-ink-soft">{t.album}</dt><dd className="font-semibold">{setName(card.album, locale)}</dd>
          <dt className="text-ink-soft">{t.source}</dt><dd>{sourceName(card.source || "앨범", locale)}</dd>
          <dt className="text-ink-soft">{t.member}</dt><dd className="font-semibold">{pokedexMemberName(card.member, locale)}</dd>
          <dt className="text-ink-soft">{t.label}</dt><dd>{card.label ? cardLabel(card.label, locale) : "—"}</dd>
        </dl>
      </div>
      {!card.image_path && (
        <p className="leading-relaxed text-ink-soft">
          {t.help}
          {note && <span className="mt-1 block">{note}</span>}
          {sourceUrl && <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-lilac-700 underline">{m.pokedex.sourceSee}</a>}
        </p>
      )}
      {preview && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <figure className="min-w-0">
              <figcaption className="mb-1 font-semibold">{t.current}</figcaption>
              {card.image_path ? (
                // eslint-disable-next-line @next/next/no-img-element -- 도감 원본과 선택한 사진을 자르지 않고 비교
                <img src={catalogImageUrl(card.image_path)} alt={t.current} className="h-48 w-full border border-lilac-200 bg-surface object-contain" />
              ) : <div className="flex h-48 items-center justify-center border border-dashed border-lilac-200 p-3 text-center text-ink-soft">{t.empty}</div>}
            </figure>
            <figure className="min-w-0">
              <figcaption className="mb-1 font-semibold">{t.selected}</figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 미리보기 */}
              <img src={preview} alt={t.selected} className="h-48 w-full border border-lilac-200 bg-surface object-contain" />
              <p className="mt-1 break-all text-ink-soft">{fileName}</p>
            </figure>
          </div>
          <label className="flex items-start gap-2 leading-relaxed">
            <input type="checkbox" checked={confirmed} onChange={(e) => onConfirm(e.target.checked)} disabled={disabled} className="mt-0.5" />
            <span>{t.confirm}</span>
          </label>
        </>
      )}
    </div>
  );
}
