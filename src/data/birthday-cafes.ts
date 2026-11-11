/**
 * 멤버 생일카페 목록 (/cafes). 팬이 여는 비공식 이벤트라 날짜·시간은 각 카페 공지를 따르세요.
 * 2026 제나(11/27)·미나미(11/29): 리마인 팬페이지(remine.ing/cafe) 정리 기준, 2026-11-11 확인.
 * end 가 지난 카페는 자동으로 숨겨짐. mapQuery 는 지도 검색어(도로명 주소 + 카페 이름).
 * hours 는 3개 국어 화면에 그대로 나오니 숫자·날짜로만 적기 (예: "11/28 12:00–19:00").
 */
export type BirthdayCafe = {
  id: string;
  members: ("zena" | "minami" | "woni" | "liv" | "may")[];
  title: string;
  place: string;
  address: string;
  mapQuery: string;
  /** "YYYY-MM-DD" (한국 날짜) */
  start: string;
  end: string;
  hours?: string;
};

export const birthdayCafes: BirthdayCafe[] = [
  { id: "2026-zm-garden", members: ["zena", "minami"], title: "Garden of Princesses", place: "베란다", address: "부산 중구 남포길 37-2 2층", mapQuery: "부산 중구 남포길 37-2 베란다", start: "2026-11-21", end: "2026-11-27", hours: "12:00–20:00 (11/21·22 11:00–19:00)" },
  { id: "2026-zm-tone", members: ["zena", "minami"], title: "お姫様 제나미는 못말려!", place: "카페 톤앤매너", address: "서울 마포구 와우산로29가길 13 2층", mapQuery: "서울 마포구 와우산로29가길 13 톤앤매너", start: "2026-11-25", end: "2026-11-27", hours: "12:00–20:00" },
  { id: "2026-zm-mongle", members: ["zena", "minami"], title: "도플갱어즈의 사랑스러운 생일소동", place: "카페 몽글", address: "서울 마포구 와우산로29라길 21 2층", mapQuery: "서울 마포구 와우산로29라길 21 카페 몽글", start: "2026-11-26", end: "2026-11-29" },
  { id: "2026-z-megalounge", members: ["zena"], title: "Princess Diary", place: "카페 메가라운지", address: "서울 강남구 선릉로127길 11 1층", mapQuery: "서울 강남구 선릉로127길 11 메가라운지", start: "2026-11-26", end: "2026-11-27", hours: "11/26 11:00–19:00 · 11/27 09:00–19:00" },
  { id: "2026-zm-lalae", members: ["zena", "minami"], title: "제나미 관측 일지", place: "카페라래", address: "서울 마포구 와우산로29마길 7 1층 102호 (홍대입구역 7번 출구)", mapQuery: "서울 마포구 와우산로29마길 7 카페라래", start: "2026-11-27", end: "2026-11-29", hours: "11:00–19:00" },
  { id: "2026-zm-heartclip", members: ["zena", "minami"], title: "どっちが好き？", place: "하트클립", address: "서울 마포구 와우산로 161 성경빌딩 2층 203호", mapQuery: "서울 마포구 와우산로 161 하트클립", start: "2026-11-27", end: "2026-11-29" },
  { id: "2026-z-isang", members: ["zena"], title: "Blooming in your Season", place: "카페 이상현상", address: "서울 마포구 와우산로35길 9-7 지하1층", mapQuery: "서울 마포구 와우산로35길 9-7 이상현상", start: "2026-11-27", end: "2026-11-27", hours: "11:00–19:00" },
  { id: "2026-m-melang", members: ["minami"], title: "월간 미남이시네요", place: "카페 멜랑", address: "서울 마포구 와우산로29라길 11 지층 (핑크문)", mapQuery: "서울 마포구 와우산로29라길 11 카페 멜랑", start: "2026-11-27", end: "2026-11-29", hours: "11:30–18:30" },
  { id: "2026-m-deluna", members: ["minami"], title: "DEAR, TWENTY", place: "델루나 카페&갤러리", address: "서울 마포구 와우산로21길 26 3층", mapQuery: "서울 마포구 와우산로21길 26 델루나", start: "2026-11-27", end: "2026-11-29", hours: "11/27·28 11:00–19:00 · 11/29 11:00–18:00" },
  { id: "2026-m-syndrome", members: ["minami"], title: "미나미 러버스클럽", place: "신드롬", address: "서울 마포구 와우산로29길 19 2층", mapQuery: "서울 마포구 와우산로29길 19 신드롬", start: "2026-11-27", end: "2026-11-29", hours: "12:00–18:00" },
  { id: "2026-m-como", members: ["minami"], title: "갸루와 물범", place: "카페 꼬모", address: "서울 마포구 와우산로21길 31-12 1층", mapQuery: "서울 마포구 와우산로21길 31-12 카페 꼬모", start: "2026-11-28", end: "2026-11-29", hours: "13:00–19:00" },
  { id: "2026-m-melange", members: ["minami"], title: "내친구냠밍뿌", place: "멜랑쥬", address: "서울 마포구 와우산로27길 14 102호", mapQuery: "서울 마포구 와우산로27길 14 멜랑쥬", start: "2026-11-28", end: "2026-11-29", hours: "12:00–18:00" },
  { id: "2026-m-readme", members: ["minami"], title: "My Heart, Tethered to You", place: "리드미 카페", address: "서울 마포구 월드컵북로6길 83 1층", mapQuery: "서울 마포구 월드컵북로6길 83 리드미", start: "2026-11-28", end: "2026-11-29", hours: "11/28 12:00–19:00 · 11/29 12:00–18:00" },
  { id: "2026-m-ahi", members: ["minami"], title: "빛의 소원", place: "카페 아히", address: "서울 마포구 잔다리로 30-26 1층 101호", mapQuery: "서울 마포구 잔다리로 30-26 카페 아히", start: "2026-11-28", end: "2026-11-29", hours: "12:00–18:00" },
];

/** 지도 앱 검색 주소 (해외 팬은 구글 지도) */
export function mapLinks(query: string) {
  const q = encodeURIComponent(query);
  return {
    naver: `https://map.naver.com/p/search/${q}`,
    kakao: `https://map.kakao.com/?q=${q}`,
    google: `https://www.google.com/maps/search/?api=1&query=${q}`,
  };
}

/** 아직 끝나지 않은 카페만, 시작일 순 */
export function upcomingCafes(now: Date = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
  return birthdayCafes.filter((c) => c.end >= today).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}
