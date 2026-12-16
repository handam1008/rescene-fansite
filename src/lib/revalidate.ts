import { revalidatePath, revalidateTag } from "next/cache";
import { LOCALES } from "@/i18n/config";

/**
 * 페이지는 실제로 /ko/board · /ja/board · /en/board 로 따로 저장돼 있어서(미들웨어가 언어별로 바꿔 보냄)
 * 주소 하나를 새로 고치려면 세 언어 모두 지워야 함
 */
export function revalidateLocalized(path: string, type?: "layout" | "page", opts?: { keepData?: boolean }) {
  // keepData: 페이지만 새로 만들고 DB 조회 저장분(포카 카드 목록 등)은 그대로 둠. 카드 자체가 안 바뀐 경우에 씀
  if (!opts?.keepData) {
    // 갤러리 목록·포카 카드는 DB 조회 결과를 잠깐 저장해 두고 쓰므로(unstable_cache) 같이 비움
    if (path === "/board" || path.startsWith("/board/") || path === "/") revalidateTag("board-list");
    if (path === "/" || path === "/photocards" || path.startsWith("/photocards/")) revalidateTag("photocard-catalog");
  }
  for (const l of LOCALES) revalidatePath(`/${l}${path === "/" ? "" : path}`, type);
}
