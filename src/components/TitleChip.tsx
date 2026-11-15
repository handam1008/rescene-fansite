import type { ReactNode } from "react";

/**
 * 닉네임 옆 칭호 한 칸. 단계가 높을수록 색·장식이 화려해져요 (아이콘 → 그라데이션 → 금속 빛 → 반짝임).
 * 운영자(AdminBadge)·후원자(SupporterBadge)는 따로 있고, 여기는 레벨·포카 수집·도감 기여·퀴즈·유튜버 칭호.
 * variant 는 TitleBadges 가 정해 줌. 움직임을 줄이도록 설정한 기기에서는 반짝임을 끔
 */
export type ChipVariant =
  | "lv1" | "lv2" | "lv3" | "lv4" | "lv5" | "lv6" | "lv7"
  | "pc1" | "pc2" | "pc3" | "pc4" | "pc5"
  | "ct0" | "ct10" | "ct3" | "ct1"
  | "qfame" | "qw1" | "qw2" | "qw3"
  | "yt";

/** 포카 수집 칭호(titles.min) → 배지 단계 */
export const pcVariant = (min: number): ChipVariant => (min >= 50 ? "pc5" : min >= 30 ? "pc4" : min >= 15 ? "pc3" : min >= 5 ? "pc2" : "pc1");
/** 도감 기여 순위 → 배지 단계 */
export const ctVariant = (rank: number | null | undefined): ChipVariant =>
  rank && rank <= 1 ? "ct1" : rank && rank <= 3 ? "ct3" : rank && rank <= 10 ? "ct10" : "ct0";

type Icon = "leaf" | "leaf2" | "heart" | "star" | "flame" | "crown" | "gem" | "card" | "cards" | "hall" | "medal1" | "medal2" | "medal3" | "flag" | "play";

const ICONS: Record<Icon, ReactNode> = {
  leaf: <path d="M2 10C2 4.5 5 2 10 2c0 5.5-2.2 8.5-8 8z" fill="currentColor" />,
  leaf2: (
    <>
      <path d="M1 10C1 5.5 3.5 3.5 7 3.5c0 4-1.8 6.5-6 6.5z" fill="currentColor" />
      <path d="M5.5 7C5.5 3.8 7.4 2 10.6 2c0 3.4-1.6 5.4-5.1 5z" fill="currentColor" opacity="0.7" />
    </>
  ),
  heart: <path d="M6 10.5S1 7.3 1 4.2A2.7 2.7 0 0 1 6 3a2.7 2.7 0 0 1 5 1.2c0 3.100-5 6.300-5 6.300z" fill="currentColor" />,
  star: <polygon points="6,0.8 7.5,4.3 11.3,4.6 8.4,7.1 9.300,10.800 6,8.800 2.700,10.800 3.600,7.100 0.700,4.600 4.500,4.300" fill="currentColor" />,
  flame: <path d="M6.200 0.800c.8 2 3.300 3.200 3.300 6.200a3.500 3.500 0 0 1-7 0c0-1.300.6-2.300 1.400-3 .1 1 .6 1.600 1.100 1.800.4-1.700.2-3.500 1.200-5z" fill="currentColor" />,
  crown: <path d="M0.800 9.500V3.500l3 2.500L6 1.800 8.200 6l3-2.500v6z" fill="currentColor" />,
  gem: (
    <>
      <polygon points="2.500,1.500 9.500,1.500 11.500,4.500 6,11 0.500,4.500" fill="#ffffff" />
      <polygon points="2.500,1.500 6,1.500 4.500,4.500 0.500,4.500" fill="#bfe9ff" />
      <polygon points="6,1.500 9.500,1.500 11.500,4.500 7.500,4.500" fill="#e6d9ff" />
      <polygon points="4.500,4.500 7.500,4.500 6,11" fill="#d4c6ff" />
    </>
  ),
  card: (
    <>
      <rect x="2.500" y="0.800" width="7" height="10.400" rx="0.600" fill="currentColor" />
      <polygon points="6,3.200 6.800,5.100 8.700,5.300 7.200,6.500 7.700,8.400 6,7.300 4.300,8.400 4.800,6.500 3.300,5.300 5.200,5.100" fill="#ffffff" opacity="0.9" />
    </>
  ),
  cards: (
    <>
      <rect x="0.800" y="2.200" width="6.200" height="8.800" rx="0.600" fill="currentColor" opacity="0.55" transform="rotate(-10 3.900 6.600)" />
      <rect x="4.200" y="1" width="6.400" height="9.200" rx="0.600" fill="currentColor" />
      <polygon points="7.400,3.400 8.100,5 9.700,5.200 8.500,6.200 8.900,7.800 7.400,6.900 6,7.800 6.400,6.200 5.200,5.200 6.800,5" fill="#ffffff" opacity="0.9" />
    </>
  ),
  hall: (
    <>
      <polygon points="6,0.800 11.500,3.800 0.500,3.800" fill="currentColor" />
      <rect x="1.500" y="4.500" width="1.800" height="5" fill="currentColor" />
      <rect x="5.100" y="4.500" width="1.800" height="5" fill="currentColor" />
      <rect x="8.700" y="4.500" width="1.800" height="5" fill="currentColor" />
      <rect x="0.500" y="10" width="11" height="1.300" fill="currentColor" />
    </>
  ),
  medal1: (
    <>
      <circle cx="6" cy="6" r="5" fill="currentColor" />
      <text x="6" y="8.600" textAnchor="middle" fontSize="7.500" fontWeight="900" fill="#ffffff" opacity="0.95">1</text>
    </>
  ),
  medal2: (
    <>
      <circle cx="6" cy="6" r="5" fill="currentColor" />
      <text x="6" y="8.600" textAnchor="middle" fontSize="7.500" fontWeight="900" fill="#ffffff" opacity="0.95">2</text>
    </>
  ),
  medal3: (
    <>
      <circle cx="6" cy="6" r="5" fill="currentColor" />
      <text x="6" y="8.600" textAnchor="middle" fontSize="7.500" fontWeight="900" fill="#ffffff" opacity="0.95">3</text>
    </>
  ),
  flag: <path d="M2 11V1.200h1.200v.7L10 1.500 8.400 4l1.600 2.500-6.800.5V11z" fill="currentColor" />,
  play: (
    <>
      <rect x="0.500" y="2" width="11" height="8" rx="2.200" fill="currentColor" />
      <polygon points="4.800,4.200 8.200,6 4.800,7.800" fill="#ff3b3b" />
    </>
  ),
};

