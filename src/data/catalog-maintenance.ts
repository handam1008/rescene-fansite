import type { CatalogCard } from "@/types";

export type CatalogAddition = Pick<CatalogCard, "source" | "album" | "member" | "label" | "sort" | "source_url"> & { id?: number };

// 0004 초기 목록의 ID와 생존한 146개 항목을 대조하여 확인한 삭제 항목.
// 사진·제공자·회원 인증 기록은 이 목록으로 복구할 수 없습니다.
export const recoveredCatalogCards: CatalogAddition[] = [
  { id: 77, member: "liv", label: "Limited · 포토카드 #1", sort: 11 },
  { id: 79, member: "may", label: "Limited · 포토카드 #1", sort: 13 },
  { id: 91, member: "woni", label: "QR · 셀카 포토카드 #1", sort: 25 },
  { id: 92, member: "liv", label: "QR · 셀카 포토카드 #1", sort: 26 },
  { id: 93, member: "minami", label: "QR · 셀카 포토카드 #1", sort: 27 },
  { id: 96, member: "woni", label: "QR · 셀카 포토카드 #2", sort: 30 },
  { id: 97, member: "liv", label: "QR · 셀카 포토카드 #2", sort: 31 },
  { id: 101, member: "woni", label: "QR · 셀카 포토카드 #3", sort: 35 },
  { id: 102, member: "liv", label: "QR · 셀카 포토카드 #3", sort: 36 },
].map((card) => ({ ...card, source: "앨범", album: "PULSE", source_url: "https://www.kpoptown.com/brand/147-rescene" }));

/** 공식 근거가 확인된 추가 카드. 기존 카드/이미지는 덮어쓰지 않습니다. */
const verifiedMembers = ["woni", "liv", "minami", "may", "zena"] as const;

