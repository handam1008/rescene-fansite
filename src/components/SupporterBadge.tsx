/**
 * 닉네임 옆 후원자 칭호. 하늘→보라→분홍 보석 빛 그라데이션에 작은 다이아몬드, 반짝이는 별, 지나가는 빛줄기.
 * 운영자 칭호(AdminBadge)와 구별되도록 차가운 보석 색으로. 움직임을 줄이도록 설정한 기기에서는 반짝임을 끔
 */
export default function SupporterBadge({ label }: { label: string }) {
  const text = label.replace(/^💎\s*/, "");
  return (
    <span
      title={label}
      className="relative inline-flex shrink-0 items-center gap-0.5 overflow-hidden bg-gradient-to-r from-[#3fb8f0] via-[#8b7af5] to-[#f27fc4] px-1.5 text-[10px] leading-4 font-extrabold tracking-tight whitespace-nowrap text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55),0_1px_6px_rgba(110,120,245,0.55)] [text-shadow:0_1px_1px_rgba(40,30,110,0.5)]"
    >
      <svg aria-hidden viewBox="0 0 12 12" className="h-2.5 w-2.5 shrink-0 drop-shadow-[0_0_2px_rgba(255,255,255,0.95)]">
        <polygon points="2.5,1.5 9.5,1.5 11.5,4.5 6,11 0.5,4.5" fill="#ffffff" />
        <polygon points="2.5,1.5 6,1.5 4.5,4.5 0.5,4.5" fill="#bfe9ff" />
        <polygon points="6,1.5 9.5,1.5 11.5,4.5 7.5,4.5" fill="#e6d9ff" />
        <polygon points="0.5,4.5 4.5,4.5 6,11" fill="#9fd8ff" />
        <polygon points="7.5,4.5 11.5,4.5 6,11" fill="#ffc4e6" />
        <polygon points="4.5,4.5 7.5,4.5 6,11" fill="#d4c6ff" />
      </svg>
      {text}
      <span aria-hidden className="pointer-events-none absolute top-0 right-0.5 text-[6px] leading-none text-white motion-safe:animate-[supporter-twinkle_2.4s_ease-in-out_infinite]">
        ✦
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-3 text-[5px] leading-none text-white motion-safe:animate-[supporter-twinkle_2.4s_ease-in-out_1.1s_infinite]"
      >
        ✦
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent motion-safe:animate-[admin-shine_4s_ease-in-out_1.5s_infinite]"
      />
    </span>
  );
}
