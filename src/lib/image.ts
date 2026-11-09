/**
 * 브라우저에서 사진을 올리기 전에 줄이기.
 * 휴대폰 카메라 사진(3~10MB)은 그대로 올리면 용량 제한(5MB)에 걸리고 무료 저장 공간도 금방 차서,
 * 긴 변을 maxSize 픽셀로 줄이고 JPEG로 다시 저장합니다. GIF(움짤)는 그대로 둡니다.
 */
export async function shrinkImage(file: File, maxSize = 1600, quality = 0.85): Promise<File> {
  if (file.type === "image/gif" || !file.type.startsWith("image/")) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // 브라우저가 읽지 못하는 형식이면 원본 그대로
  }

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
    bitmap.close();
    return file; // 이미 충분히 작음
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff"; // 투명한 PNG가 JPEG에서 검게 나오지 않도록
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) return file;
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], name, { type: "image/jpeg" });
}

/**
 * 저장소 사진·영상의 브라우저 캐시 기간(초). 파일 이름이 매번 새로 만들어져 같은 주소의 내용이 바뀌지 않으므로
 * 1년 동안 다시 받지 않게 합니다. (Supabase 무료 전송량 절약)
 */
export const LONG_CACHE = "31536000";

/** 도감 이미지 폴더. 1년 캐시·작은 크기로 올린 사진은 이 폴더에 둡니다 (예전 "cards/" 사진은 관리자 화면에서 최적화). */
export const CATALOG_FOLDER = "c";

/** 인증 사진의 공개용(작게 줄인) 사본 경로: "<폴더>/<랜덤>-share.jpg" */
export function sharePath(photoPath: string) {
  return photoPath.replace(/\.[^./]+$/, "-share.jpg");
}

/** 확장자 포함 저장 경로: "<폴더>/<랜덤>.jpg" */
export function storagePath(folder: string, file: File) {
  const ext =
    {
      "image/gif": "gif",
      "image/png": "png",
      "image/webp": "webp",
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov",
    }[file.type] ?? "jpg";
  return `${folder}/${crypto.randomUUID()}.${ext}`;
}
