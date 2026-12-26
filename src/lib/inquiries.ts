/** 문의 (0015). 보낸 회원 본인과 운영자만 볼 수 있음 */

export const INQUIRY_CATEGORIES = ["suggestion", "report", "bug", "other"] as const;
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];

/** 하루에 보낼 수 있는 문의 수 (DB 규칙 "send inquiries" 와 같게) */
export const INQUIRY_DAILY_LIMIT = 5;

export type Inquiry = {
  id: number;
  user_id: string;
  category: InquiryCategory;
  content: string;
  created_at: string;
  reply: string | null;
  replied_at: string | null;
  closed_at: string | null;
  /** 운영자가 답변에 붙인 사진 (0076, 비공개 저장소 pc-proofs 의 inquiry/<문의 id>-<랜덤>.jpg) */
  reply_images?: string[];
};

/** 답변 사진 최대 장수 (DB inquiries_reply_images_check 와 같게) */
export const INQUIRY_REPLY_IMAGE_LIMIT = 4;

/** 이 문의의 답변 사진 경로인지 */
export function isInquiryImagePath(inquiryId: number, path: unknown): path is string {
  return typeof path === "string" && new RegExp(`^inquiry/${inquiryId}-[A-Za-z0-9-]+\\.(jpg|png|webp)$`).test(path);
}

export type InquiryStatus = "open" | "answered" | "closed";

export function inquiryStatus(q: Pick<Inquiry, "replied_at" | "closed_at">): InquiryStatus {
  if (q.replied_at) return "answered";
  if (q.closed_at) return "closed";
  return "open";
}
