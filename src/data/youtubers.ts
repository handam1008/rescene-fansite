/**
 * 🎬 유튜버 칭호를 받을 회원. 리센느 관련 유튜브 채널 운영자가 회원가입 후 닉네임을 메일로 보내 주면 추가해요.
 * userId(회원 ID)로만 부여하므로 닉네임을 바꿔도 칭호는 그대로예요.
 * 2026-11-15 안내 메일 발송 (가입 후 닉네임 답장 → 칭호)
 */
export const youtubers: { name: string; userId: string; url?: string }[] = [
  // { name: "채널 이름", userId: "회원 UUID", url: "https://www.youtube.com/@..." },
  // 2026-11-15 메일 답장 (우이, 닉네임 이토미나미)
  { name: "우이", userId: "691874aa-053f-4f10-8140-eb1bb76c640f" },
  // 2026-11-16 메일 답장 (까엉이, 닉네임 신라까엉이)
  { name: "까엉이", userId: "1f957853-4716-4838-a63f-e935abd3ff4c", url: "https://www.youtube.com/channel/UCbpiJk2RgrBopiikvDlkN1g" },
];
