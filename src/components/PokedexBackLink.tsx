"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readPokedexReturn } from "@/lib/pokedex-return";

/** 카드 상세의 "도감으로": 목록에서 보던 필터 주소로 돌아감 (스크롤은 목록이 복원) */
export default function PokedexBackLink({ label }: { label: string }) {
  const [href, setHref] = useState("/photocards");
  useEffect(() => {
    const r = readPokedexReturn();
    if (r) setHref(r.url);
  }, []);
  return (
    <Link href={href} prefetch={false} scroll={false} className="text-sm text-lilac-700 underline">
      {label}
    </Link>
  );
}
