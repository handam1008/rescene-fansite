/**
 * 포카 도감 세트(앨범·콜라보) 설명. 도감에서 세트 제목 아래에 보여줍니다.
 * 카드 목록 자체는 DB(photocard_catalog)에 있고, 처음 목록은 supabase/migrations/0004 로 넣었습니다.
 * key: 카드의 album 값과 똑같이 적어야 합니다.
 *
 * 2026-10-27 기준으로 조사했습니다. "추정"이라고 적힌 곳은 공식 발표에 멤버별 구성이 없어
 * 일반적인 구성(멤버별 같은 장수)으로 나눠둔 것이니, 실제와 다르면 /admin 에서 고쳐주세요.
 */
import type { CatalogCard } from "@/types";

export type PokedexSet = {
  /** 언제·어떻게 받는지 */
  how: string;
  note?: string;
  link?: string;
  /** 일본어·영어 설명 */
  i18n?: Record<"ja" | "en", { how: string; note?: string }>;
};

/** 도감 위쪽 출처 탭 순서 (여기 없는 출처는 맨 뒤에 붙음) */
export const pokedexSources = ["앨범", "안원잘부", "CU 콜라보", "나랑드사이다", "할리스", "MLB", "도미노피자", "그레인온", "위드뮤 특전", "위드뮤 팬싸", "팬클럽"];

/**
 * 도감 큰 분류 (회원 건의로 2026-12-07 추가, 포카마켓 앱의 카테고리를 따름). 출처마다 하나씩 정함, DB 변경 없음.
 * 새 출처를 넣으면 여기에도 적어 주세요. 안 적은 출처는 "기타". 카드가 없는 분류는 화면에 안 나옴.
 * 예) 메이크스타·위드뮤 판매처 특전 → "benefit", 팬사인회 → "fansign", 시즌그리팅 → "seasons"
 */
export const pokedexCategories = ["album", "benefit", "fansign", "seasons", "fanmeeting", "concert", "md", "collab", "fanclub", "etc"] as const;
export type PokedexCategory = (typeof pokedexCategories)[number];

const SOURCE_CATEGORY: Record<string, PokedexCategory> = {
  앨범: "album",
  안원잘부: "md",
  "CU 콜라보": "collab",
  나랑드사이다: "collab",
  할리스: "collab",
  MLB: "collab",
  도미노피자: "collab",
  그레인온: "collab",
  팬클럽: "fanclub",
  "위드뮤 특전": "benefit",
  "위드뮤 팬싸": "fansign",
};

export function pokedexCategoryOf(source: string): PokedexCategory {
  return SOURCE_CATEGORY[source] ?? "etc";
}

