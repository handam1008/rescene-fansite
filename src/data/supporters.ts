/**
 * 사이트를 소개해 준 채널 (넓은 PC 화면 왼쪽 사이드바 "고마운 분들").
 * 실제로 소개 글·링크를 올려준 곳만 넣어요. 위에 있을수록 먼저 소개해 준 곳
 * url 이 없는 항목(채널 없이 후원만 한 회원)은 사이드바에는 안 나오고 💎 후원자 칭호만 붙어요.
 */
export const supporters: { name: string; url?: string; userId?: string }[] = [
  // 2026-10-30 유튜브 커뮤니티 글
  { name: "리센느도감", url: "https://www.youtube.com/@rescene_dex" },
  // 2026-10-31 유튜브 커뮤니티 글
  { name: "햇살메이", url: "https://www.youtube.com/channel/UCygkMhHKRwT7xdauWIsTq9A" },
  // 2026-10-31 영상 설명란·고정 댓글 소개 약속 (메일)
  { name: "까엉이", url: "https://www.youtube.com/channel/UCbpiJk2RgrBopiikvDlkN1g" },
  // 2026-11-01 소개 영상 요청 (메일, @리센느썰툰)
  { name: "썰센느", url: "https://www.youtube.com/channel/UCswgsqlk2Ou4aW7WTIF-loQ" },
  // 2026-11-02 유튜브 커뮤니티 글
  { name: "리센느 로그", url: "https://www.youtube.com/@RESCENE_log" },
  // 2026-11-03 쇼츠 댓글로 링크 (메일)
  { name: "리센느닷없이", url: "https://www.youtube.com/@RESCENE_fan2026" },
  // 2026-11-03
  { name: "리브한입", url: "https://www.youtube.com/@LivBite-RESCENE" },
  // 2026-11-08 사이트 소개 및 운영 후원 (공개 이름: 산기거)
  { name: "산기거", url: "https://www.youtube.com/@2003ccccccccccc/shorts", userId: "ac2619ec-0a59-4063-8ede-3632c1910816" },
  // 2026-11-11 운영 후원 (회원 enochko, 채널 없음 → 칭호만)
  { name: "enochko", userId: "04a79a61-4860-4439-8564-4b594e426c9e" },
];
