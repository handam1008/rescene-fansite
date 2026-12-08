/*
 * 한 사진 속 여러 장의 포카 위치 찾기 (브라우저, 라이브러리 없음).
 * 사진 테두리 색을 바닥색으로 보고, 바닥과 다른 덩어리 중 포카 비율(세로 55:85 또는 가로)인 네모만 고름.
 * 단색 바닥에 카드를 떨어뜨려 놓으면 잘 찾고, 겹치거나 무늬 있는 바닥이면 못 찾을 수 있음 → 손으로 자르기로 보완
 */
export type Box = { x: number; y: number; w: number; h: number };

const WORK = 400;

export async function detectCards(img: HTMLImageElement): Promise<Box[]> {
  // 카드 사이가 좁으면 '메우기'가 카드끼리 붙여 버려서, 메우는 정도를 바꿔 가며 가장 많이 찾은 결과를 씀
  let best: Box[] = [];
  for (const fill of [0.012, 0.004, 0]) {
    const found = detectWith(img, fill);
    if (found.length > best.length) best = found;
  }
  return best;
}

function detectWith(img: HTMLImageElement, fill: number): Box[] {
  const scale = Math.min(1, WORK / Math.max(img.naturalWidth, img.naturalHeight));
  const W = Math.max(1, Math.round(img.naturalWidth * scale));
  const H = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);

  // 바닥색: 테두리 픽셀들의 중앙값
  const ring = Math.max(2, Math.round(Math.min(W, H) * 0.03));
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (x >= ring && x < W - ring && y >= ring && y < H - ring) continue;
      const i = (y * W + x) * 4;
      rs.push(data[i]);
      gs.push(data[i + 1]);
      bs.push(data[i + 2]);
    }
  const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
  const bg = [med(rs), med(gs), med(bs)];
  // 바닥색이 얼마나 고르게 퍼져 있나 → 차이 기준
  let spread = 0;
  for (let k = 0; k < rs.length; k++) spread += Math.abs(rs[k] - bg[0]) + Math.abs(gs[k] - bg[1]) + Math.abs(bs[k] - bg[2]);
  const T = Math.max(45, Math.min(120, (spread / rs.length) * 2.5));

  let mask = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    const d = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
    mask[p] = d > T ? 1 : 0;
  }

  // 카드 안의 바닥색 비슷한 부분을 메우려고 살짝 닫기(팽창 → 침식)
  const r = Math.round(Math.min(W, H) * fill);
  const morph = (src: Uint8Array, grow: boolean) => {
    const tmp = new Uint8Array(W * H);
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let v = grow ? 0 : 1;
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx;
          const s = xx < 0 || xx >= W ? 0 : src[y * W + xx];
          if (grow ? s : !s) {
            v = grow ? 1 : 0;
            break;
          }
        }
        tmp[y * W + x] = v;
      }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let v = grow ? 0 : 1;
        for (let dy = -r; dy <= r; dy++) {
          const yy = y + dy;
          const s = yy < 0 || yy >= H ? 0 : tmp[yy * W + x];
          if (grow ? s : !s) {
            v = grow ? 1 : 0;
            break;
          }
        }
        out[y * W + x] = v;
      }
    return out;
  };
  if (r > 0) mask = morph(morph(mask, true), false);

  // 덩어리 나누기
  const label = new Int32Array(W * H);
  const boxes: (Box & { n: number })[] = [];
  const stack: number[] = [];
  let next = 0;
  for (let p = 0; p < W * H; p++) {
    if (!mask[p] || label[p]) continue;
    next++;
    let minX = W, minY = H, maxX = 0, maxY = 0, n = 0;
    stack.push(p);
    label[p] = next;
    while (stack.length) {
      const q = stack.pop()!;
      const x = q % W, y = (q / W) | 0;
      n++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (const nq of [q - 1, q + 1, q - W, q + W]) {
        if (nq < 0 || nq >= W * H || label[nq] || !mask[nq]) continue;
        if ((nq === q - 1 && x === 0) || (nq === q + 1 && x === W - 1)) continue;
        label[nq] = next;
        stack.push(nq);
      }
    }
    boxes.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, n });
  }

  const minArea = W * H * 0.015;
  const found = boxes
    .filter((b) => {
      const ratio = Math.max(b.w, b.h) / Math.min(b.w, b.h);
      return b.w * b.h >= minArea && ratio >= 1.2 && ratio <= 1.95 && b.n / (b.w * b.h) >= 0.55 && b.w * b.h <= W * H * 0.97;
    })
    .map((b) => ({ x: b.x / scale, y: b.y / scale, w: b.w / scale, h: b.h / scale }));

  // 위에서 아래, 왼쪽에서 오른쪽 순서 (같은 줄은 높이 절반 안쪽으로 봄)
  found.sort((a, b) => (Math.abs(a.y - b.y) < Math.min(a.h, b.h) / 2 ? a.x - b.x : a.y - b.y));
  return found;
}

/** 원본 사진에서 네모 부분을 잘라 파일로 */
export async function cropToFile(img: HTMLImageElement, b: Box, name: string): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(b.w));
  canvas.height = Math.max(1, Math.round(b.h));
  canvas.getContext("2d")!.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((x) => (x ? res(x) : rej(new Error("crop"))), "image/jpeg", 0.92));
  return new File([blob], name, { type: "image/jpeg" });
}