// 공식 공지·구성표에서 멤버별 구성을 확인한 5장 단위 목록입니다.
const verifiedMemberSets: Omit<CatalogAddition, "member">[] = [
  // 포토북은 Ver.1·Ver.2 각각 10종(멤버별 2장), 총 20종. 기존 #1·#2의 ID·사진은 유지.
  // 기존 포토북 sort 0~9 다음, PLVE sort 10~19 앞에 표시하며 #번호는 도감 구분용.
  { source: "앨범", album: "SCENEDROME", label: "포토북 · 포토카드 #3", sort: 9, source_url: "https://www.makestar.com/product/1616" },
  { source: "앨범", album: "SCENEDROME", label: "포토북 · 포토카드 #4", sort: 9, source_url: "https://www.makestar.com/product/1616" },
  {"source": "할리스", "album": "할리스몰 오픈 기념 증정", "label": "할리스몰 구매 특전 포토카드", "sort": 0, "source_url": "https://hollysmall.co.kr/photocard"},
  {"source": "그레인온", "album": "그레인온 리센느 에디션", "label": "네이버 구매 특전 포토카드 1", "sort": 0, "source_url": "https://www.instagram.com/p/Dd7rdvADzNe/"},
  {"source": "그레인온", "album": "그레인온 리센느 에디션", "label": "네이버 구매 특전 포토카드 2", "sort": 5, "source_url": "https://www.instagram.com/p/Dd7rdvADzNe/"},
  {"source": "그레인온", "album": "그레인온 리센느 에디션", "label": "카카오 구매 특전 포토카드 1", "sort": 10, "source_url": "https://www.instagram.com/p/Dd7rdvADzNe/"},
  {"source": "그레인온", "album": "그레인온 리센느 에디션", "label": "카카오 구매 특전 포토카드 2", "sort": 15, "source_url": "https://www.instagram.com/p/Dd7rdvADzNe/"},
  {"source": "앨범", "album": "PULSE", "label": "Guardian · 포토카드", "sort": 50, "source_url": "https://www.yes24.com/product/goods/199251572"},
  {"source": "앨범", "album": "PULSE", "label": "YES24 · 미공개 셀피 포토카드", "sort": 100, "source_url": "https://www.yes24.com/product/goods/198002369"},
  {"source": "앨범", "album": "PULSE", "label": "YES24 · 추첨 친필 사인 포토카드", "sort": 105, "source_url": "https://www.yes24.com/product/goods/198002369"},
  {"source": "앨범", "album": "PULSE", "label": "YES24 Guardian · 미공개 셀피 포토카드", "sort": 110, "source_url": "https://www.yes24.com/product/goods/199251572"},
  {"source": "앨범", "album": "PULSE", "label": "메이크스타 예약 특전 · 털실냥이 Ver.", "sort": 120, "source_url": "https://www.makestar.com/product/21195"},
  {"source": "앨범", "album": "PULSE", "label": "메이크스타 대면 특전 · MZ사원 Ver.", "sort": 125, "source_url": "https://www.makestar.com/product/21307"},
  {"source": "앨범", "album": "PULSE", "label": "메이크스타 영통 특전 · 강아지 Ver.", "sort": 130, "source_url": "https://www.makestar.com/product/21307"},
  {"source": "앨범", "album": "Dearest", "label": "메이크스타 2025.09.05 당첨자 · 낙서 폴라로이드형 파티쉐 Ver.", "sort": 200, "source_url": "https://www.makestar.com/product/12275"},
  {"source": "앨범", "album": "lip bomb", "label": "메이크스타 2025.12.19 영통 · 동물 잠옷 양면 Ver.", "sort": 205, "source_url": "https://www.makestar.com/product/14637"},
  {"source": "앨범", "album": "lip bomb", "label": "메이크스타 2026.02.27 영통 · 타로 Ver.", "sort": 210, "source_url": "https://www.makestar.com/product/15484"},
  {"source": "팬클럽", "album": "REMINE 얼리버드 팬클럽", "label": "얼리버드 멤버십 포토카드", "sort": 215, "source_url": "https://artist.mnetplus.world/main/stg/rescene-official/contents/67fc67ab205cc42cacb7f636"},
  {"source": "앨범", "album": "Glow Up", "label": "메이크스타 2025.02.15 영통 · 감기조심 Ver.", "sort": 220, "source_url": "https://www.makestar.com/product/8876"},
  {"source": "앨범", "album": "Glow Up", "label": "메이크스타 2025.03.08 영통 · 화관 Ver.", "sort": 225, "source_url": "https://www.makestar.com/product/9040"},
  {"source": "앨범", "album": "Glow Up", "label": "메이크스타 2025.03.29 영통 · 토끼담요 Ver.", "sort": 230, "source_url": "https://www.makestar.com/product/9459"},
  {"source": "앨범", "album": "Dearest", "label": "메이크스타 2025.07.13 영통 · 메시지 B Ver.", "sort": 235, "source_url": "https://www.makestar.com/product/11172"},
  {"source": "앨범", "album": "Dearest", "label": "메이크스타 2025.11.21 영통 · 캐릭터 스티커 Ver.", "sort": 240, "source_url": "https://www.makestar.com/product/14092"},
  {"source": "앨범", "album": "lip bomb", "label": "메이크스타 2026.01.10 영통 · 펫캠 Ver.", "sort": 245, "source_url": "https://www.makestar.com/product/14813"},
  {"source": "앨범", "album": "lip bomb", "label": "메이크스타 2026.03.15 영통 · 카우걸 Ver.", "sort": 250, "source_url": "https://www.makestar.com/product/15809"},
];

export const verifiedCatalogCards: CatalogAddition[] = verifiedMemberSets.flatMap((set) =>
  verifiedMembers.map((member, index) => ({ ...set, member, sort: set.sort + index })));

export const catalogMaintenanceCards: CatalogAddition[] = [...recoveredCatalogCards,
  // 2026-11-06 사용자 요청: 잘못 등록된 2탄 이미지는 되살리지 않고 1탄의 빈 항목만 복원.
  { id: 121, source: "CU 콜라보", album: "CU 리센느빵 1탄", member: "woni", label: "투명 포토카드 #3", sort: 10,
    source_url: "https://zdnet.co.kr/view/?no=20260915091011" },
  ...verifiedCatalogCards];

export function missingCatalogCards(catalog: Pick<CatalogCard, "source" | "album" | "member" | "label">[]) {
  return catalogMaintenanceCards.filter((card) => !catalog.some((existing) =>
    (existing.source || "앨범") === (card.source || "앨범") && existing.album === card.album &&
    existing.member === card.member && existing.label === card.label));
}
