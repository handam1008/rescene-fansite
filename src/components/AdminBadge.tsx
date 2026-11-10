/**
 * 닉네임 옆 운영자 칭호. 보라→분홍 그라데이션에 왕관, 살짝 반짝이는 빛 (서버·클라이언트 어디서나)
 * 움직임을 줄이도록 설정한 기기에서는 반짝임을 끔
 */
export default function AdminBadge({ label }: { label: string }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center gap-0.5 overflow-hidden bg-gradient-to-r from-[#7c5cf0] via-[#b46cf5] to-[#f06aa8] px-1.5 text-[10px] leading-4 font-extrabold tracking-tight text-white shadow-[0_1px_4px_rgba(180,108,245,0.45)]"
      title={label}
    >
      <span aria-hidden className="text-[9px]">👑</span>
      {label}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent motion-safe:animate-[admin-shine_3.5s_ease-in-out_infinite]"
      />
    </span>
  );
}
