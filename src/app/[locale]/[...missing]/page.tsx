import { notFound } from "next/navigation";

/** 없는 주소는 사이트 화면 틀 안에서 404를 보여줌 */
export default function Missing() {
  notFound();
}
