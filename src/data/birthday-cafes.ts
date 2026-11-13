/**
 * 멤버 생일카페 목록 (/cafes). 팬이 여는 비공식 이벤트라 날짜·시간은 각 카페 공지를 따르세요.
 * 2026 제나(11/27)·미나미(11/29): 리마인 팬페이지(remine.ing/cafe) 정리 기준, 2026-11-13 확인.
 * end 가 지난 카페는 자동으로 숨겨짐. mapQuery 는 지도 검색어(도로명 주소 + 카페 이름).
 * hours 는 3개 국어 화면에 그대로 나오니 숫자·날짜로만 적기 (예: "11/28 12:00–19:00").
 */
export type BirthdayCafe = {
  id: string;
  members: ("zena" | "minami" | "woni" | "liv" | "may")[];
  /** 주최자 X(트위터) 아이디 (@ 없이). 제목을 누르면 주최자 X로 감 */
  host?: string;
  title: string;
  place: string;
  address: string;
  mapQuery: string;
  /** 위도·경도 (가까운 순 정렬용, 주소를 OpenStreetMap 으로 찾은 값) */
  lat: number;
  lng: number;
  /** "YYYY-MM-DD" (한국 날짜) */
  start: string;
  end: string;
  hours?: string;
};

export const birthdayCafes: BirthdayCafe[] = [
  { id: "2026-zm-garden", members: ["zena", "minami"], host: "bbn3xo", title: "Garden of Princesses", place: "베란다", address: "부산 중구 남포길 37-2 2층", mapQuery: "부산 중구 남포길 37-2 베란다", lat: 35.098353, lng: 129.0329344, start: "2026-11-21", end: "2026-11-27", hours: "12:00–20:00 (11/21·22 11:00–19:00)" },
  { id: "2026-zm-tone", members: ["zena", "minami"], host: "ebcgco", title: "お姫様 제나미는 못말려!", place: "카페 톤앤매너", address: "서울 마포구 와우산로29가길 13 2층", mapQuery: "서울 마포구 와우산로29가길 13 톤앤매너", lat: 37.5543421, lng: 126.9288128, start: "2026-11-25", end: "2026-11-27", hours: "12:00–20:00" },
  { id: "2026-zm-mongle", members: ["zena", "minami"], host: "5Angel_Forever", title: "도플갱어즈의 사랑스러운 생일소동", place: "카페 몽글", address: "서울 마포구 와우산로29라길 21 2층", mapQuery: "서울 마포구 와우산로29라길 21 카페 몽글", lat: 37.5548764, lng: 126.9268956, start: "2026-11-26", end: "2026-11-29" },
  { id: "2026-z-megalounge", members: ["zena"], host: "verse_zn08", title: "Princess Diary", place: "카페 메가라운지", address: "서울 강남구 선릉로127길 11 1층", mapQuery: "서울 강남구 선릉로127길 11 메가라운지", lat: 37.5152919, lng: 127.0409488, start: "2026-11-26", end: "2026-11-27", hours: "11/26 11:00–19:00 · 11/27 09:00–19:00" },
  { id: "2026-zm-lalae", members: ["zena", "minami"], host: "remineooo5", title: "제나미 관측 일지", place: "카페라래", address: "서울 마포구 와우산로29마길 7 1층 102호 (홍대입구역 7번 출구)", mapQuery: "서울 마포구 와우산로29마길 7 카페라래", lat: 37.5556369, lng: 126.926763, start: "2026-11-27", end: "2026-11-29", hours: "11:00–19:00" },
  { id: "2026-zm-hightown", members: ["zena", "minami"], host: "zenami_diary", title: "제나미의 비밀일기", place: "하이타운서울", address: "서울 마포구 와우산로29다길 10 지하1층 101호", mapQuery: "서울 마포구 와우산로29다길 10 하이타운서울", lat: 37.5551217, lng: 126.9276598, start: "2026-11-27", end: "2026-11-29", hours: "12:00–18:00" },
  { id: "2026-zm-heartclip", members: ["zena", "minami"], host: "073znm", title: "どっちが好き？", place: "하트클립", address: "서울 마포구 와우산로 161 성경빌딩 2층 203호", mapQuery: "서울 마포구 와우산로 161 하트클립", lat: 37.5553676, lng: 126.9303865, start: "2026-11-27", end: "2026-11-29" },
  { id: "2026-z-isang", members: ["zena"], host: "zena_season1127", title: "Blooming in your Season", place: "카페 이상현상", address: "서울 마포구 와우산로35길 9-7 지하1층", mapQuery: "서울 마포구 와우산로35길 9-7 이상현상", lat: 37.5562142, lng: 126.9290302, start: "2026-11-27", end: "2026-11-27", hours: "11:00–19:00" },
  { id: "2026-m-melang", members: ["minami"], host: "_mimi1129", title: "월간 미남이시네요", place: "카페 멜랑", address: "서울 마포구 와우산로29라길 11 지층 (핑크문)", mapQuery: "서울 마포구 와우산로29라길 11 카페 멜랑", lat: 37.5551954, lng: 126.9271419, start: "2026-11-27", end: "2026-11-29", hours: "11:30–18:30" },
  { id: "2026-m-deluna", members: ["minami"], host: "SCENE_373", title: "DEAR, TWENTY", place: "델루나 카페&갤러리", address: "서울 마포구 와우산로21길 26 3층", mapQuery: "서울 마포구 와우산로21길 26 델루나", lat: 37.5524401, lng: 126.9225378, start: "2026-11-27", end: "2026-11-29", hours: "11/27·28 11:00–19:00 · 11/29 11:00–18:00" },
  { id: "2026-m-syndrome", members: ["minami"], host: "prvf1c", title: "미나미 러버스클럽", place: "신드롬", address: "서울 마포구 와우산로29길 19 2층", mapQuery: "서울 마포구 와우산로29길 19 신드롬", lat: 37.5549404, lng: 126.9287329, start: "2026-11-27", end: "2026-11-29", hours: "12:00–18:00" },
  { id: "2026-m-como", members: ["minami"], host: "BlueHour_1129", title: "갸루와 물범", place: "카페 꼬모", address: "서울 마포구 와우산로21길 31-12 1층", mapQuery: "서울 마포구 와우산로21길 31-12 카페 꼬모", lat: 37.5519557, lng: 126.9218264, start: "2026-11-28", end: "2026-11-29", hours: "13:00–19:00" },
  { id: "2026-m-melange", members: ["minami"], host: "333clover_", title: "내친구냠밍뿌", place: "멜랑쥬", address: "서울 마포구 와우산로27길 14 102호", mapQuery: "서울 마포구 와우산로27길 14 멜랑쥬", lat: 37.5541423, lng: 126.9275842, start: "2026-11-28", end: "2026-11-29", hours: "12:00–18:00" },
  { id: "2026-m-readme", members: ["minami"], host: "SNixx_y", title: "My Heart, Tethered to You", place: "리드미 카페", address: "서울 마포구 월드컵북로6길 83 1층", mapQuery: "서울 마포구 월드컵북로6길 83 리드미", lat: 37.5599648, lng: 126.9230368, start: "2026-11-28", end: "2026-11-29", hours: "11/28 12:00–19:00 · 11/29 12:00–18:00" },
  { id: "2026-m-ahi", members: ["minami"], host: "luckmiy", title: "빛의 소원", place: "카페 아히", address: "서울 마포구 잔다리로 30-26 1층 101호", mapQuery: "서울 마포구 잔다리로 30-26 카페 아히", lat: 37.5517377, lng: 126.920097, start: "2026-11-28", end: "2026-11-29", hours: "12:00–18:00" },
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

/**
 * "가까운 순" 기준으로 고를 수 있는 곳 (해외 팬이 많이 묵는 곳·큰 역). 좌표는 역·동네 중심 근처의 대략값
 */
export const cafeSpots: { id: string; lat: number; lng: number; name: Record<"ko" | "ja" | "en", string> }[] = [
  { id: "myeongdong", lat: 37.5636, lng: 126.9834, name: { ko: "명동", ja: "明洞", en: "Myeongdong" } },
  { id: "hongdae", lat: 37.5572, lng: 126.9245, name: { ko: "홍대입구역", ja: "弘大入口駅", en: "Hongik Univ. Station" } },
  { id: "seoul-station", lat: 37.5547, lng: 126.9707, name: { ko: "서울역", ja: "ソウル駅", en: "Seoul Station" } },
  { id: "gangnam", lat: 37.4979, lng: 127.0276, name: { ko: "강남역", ja: "江南駅", en: "Gangnam Station" } },
  { id: "dongdaemun", lat: 37.5714, lng: 127.0095, name: { ko: "동대문", ja: "東大門", en: "Dongdaemun" } },
  { id: "jamsil", lat: 37.5133, lng: 127.1, name: { ko: "잠실역", ja: "蚕室駅", en: "Jamsil Station" } },
  { id: "incheon-airport", lat: 37.4602, lng: 126.4407, name: { ko: "인천공항", ja: "仁川空港", en: "Incheon Airport" } },
  { id: "busan-station", lat: 35.1151, lng: 129.0422, name: { ko: "부산역", ja: "釜山駅", en: "Busan Station" } },
];

/** 두 좌표 사이 거리(km, 직선) */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