/** Tailwind 가 읽을 수 있게 클래스는 전부 글자 그대로 적어 둠 */
const STYLES: Record<ChipVariant, { box: string; icon: Icon; iconColor: string; shine?: boolean; sparkle?: boolean }> = {
  lv1: { box: "bg-[#e6f8f0] text-[#1f7a5c] shadow-[inset_0_0_0_1px_#a9e2cb]", icon: "leaf", iconColor: "text-[#3db88a]" },
  lv2: { box: "bg-gradient-to-r from-[#d2f3e5] to-[#c4ebd8] text-[#1a6b50] shadow-[inset_0_0_0_1px_#8fd8b8]", icon: "leaf2", iconColor: "text-[#2fa878]" },
  lv3: { box: "bg-[#f1ebff] text-[#6a55a8] shadow-[inset_0_0_0_1px_#cdbcf7]", icon: "heart", iconColor: "text-[#e46aa3]" },
  lv4: { box: "bg-gradient-to-r from-[#e6dcff] to-[#d3e9ff] text-[#52409a] shadow-[inset_0_0_0_1px_#a893e6]", icon: "star", iconColor: "text-[#f2b134]" },
  lv5: { box: "bg-gradient-to-r from-[#ff9a62] to-[#f0609f] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4),0_1px_5px_rgba(240,96,159,0.45)] [text-shadow:0_1px_1px_rgba(120,30,60,0.4)]", icon: "flame", iconColor: "text-[#fff1b8]" },
  lv6: { box: "bg-gradient-to-r from-[#4b3a8f] via-[#6d52c4] to-[#8d6ae0] text-[#ffe9a8] shadow-[inset_0_0_0_1px_#e8c660,0_1px_6px_rgba(90,60,190,0.55)] [text-shadow:0_1px_1px_rgba(20,10,60,0.6)]", icon: "crown", iconColor: "text-[#ffd75e]", shine: true },
  lv7: { box: "bg-gradient-to-r from-[#ffe08a] via-[#ffb6d3] to-[#b7a2ff] text-[#47286b] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.75),0_1px_7px_rgba(210,150,255,0.65)]", icon: "gem", iconColor: "", shine: true, sparkle: true },
  pc1: { box: "bg-[#e6f8f0] text-[#1f7a5c] shadow-[inset_0_0_0_1px_#a9e2cb]", icon: "card", iconColor: "text-[#3db88a]" },
  pc2: { box: "bg-[#e4f2ff] text-[#2b6a9c] shadow-[inset_0_0_0_1px_#a3d0f3]", icon: "card", iconColor: "text-[#4aa3e0]" },
  pc3: { box: "bg-[#f1ebff] text-[#6a55a8] shadow-[inset_0_0_0_1px_#cdbcf7]", icon: "card", iconColor: "text-[#9b84d9]" },
  pc4: { box: "bg-gradient-to-r from-[#9b7ae6] to-[#6a55a8] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35),0_1px_5px_rgba(106,85,168,0.45)] [text-shadow:0_1px_1px_rgba(30,15,80,0.4)]", icon: "cards", iconColor: "text-[#ffe9ff]" },
  pc5: { box: "bg-gradient-to-r from-[#8d6ae0] via-[#d77fd0] to-[#ff9cc0] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55),0_1px_7px_rgba(215,127,208,0.6)] [text-shadow:0_1px_1px_rgba(90,20,90,0.45)]", icon: "cards", iconColor: "text-white", shine: true, sparkle: true },
  ct0: { box: "bg-[#f1ebff] text-[#6a55a8] shadow-[inset_0_0_0_1px_#cdbcf7]", icon: "flag", iconColor: "text-[#9b84d9]" },
  ct10: { box: "bg-white text-[#6a55a8] shadow-[inset_0_0_0_1.5px_#9b84d9]", icon: "flag", iconColor: "text-[#6a55a8]" },
  ct3: { box: "bg-gradient-to-r from-[#8d6ae0] to-[#5fb4ec] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.45),0_1px_5px_rgba(110,130,230,0.5)] [text-shadow:0_1px_1px_rgba(30,30,110,0.45)]", icon: "flag", iconColor: "text-white" },
  ct1: { box: "bg-gradient-to-r from-[#ffe27a] via-[#f7c04a] to-[#ee9f3a] text-[#5a3600] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_1px_6px_rgba(238,159,58,0.6)]", icon: "crown", iconColor: "text-[#fff6d0]", shine: true, sparkle: true },
  qfame: { box: "bg-gradient-to-r from-[#f3b640] via-[#d58fa8] to-[#8d6ae0] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5),0_1px_6px_rgba(180,110,170,0.55)] [text-shadow:0_1px_1px_rgba(60,20,80,0.5)]", icon: "hall", iconColor: "text-white", shine: true },
  qw1: { box: "bg-gradient-to-r from-[#ffe27a] via-[#f7c04a] to-[#ee9f3a] text-[#5a3600] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_1px_6px_rgba(238,159,58,0.6)]", icon: "medal1", iconColor: "text-[#d9892a]", shine: true },
  qw2: { box: "bg-gradient-to-r from-[#f4f6fb] via-[#d3d9e4] to-[#b9c1d0] text-[#3d3558] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.85),0_1px_4px_rgba(120,130,160,0.4)]", icon: "medal2", iconColor: "text-[#8b95a8]" },
  yt: { box: "bg-gradient-to-r from-[#ff4a4a] to-[#e0245e] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4),0_1px_5px_rgba(224,36,94,0.45)] [text-shadow:0_1px_1px_rgba(110,10,30,0.4)]", icon: "play", iconColor: "text-white" },
  qw3: { box: "bg-gradient-to-r from-[#f8d2ae] via-[#e6a678] to-[#cf8250] text-[#4d2308] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6),0_1px_4px_rgba(180,110,60,0.4)]", icon: "medal3", iconColor: "text-[#b86a36]" },
};

