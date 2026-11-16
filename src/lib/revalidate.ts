import { revalidatePath } from "next/cache";
import { LOCALES } from "@/i18n/config";

/**
 * 페이지는 실제로 /ko/board · /ja/board · /en/board 로 따로 저장돼 있어서(미들웨어가 언어별로 바꿔 보냄)
 * 주소 하나를 새로 고치려면 세 언어 모두 지워야 함
 */
export function revalidateLocalized(path: string, type?: "layout" | "page") {
  for (const l of LOCALES) revalidatePath(`/${l}${path === "/" ? "" : path}`, type);
}
