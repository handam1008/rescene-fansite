/**
 * 멤버 생일 롤링페이퍼 (/birthday/{slug}, 0057 SQL).
 * closes 는 DB 함수 write_birthday_message 안의 마감과 똑같이 맞춰야 함 (DB 가 진짜 마감, 여기는 화면 표시용).
 * 마감이 지나도 페이지는 남아서 모인 쪽지를 계속 볼 수 있음.
 */
export type BirthdayPaper = {
  slug: "zena" | "minami";
  year: number;
  /** 생일 (한국 날짜) */
  birthday: string;
  closes: string;
};

export const birthdayPapers: BirthdayPaper[] = [
  { slug: "zena", year: 2026, birthday: "2026-11-27", closes: "2026-12-01T00:00:00+09:00" },
  { slug: "minami", year: 2026, birthday: "2026-11-29", closes: "2026-12-03T00:00:00+09:00" },
];

export const getBirthdayPaper = (slug: string) => birthdayPapers.find((p) => p.slug === slug);

/** 쪽지 색 (0~5). 글자는 늘 어두운 색이라 다크 모드에서도 그대로 */
export const NOTE_COLORS = ["#ffe3ef", "#efe5ff", "#fff1c9", "#dff5ea", "#dcefff", "#ffe2d1"] as const;
export const STICKERS = ["🎂", "🎉", "💜", "🌸", "⭐", "🐰", "🍓", "🎁"] as const;