/** big: 출석 페이지처럼 칭호를 크게 보여줄 때 */
export default function TitleChip({ label, variant, title, big = false }: { label: string; variant: ChipVariant; title?: string; big?: boolean }) {
  const s = STYLES[variant];
  // 앞의 이모지는 아이콘이 대신하므로 뗌
  const text = label.replace(/^\p{Extended_Pictographic}️?\s*/u, "");
  return (
    <span
      title={title ?? label}
      className={`relative inline-flex shrink-0 items-center overflow-hidden font-extrabold tracking-tight whitespace-nowrap ${big ? "gap-1 px-2 py-0.5 text-xs leading-5" : "gap-0.5 px-1.5 text-[10px] leading-4"} ${s.box}`}
    >
      <svg aria-hidden viewBox="0 0 12 12" className={`shrink-0 ${big ? "h-3 w-3" : "h-2.5 w-2.5"} ${s.iconColor}`}>
        {ICONS[s.icon]}
      </svg>
      {text}
      {s.sparkle && (
        <span aria-hidden className="pointer-events-none absolute top-0 right-0.5 text-[6px] leading-none text-white motion-safe:animate-[supporter-twinkle_2.4s_ease-in-out_infinite]">
          ✦
        </span>
      )}
      {s.shine && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent motion-safe:animate-[admin-shine_4s_ease-in-out_infinite]"
        />
      )}
    </span>
  );
}