export const pokedexSets: Record<string, PokedexSet> = {
  "안원잘부 다이어리": {
    how: "2027 안원잘부 다이어리(멤버별 5종 · 5종 세트) 구성품 · 장면별 등급이 매겨진 미공개 포토카드 3장 동봉(같은 확률) · 인쇄 사인 포토카드 · 오픈 기념 100명 추첨 친필 사인 포토카드 1종",
    note: "임시 구성이에요. 미공개 포토카드는 팬들이 모은 실물 사진을 보고 S~D등급 20종을 더 넣었어요(공식 전체 목록은 아직 없어요). 카드 이름에 멤버가 나오지 않거나 여러 명이 나온 카드, 인쇄 사인 포토카드 중 어느 멤버인지 모르는 것은 '단체'로 두었어요. 틀린 곳이 있으면 제보해 주세요. 공식 안내가 나오면 고칠게요.",
    link: "https://helloiamwoni.com/",
    i18n: {
      ja: { how: "2027 안원잘부 ダイアリー（メンバー別5種・5種セット）の同梱品・場面別に等級がついた未公開トレカ3枚封入（同確率）・印刷サイントレカ・オープン記念100名抽選の直筆サイントレカ1種", note: "仮の構成です。未公開トレカは、ファンが集めた実物の写真をもとにS〜D等級の20種を追加しました（公式の全リストはまだありません）。カード名にメンバーが出てこないもの・複数人のもの、誰のものか分からない印刷サイントレカは「グループ」にしています。間違いがあれば教えてください。公式案内が出たら直します。" },
      en: { how: "Included with the 2027 안원잘부 diary (5 member editions / 5-set) · 3 unreleased photocards with scene-based grades (equal odds) · printed-signature photocard · 1 handwritten-signature card for a 100-person opening draw", note: "Provisional lineup. Based on photos of real cards collected by fans, 20 more unreleased cards (grades S–D) were added; there is no official full list yet. Cards whose name doesn't say the member, cards with several members, and printed-signature cards of unknown members are filed under 'Group'. Let us know if anything is wrong. We'll fix it once the official notice is out." },
    },
  },
  "안원잘부 의류·잡화": {
    how: "안원잘부 의류·잡화 굿즈 구매 시 품목별 미공개 포토카드 1종 동봉 · 니무 볼캡·피디니무 후드는 판매 중, 나머지 6종(징검다리 오가나이저·그립감 좋은 컵·니가 뭔데 장갑·안원잘부 보조배터리·백화요란 키링·모찌 왕뿌볼)은 출시 예정",
    note: "임시 구성이에요. 확인된 카드는 니무 볼캡의 A등급 '중대장'(메이) 한 장뿐이고, 나머지는 어느 멤버 카드인지 몰라 '단체'로 두었어요. 카드 이름과 등급은 공식 안내가 나오면 고칠게요.",
    link: "https://helloiamwoni.com/",
    i18n: {
      ja: { how: "안원잘부 衣類・雑貨グッズ購入時に品目別の未公開トレカ1種を同梱・니무 볼캡と피디니무 후드は販売中、残り6種（징검다리 오가나이저・그립감 좋은 컵・니가 뭔데 장갑・안원잘부 보조배터리・백화요란 키링・모찌 왕뿌볼）は発売予定", note: "仮の構成です。確認できたカードは니무 볼캡のA等級『중대장』（メイ）の1枚だけで、残りは誰のカードか不明のため「グループ」にしています。名前と等級は公式案内が出たら直します。" },
      en: { how: "Each 안원잘부 apparel/goods item comes with 1 unreleased photocard · the 니무 cap and 피디니무 hoodie are on sale, 6 more items (organizer, comfy cup, gloves, power bank, keyring, mochi ball) are coming", note: "Provisional lineup. The only confirmed card is the grade A 'Company commander' (May) from the 니무 cap; the others are filed under 'Group' because the member isn't known yet. Names and grades will be fixed once the official notice is out." },
    },
  },
  "위드뮤 Re:Scene 예약 특전": {
    how: "위드뮤 온라인 몰 · 싱글 1집 Re:Scene 예약 판매 기간 구매자 · 미공개 포토카드 5종 중 1종 랜덤",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/1764893605049552951",
    i18n: {
      ja: { how: "WITHMUUオンラインモール・シングル1集『Re:Scene』予約販売期間の購入者・未公開トレカ5種のうち1種ランダム", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "WITHMUU online mall · Re:Scene (1st single) pre-order buyers · 1 random out of 5 unreleased photocards", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 Dearest 팬사인회": {
    how: "싱글 2집 Dearest 영통 팬사인회 응모자 특전 · 단체 영통: 클로버 Ver. / 1:1 영통: 낙서 식빵 Ver. · 각각 미공개 포토카드 5종 중 1종 랜덤",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/1972904804700840073",
    i18n: {
      ja: { how: "シングル2集『Dearest』ビデオ通話サイン会の応募者特典・グループ: クローバーVer. / 1:1: 落書き食パンVer.・それぞれ未公開トレカ5種のうち1種ランダム", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "Dearest (2nd single) video-call fansign entry gift · group call: Clover Ver. / 1:1 call: Doodle Bread Ver. · 1 random out of 5 each", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 Glow Up 팬사인회": {
    how: "미니 2집 Glow Up 팬사인회(5/25) 응모자 특전 · 당일 착장 미공개 포토카드 5종 중 1종 랜덤 (선물은 나야 Ver.)",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/1922532333431009648",
    i18n: {
      ja: { how: "ミニ2集『Glow Up』サイン会(5/25)の応募者特典・当日衣装の未公開トレカ5種のうち1種ランダム（선물은 나야 Ver.）", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "Glow Up (2nd mini) fansign (May 25) entry gift · 1 random out of 5 unreleased same-day-outfit photocards ('선물은 나야' Ver.)", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 Glow Up 공개 대면 팬사인회": {
    how: "미니 2집 Glow Up 공개 대면 팬사인회(6/8) 응모자 특전 · 당일 착장 미공개 포토카드 5종 중 1종 랜덤 (리센스타 Ver.)",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/1927998353440170316",
    i18n: {
      ja: { how: "ミニ2集『Glow Up』公開対面サイン会(6/8)の応募者特典・当日衣装の未公開トレカ5種のうち1種ランダム（리센스타 Ver.）", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "Glow Up (2nd mini) public in-person fansign (Jun 8) entry gift · 1 random out of 5 unreleased same-day-outfit photocards ('리센스타' Ver.)", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 lip bomb 팬사인회 (1월)": {
    how: "미니 3집 lip bomb 팬사인회(1/11) 응모자 특전 · 대면: 새복많 Ver. / 영통: 아기 말 Ver. · 각각 당일 착장 미공개 포토카드 5종 중 1종 랜덤",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/2008055871306367223",
    i18n: {
      ja: { how: "ミニ3集『lip bomb』サイン会(1/11)の応募者特典・対面: 새복많 Ver. / ビデオ通話: 아기 말 Ver.・それぞれ当日衣装の未公開トレカ5種のうち1種ランダム", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "lip bomb (3rd mini) fansign (Jan 11) entry gift · in-person: '새복많' Ver. / video call: '아기 말' Ver. · 1 random out of 5 each", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 lip bomb 팬사인회 (3월)": {
    how: "미니 3집 lip bomb 팬사인회(3/22) 응모자 특전 · 영통: A Ver. / 대면: B Ver. · 각각 당일 착장 미공개 포토카드 5종 중 1종 랜덤",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/2033030432783216875",
    i18n: {
      ja: { how: "ミニ3集『lip bomb』サイン会(3/22)の応募者特典・ビデオ通話: A Ver. / 対面: B Ver.・それぞれ当日衣装の未公開トレカ5種のうち1種ランダム", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "lip bomb (3rd mini) fansign (Mar 22) entry gift · video call: A Ver. / in-person: B Ver. · 1 random out of 5 each", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "위드뮤 Runaway 팬사인회": {
    how: "디지털 싱글 Runaway 팬사인회 응모자 특전 · 대면: A Ver. / 영통: B Ver. · 각각 당일 착장 미공개 포토카드 5종 중 1종 랜덤",
    note: "공지에는 '미공개 포토카드 5종 중 1종 랜덤'이라고만 있어 멤버별 1장씩으로 넣었어요.",
    link: "https://x.com/Withmuu_twt/status/2057340633854234698",
    i18n: {
      ja: { how: "デジタルシングル『Runaway』サイン会の応募者特典・対面: A Ver. / ビデオ通話: B Ver.・それぞれ当日衣装の未公開トレカ5種のうち1種ランダム", note: "告知には「未公開トレカ5種のうち1種ランダム」とだけあるため、メンバー別1枚ずつで登録しています。" },
      en: { how: "Runaway (digital single) fansign entry gift · in-person: A Ver. / video call: B Ver. · 1 random out of 5 each", note: "The notice only says '1 random out of 5 unreleased photocards', so we listed one card per member." },
    },
  },
  "REMINE 얼리버드 팬클럽": {
    how: "글로벌 공식 팬클럽 REMINE 얼리버드 가입자 실물 특전 · 멤버 포토카드 5종 세트",
    note: "일반 멤버십의 디지털 혜택과 구분한 얼리버드 실물 구성품이에요. 멤버별 1장씩이에요.",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/contents/67fc67ab205cc42cacb7f636",
    i18n: {
      ja: { how: "公式グローバルファンクラブREMINE・早期入会特典・メンバートレカ5種セット", note: "通常会員のデジタル特典とは別の、早期入会者向け実物特典です。各メンバー1枚。" },
      en: { how: "Official global fanclub REMINE early-bird membership gift · 5 member photocards", note: "A physical early-bird gift, separate from regular digital membership benefits. One card per member." },
    },
  },
  "할리스몰 오픈 기념 증정": {
    how: "할리스몰 · 2026.10.23~소진 시 · 증정 대상 상품 실결제 2만원 이상 1장, 3만원 이상 2장 · 멤버별 1종, 총 5종 중 랜덤",
    note: "매장 리센느 세트 특전과 다른 포즈의 카드예요. 9월 스페셜 기프트와는 같은 미리보기여서 별도 세트로 중복 등록하지 않았어요. 컵커피·베이커리 단독 구매는 제외돼요.",
    link: "https://hollysmall.co.kr/photocard",
    i18n: {
      ja: { how: "HOLLYSモール・2026.10.23〜なくなり次第終了・対象商品2万ウォン以上で1枚、3万ウォン以上で2枚・各メンバー1種、全5種からランダム", note: "店舗セット特典とは別ポーズです。9月の抽選特典と同じプレビューのため、重複登録していません。カップコーヒー・ベーカリーのみの購入は対象外です。" },
      en: { how: "HOLLYS Mall · from Oct 23, 2026 while supplies last · eligible orders of ₩20,000: 1 card; ₩30,000: 2 cards · 5 types, one per member", note: "Different poses from the store set gift. The September prize uses the same preview, so it is not listed again. Cup coffee/bakery-only orders are excluded." },
    },
  },
  "그레인온 리센느 에디션": {
    how: "그레인온 리센느 에디션 효소 2박스 구매 특전 · 선택한 맛의 멤버 포토카드 2장 · 네이버 스마트스토어·카카오톡 선물하기 각 10종",
    note: "공식 9월 30일 공지에서 멤버별 2장을 확인했어요. 판매처별 이미지 차이는 출시 보도로 교차 확인했어요. 1·2는 공식 번호가 아닌 도감 구분용이에요. 엽서카드는 판매처 간 동일 여부를 더 확인한 뒤 추가할게요.",
    link: "https://www.instagram.com/p/Dd7rdvADzNe/",
    i18n: {
      ja: { how: "GRAINON RESCENEエディション酵素2箱購入特典・選んだ味のメンバーのトレカ2枚・NAVERとKakao各10種", note: "9月30日の公式告知で各メンバー2枚を確認。店舗ごとの画像差は発売報道でも照合しました。1・2は図鑑用の識別で、公式番号ではありません。ポストカードは店舗間の重複確認後に追加します。" },
      en: { how: "Buy 2 boxes of GRAINON RESCENE edition enzymes for 2 cards of the selected flavor's member · 10 Naver and 10 Kakao cards", note: "The Sep 30 official notice confirms 2 cards per member; launch reporting confirms different images by retailer. 1 and 2 are catalog identifiers, not official numbers. Postcards await retailer duplication checks." },
    },
  },
  "Re:Scene": {
    i18n: { ja: {"how": "1stシングル・2024.03.26・フォトブック2種（トレカA・B各5種からランダム1枚＋ハート型ムエット5種からランダム1枚）、PLVE 2種（セルカトレカ5種からランダム1枚）"}, en: {"how": "1st single · 2024.03.26 · 2 photobook versions (1 random of 5 photocards each for A and B + 1 random of 5 heart-shaped scent blotters), 2 PLVE versions (1 random of 5 selfie photocards)"} },
    how: "싱글 1집 · 2024.03.26 · 포토북 2종(포토카드 A·B 각 5종 중 랜덤 1장 + 하트 모양 시향지 5종 중 랜덤 1장), PLVE 2종(셀카 포토카드 5종 중 랜덤 1장)",
    link: "https://rescene.fandom.com/wiki/Re:Scene",
  },
  SCENEDROME: {
    how: "미니 1집 · 2024.08.27 · 포토북 Ver.1·Ver.2(각 버전 10종 중 랜덤 2장 · 총 20종), PLVE Ver.1·Ver.2(버전별 5종 중 랜덤 1장)",
    note: "포토북은 멤버별 4종이며 #1~#4는 공식 번호가 아닌 도감 구분용이에요. 기존 사진·카드 번호는 유지하고 누락된 #3·#4 자리를 추가해요. 추가한 판매처·이벤트 특전은 카드별 출처 링크에서 확인할 수 있어요.",
    link: "https://www.makestar.com/product/1616",
    i18n: {
      ja: {
        how: "1stミニアルバム・2024.08.27・フォトブックVer.1／Ver.2（各10種からランダム2枚・計20種）、PLVE Ver.1／Ver.2（各5種からランダム1枚）",
        note: "フォトブックは各メンバー4種。#1〜#4は公式番号ではなく図鑑用の識別です。既存の写真・カードIDを維持し、不足していた#3・#4の枠を追加します。店舗・イベント特典は各カードの出典リンクをご確認ください。",
      },
      en: {
        how: "1st mini album · 2024.08.27 · Photobook Ver.1 / Ver.2 (2 random of 10 per version · 20 total), PLVE Ver.1 / Ver.2 (1 random of 5 per version)",
        note: "Four photobook cards per member. #1–#4 are catalog labels, not official numbers. Existing photos and card IDs stay in place; missing #3/#4 slots are added. Retailer/event gifts have source links on each card.",
      },
    },
  },
  "Glow Up": {
    i18n: { ja: {"how": "2ndミニアルバム・2025.02.05・WE／ME（フォトブック、トレカ・両面トレカ・ユニットトレカ各5種からランダム1枚）、QR WE／ME（トレカ5種から1枚＋セルカ10種からランダム2枚＋ユニット・団体トレカ）", "note": "販売店の構成表に基づき、メンバーごとに同じ枚数で分けた推定構成です。ユニット・団体トレカはメンバーの組み合わせが未確認のため「グループ」に入れています。追加した店舗・イベント特典は各カードの公式出典リンクをご確認ください。"}, en: {"how": "2nd mini album · 2025.02.05 · WE / ME (photobook, 1 random each of 5 photocards, 5 double-sided photocards and 5 unit photocards), QR WE / ME (1 of 5 photocards + 2 random of 10 selfies + unit and group photocards)", "note": "Based on retailers' lists, split evenly per member as an estimate. Unit and group photocards are listed under Group since the member pairings aren't confirmed. Added retailer/event gifts link to their official sources on each card."} },
    how: "미니 2집 · 2025.02.05 · WE·ME(포토북, 포토카드·양면 포토카드·유닛 포토카드 각 5종 중 랜덤 1장), QR WE·ME(포토카드 5종 중 1장 + 셀카 10종 중 랜덤 2장 + 유닛·단체 포토카드)",
    note: "판매처 구성표 기준으로 멤버별 같은 장수로 나눈 추정 구성이에요. 유닛·단체 포토카드는 멤버 조합이 확인되지 않아 '단체'에 넣었어요. 추가한 판매처·이벤트 특전은 카드별 공식 출처 링크에서 확인할 수 있어요.",
    link: "https://www.kpopalbums.com/products/rescene-glow-up-2nd-mini-album-me-version",
  },
  Dearest: {
    i18n: { ja: {"how": "2ndシングル・2025.07.02・フォトブック（トレカ10種からランダム2枚）、QRバージョン（セルカ20種からランダム3枚＋コンセプト5種から1枚）", "note": "フォトブック10種・セルカ20種は、メンバーごとに同じ枚数で分けた推定構成です。"}, en: {"how": "2nd single · 2025.07.02 · Photobook (2 random of 10 photocards), QR version (3 random of 20 selfies + 1 of 5 concept cards)", "note": "The 10 photobook cards and 20 selfies are an estimated split with the same number per member."} },
    how: "싱글 2집 · 2025.07.02 · 포토북(포토카드 10종 중 랜덤 2장), QR 버전(셀카 20종 중 랜덤 3장 + 콘셉트 5종 중 1장)",
    note: "포토북 10종·셀카 20종은 멤버별 같은 장수로 나눈 추정 구성이에요.",
    link: "https://rescene.fandom.com/wiki/Dearest",
  },
  "lip bomb": {
    i18n: { ja: {"how": "3rdミニアルバム・2025.11.25・Tint／Balm（フォトブック、トレカ20種からランダム2枚・両バージョン共通）、lip balm（QR・缶ケース、トレカ10種からランダム2枚）、Photocard（QR、セルカ15種からランダム3枚）", "note": "販売店の構成表に基づき、メンバーごとに同じ枚数で分けた推定構成です。追加した店舗・イベント特典は各カードの公式出典リンクをご確認ください。"}, en: {"how": "3rd mini album · 2025.11.25 · Tint / Balm (photobook, 2 random of 20 photocards, same for both), lip balm (QR, tin case, 2 random of 10), Photocard (QR, 3 random of 15 selfies)", "note": "Based on retailers' lists, split evenly per member as an estimate. Added retailer/event gifts link to their official sources on each card."} },
    how: "미니 3집 · 2025.11.25 · Tint·Balm(포토북, 포토카드 20종 중 랜덤 2장 · 두 버전 같은 카드), lip balm(QR·틴케이스, 포토카드 10종 중 랜덤 2장), Photocard(QR, 셀카 15종 중 랜덤 3장)",
    note: "판매처 구성표 기준으로 멤버별 같은 장수로 나눈 추정 구성이에요. 추가한 판매처·이벤트 특전은 카드별 공식 출처 링크에서 확인할 수 있어요.",
    link: "https://www.ktown4u.com/iteminfo?goods_no=150776",
  },
  PULSE: {
    i18n: { ja: {"how": "4thミニアルバム・2026.11.03・Standard（トレカ10種から2枚＋ユニット2種から1枚）、Limited（10種から2枚）、Wappen（5種から1枚）、QR（セルカ15種から3枚）、Guardian（トレカ5種セット）", "note": "発売前の販売店の構成表に基づいています。Guardianのトレカ5種とYES24特典は公式画像で確認して追加しました。Standardユニットは最新公式画像では2種ですが、既存5枠は確認用に維持しています。QRランダムトレカのメンバー構成は確認中です。"}, en: {"how": "4th mini album · 2026.11.03 · Standard (2 of 10 photocards + 1 of 2 unit cards), Limited (2 of 10), Wappen (1 of 5), QR (3 of 15 selfies), Guardian (5-card set)", "note": "Based on retailers' pre-release lists. Guardian has 5 confirmed cards; YES24 gifts are also added. Current official artwork shows 2 Standard unit cards; the existing 5 slots remain pending review. QR random member layouts are still being checked."} },
    how: "미니 4집 · 2026.11.03 · Standard(포토카드 10종 중 2장 + 유닛 2종 중 1장), Limited(10종 중 2장), Wappen(5종 중 1장), QR(셀카 15종 중 3장), Guardian(포토카드 5종 세트)",
    note: "발매 전 판매처 구성표 기준이에요. Guardian 포토카드 세트 5종과 YES24 특전을 공식 이미지로 확인해 추가했어요. Standard 유닛은 최신 공식 이미지에서 2종으로 확인되지만 기존 5칸은 검토를 위해 유지했어요. QR 랜덤 포토카드는 멤버별 구성을 확인 중이에요.",
    link: "https://www.kpoptown.com/brand/147-rescene",
  },
  "CU 리센느빵 1탄": {
    i18n: { ja: {"how": "CU「BAKE405 RESCENEパン」5種に、クリアトレカ27種からランダム1枚・2026.09.17〜", "note": "メンバーごと4枚＋グループ・スペシャル7枚はファンのまとめに基づいています（公式未発表）。10月26日から第2弾（28種）に変わりました。"}, en: {"how": "Comes with CU 'BAKE405 RESCENE Bread' (5 kinds): 1 random of 27 clear photocards · from 2026.09.17", "note": "4 per member + 7 group/special cards is based on fan lists (not officially announced). It switched to vol.2 (28 cards) on Oct 26."} },
    how: "CU 'BAKE405 리센느빵' 5종에 투명 포토카드 27종 중 랜덤 1장 · 2026.09.17~",
    note: "멤버별 4장 + 단체·스페셜 7장은 팬 정리 기준이에요(공식 미공개). 10월 26일부터 2탄(28종)으로 바뀌었어요.",
    link: "https://zdnet.co.kr/view/?no=20260915091011",
  },
  "CU 리센느빵 2탄": {
    i18n: { ja: {"how": "CU「BAKE405 RESCENEパン」に、新しいクリアトレカ28種からランダム1枚・2026.10.26出荷分〜", "note": "全28種は報道で確認済みですが、メンバーごと4枚＋グループ8枚の内訳は仮のものです。実際の構成と違えば直します。"}, en: {"how": "Comes with CU 'BAKE405 RESCENE Bread': 1 random of 28 new clear photocards · from Oct 26, 2026 shipments", "note": "28 cards in total is confirmed by news reports, but the 4-per-member + 8 group split is provisional. It will be corrected if the actual lineup differs."} },
    how: "CU 'BAKE405 리센느빵'에 새 투명 포토카드 28종 중 랜덤 1장 · 2026.10.26 출고분~",
    note: "총 28종은 보도로 확인됐지만, 멤버별 4장 + 단체 8장 구성은 임시예요. 실제 구성과 다르면 고칠게요.",
    link: "https://www.fnnews.com/news/202610191619265229",
  },
  "CU 원이 도시락": {
    i18n: { ja: {"how": "CU「ドギョニの娘ウォニ弁当」2種（キムチ豚炒め・醤油チムタク、各5,900ウォン）に、ウォニのトレカ15種からランダム1枚・キムチ豚炒め 2026.11.10〜、醤油チムタク 11.17〜（ポケットCUで先行予約）"}, en: {"how": "CU 'Wonee lunch box' (2 kinds: kimchi pork and soy braised chicken, ₩5,900 each): 1 random of 15 Wonee photocards · kimchi pork from 2026.11.10, soy chicken from 11.17 (pre-order on Pocket CU)"} },
    how: "CU '덕연이 딸 원이 도시락' 2종(김치제육·간장찜닭, 각 5,900원)에 원이 포토카드 15종 중 랜덤 1장 · 김치제육 2026.11.10~, 간장찜닭 11.17~ (포켓CU 예약 판매 먼저)",
    link: "https://zdnet.co.kr/view/?no=20261101084515",
  },
  "나랑드사이다 리센느 에디션": {
    i18n: { ja: {"how": "ナランドサイダー×RESCENE リミテッドエディション（300ml瓶・345ml缶セット）にランダムトレカ1枚（＋ブロマイド）・2026.09〜", "note": "全部で何種類かは公開されていないため、メンバーごと1枚の仮構成です。実際の構成がわかれば直します。"}, en: {"how": "Narangd Cider × RESCENE limited edition (300ml bottle / 345ml can sets) with 1 random photocard (+ poster) · from 2026.09", "note": "The total number of cards hasn't been published, so this is a provisional lineup of 1 per member. It will be corrected once the real lineup is known."} },
    how: "나랑드사이다 × 리센느 리미티드 에디션(300ml 유리병·345ml 캔 세트)에 랜덤 포토카드 1장(+ 브로마이드) · 2026.09~",
    note: "전체 몇 종인지 공개되지 않아 멤버별 1장씩 넣어둔 임시 구성이에요. 실제 구성을 알게 되면 고칠게요.",
    link: "https://www.mirae-biz.com/news/articleView.html?idxno=111226",
  },
  "할리스 리센느 세트 증정": {
    i18n: { ja: {"how": "HOLLYSの店舗でメンバー別RESCENEセット（13,500ウォン）を購入すると5種からランダム1枚・2026.08.26〜なくなり次第終了"}, en: {"how": "Buy a member RESCENE set (₩13,500) at HOLLYS to get 1 random of 5 · from 2026.08.26 while supplies last"} },
    how: "할리스 매장에서 멤버별 리센느 세트(13,500원) 구매 시 5종 중 랜덤 1장 · 2026.08.26~소진 시",
    link: "https://m.hollys.co.kr/news/eventView.do?idx=555",
  },
  "도미노피자 방문포장 증정": {
    i18n: { ja: {"how": "ドミノ・ピザのアプリでテイクアウトのプレミアムピザ（L）を注文すると、メンバー5種からランダム1枚・2026.08・先着順"}, en: {"how": "Order a premium pizza (L) for takeout in the Domino's app to get 1 random of 5 members · 2026.08 · first come, first served"} },
    how: "도미노피자 앱 방문포장으로 프리미엄 피자(L) 주문 시 멤버 5종 중 랜덤 1장 · 2026.08 · 선착순",
    link: "https://news.nate.com/view/20260803n08841",
  },
  // 2차 행사: 도미노피자 공식 이벤트 페이지(seq=2488)·뉴스1 등 보도, 2026-11-19 확인. 1차와 달리 주문 1건에 5장 세트
  "도미노피자 2차 방문포장 증정": {
    i18n: {
      ja: { how: "ドミノ・ピザのアプリ・公式サイトでLサイズのピザをテイクアウト注文すると、1注文につきメンバー5人のトレカ5枚セット・2026.11.16〜12.06・店舗ごとに先着順", note: "19歳以上のアプリ会員のみ。デリバリーアプリでの注文は対象外。1次（8月・ランダム1枚）とは別の新しいカードです。" },
      en: { how: "Order any large pizza for takeout on the Domino's app or website to get a set of 5 member photocards per order · 2026.11.16–12.06 · first come, first served per store", note: "App members aged 19+ only; delivery-app orders don't count. New cards, separate from the 1st round (August, 1 random card)." },
    },
    how: "도미노피자 앱·홈페이지로 모든 피자 L 사이즈 온라인 방문포장 주문 시 주문 1건당 멤버 5명 포토카드 5장 세트 · 2026.11.16~12.06 · 매장별 선착순",
    note: "만 19세 이상 앱 회원만, 배달앱 주문은 제외돼요. 8월 1차(랜덤 1장)와 다른 새 카드예요.",
    link: "https://web.dominos.co.kr/event/viewHtml?seq=2488&gubun=E0200",
  },
  "MLB 미야옹비니 증정": {
    i18n: { ja: {"how": "MLB 26FW ビーニーキャンペーン・2026.10.07〜・購入者にグラビアトレカをランダムでプレゼント、ホログラムスペシャルカードもランダム", "note": "報道に出たグラビアのメンバー4人（リブ・ミナミ・メイ・ジェナ）に基づく推定構成です。"}, en: {"how": "MLB 26FW beanie campaign · from 2026.10.07 · a random photoshoot photocard for buyers, plus random hologram special cards", "note": "Estimated lineup based on the 4 members in the reported photoshoot (Liv, Minami, May, Zena)."} },
    how: "MLB 26FW 비니 캠페인 · 2026.10.07~ · 구매 고객에게 화보 포토카드 랜덤 증정, 홀로그램 스페셜 카드 랜덤",
    note: "보도에 나온 화보 멤버 4명(리브·미나미·메이·제나) 기준 추정 구성이에요.",
    link: "https://www.wikitree.co.kr/articles/1165467",
  },
};

/** 카드의 출처 링크: 카드에 따로 적힌 링크가 먼저, 없으면 세트 링크 */
export function cardSourceUrl(card: Pick<CatalogCard, "album" | "source_url">) {
  return card.source_url || pokedexSets[card.album]?.link;
}

/* ───────── 번역 (도감 카드 이름은 DB 에 한국어로 있어서, 낱말을 바꿔 보여줌) ───────── */

const SOURCE_NAMES: Record<string, Record<"ja" | "en", string>> = {
  그레인온: { ja: "GRAINON", en: "GRAINON" },
  팬클럽: { ja: "ファンクラブ", en: "Fanclub" },
  "위드뮤 특전": { ja: "WITHMUU特典", en: "WITHMUU benefit" },
  "위드뮤 팬싸": { ja: "WITHMUUサイン会", en: "WITHMUU fansign" },
  앨범: { ja: "アルバム", en: "Album" },
  안원잘부: { ja: "안원잘부", en: "안원잘부" },
  "CU 콜라보": { ja: "CUコラボ", en: "CU collab" },
  나랑드사이다: { ja: "ナランドサイダー", en: "Narangd Cider" },
  할리스: { ja: "HOLLYS", en: "HOLLYS" },
  도미노피자: { ja: "ドミノ・ピザ", en: "Domino's Pizza" },
};

const SET_NAMES: Record<string, Record<"ja" | "en", string>> = {
  "위드뮤 Re:Scene 예약 특전": { ja: "WITHMUU Re:Scene 予約特典", en: "WITHMUU Re:Scene pre-order benefit" },
  "위드뮤 Dearest 팬사인회": { ja: "WITHMUU Dearest サイン会", en: "WITHMUU Dearest fansign" },
  "위드뮤 Glow Up 팬사인회": { ja: "WITHMUU Glow Up サイン会", en: "WITHMUU Glow Up fansign" },
  "위드뮤 Glow Up 공개 대면 팬사인회": { ja: "WITHMUU Glow Up 公開対面サイン会", en: "WITHMUU Glow Up public in-person fansign" },
  "위드뮤 lip bomb 팬사인회 (1월)": { ja: "WITHMUU lip bomb サイン会（1月）", en: "WITHMUU lip bomb fansign (Jan)" },
  "위드뮤 lip bomb 팬사인회 (3월)": { ja: "WITHMUU lip bomb サイン会（3月）", en: "WITHMUU lip bomb fansign (Mar)" },
  "위드뮤 Runaway 팬사인회": { ja: "WITHMUU Runaway サイン会", en: "WITHMUU Runaway fansign" },
  "도미노피자 2차 방문포장 증정": { ja: "ドミノ・ピザ 2次テイクアウト特典", en: "Domino's Pizza takeout gift (2nd round)" },
  "할리스몰 오픈 기념 증정": { ja: "HOLLYSモール オープン特典", en: "HOLLYS Mall opening gift" },
  "그레인온 리센느 에디션": { ja: "GRAINON RESCENEエディション", en: "GRAINON RESCENE edition" },
  "REMINE 얼리버드 팬클럽": { ja: "REMINE 早期入会特典", en: "REMINE early-bird fanclub" },
  "안원잘부 다이어리": { ja: "안원잘부 ダイアリー", en: "안원잘부 diary" },
  "안원잘부 의류·잡화": { ja: "안원잘부 衣類・雑貨", en: "안원잘부 apparel & goods" },
  "CU 리센느빵 1탄": { ja: "CU RESCENEパン 第1弾", en: "CU RESCENE Bread vol.1" },
  "CU 리센느빵 2탄": { ja: "CU RESCENEパン 第2弾", en: "CU RESCENE Bread vol.2" },
  "CU 원이 도시락": { ja: "CU ウォニ弁当", en: "CU Wonee lunch box" },
  "나랑드사이다 리센느 에디션": { ja: "ナランドサイダー RESCENEエディション", en: "Narangd Cider RESCENE edition" },
  "할리스 리센느 세트 증정": { ja: "HOLLYS RESCENEセット特典", en: "HOLLYS RESCENE set gift" },
  "도미노피자 방문포장 증정": { ja: "ドミノ・ピザ テイクアウト特典", en: "Domino's Pizza takeout gift" },
  "MLB 미야옹비니 증정": { ja: "MLB ミヤオンビーニー特典", en: "MLB 'Miyaong' beanie gift" },
};

/** 긴 말부터 바꿈 ("단체 투명 포토카드" 가 "포토카드" 보다 먼저) */
const CARD_WORDS: [string, Record<"ja" | "en", string>][] = [
  ["미공개 포토카드", { ja: "未公開トレカ", en: "Unreleased photocard" }],
  ["인쇄 사인 포토카드", { ja: "印刷サイントレカ", en: "Printed-signature photocard" }],
  ["친필 사인 포토카드", { ja: "直筆サイントレカ", en: "Handwritten-signature photocard" }],
  ["오픈 기념 100명 추첨", { ja: "オープン記念100名抽選", en: "opening 100-person draw" }],
  ["등급", { ja: "等級", en: " grade" }],
  ["예약 판매 특전", { ja: "予約販売特典", en: "Pre-order benefit" }],
  ["단체 영통 응모 특전", { ja: "グループビデオ通話 応募特典", en: "Group video-call entry gift" }],
  ["1:1 영통 응모 특전", { ja: "1:1ビデオ通話 応募特典", en: "1:1 video-call entry gift" }],
  ["대면 응모 특전", { ja: "対面 応募特典", en: "In-person entry gift" }],
  ["영통 응모 특전", { ja: "ビデオ通話 応募特典", en: "Video-call entry gift" }],
  ["응모 특전", { ja: "応募特典", en: "Entry gift" }],
  ["메이크스타 대면 특전", { ja: "MAKESTAR 対面特典", en: "MAKESTAR in-person benefit" }],
  ["메이크스타 영통 특전", { ja: "MAKESTAR ビデオ通話特典", en: "MAKESTAR video-call benefit" }],
  ["메이크스타 예약 특전", { ja: "MAKESTAR 予約特典", en: "MAKESTAR pre-order benefit" }],
  ["단체 투명 포토카드", { ja: "グループ クリアトレカ", en: "Group clear photocard" }],
  ["스페셜 투명 포토카드", { ja: "スペシャル クリアトレカ", en: "Special clear photocard" }],
  ["2차 방문포장 증정 포토카드", { ja: "2次テイクアウト特典トレカ", en: "Takeout gift photocard (2nd round)" }],
  ["방문포장 증정 포토카드", { ja: "テイクアウト特典トレカ", en: "Takeout gift photocard" }],
  ["세트 증정 포토카드", { ja: "セット特典トレカ", en: "Set gift photocard" }],
  ["도시락 포토카드", { ja: "弁当トレカ", en: "Lunch box photocard" }],
  ["에디션 포토카드", { ja: "エディショントレカ", en: "Edition photocard" }],
  ["홀로그램 스페셜 카드", { ja: "ホログラム スペシャルカード", en: "Hologram special card" }],
  ["투명 포토카드", { ja: "クリアトレカ", en: "Clear photocard" }],
  ["화보 포토카드", { ja: "グラビアトレカ", en: "Photoshoot photocard" }],
  ["양면 포토카드", { ja: "両面トレカ", en: "Double-sided photocard" }],
  ["셀카 포토카드", { ja: "セルカトレカ", en: "Selfie photocard" }],
  ["콘셉트 포토카드", { ja: "コンセプトトレカ", en: "Concept photocard" }],
  ["유닛 포토카드", { ja: "ユニットトレカ", en: "Unit photocard" }],
  ["하트 시향지", { ja: "ハート型ムエット", en: "Heart scent blotter" }],
  ["포토북", { ja: "フォトブック", en: "Photobook" }],
  ["립밤", { ja: "リップバーム", en: "Lip balm" }],
  ["포토카드", { ja: "トレカ", en: "Photocard" }],
];

type L = "ko" | "ja" | "en";

export const sourceName = (source: string, locale: L) => (locale === "ko" ? source : (SOURCE_NAMES[source]?.[locale] ?? source));
export const setName = (album: string, locale: L) => (locale === "ko" ? album : (SET_NAMES[album]?.[locale] ?? album));

export function cardLabel(label: string, locale: L) {
  if (locale === "ko") return label;
  let s = label;
  for (const [ko, t] of CARD_WORDS) s = s.replaceAll(ko, t[locale]);
  return s;
}

/** 세트 설명 (언어별) */
export function setInfo(album: string, locale: L): { how: string; note?: string } | undefined {
  const set = pokedexSets[album];
  if (!set) return undefined;
  return locale === "ko" ? set : (set.i18n?.[locale] ?? set);
}

