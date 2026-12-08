/*
 * "같은 인쇄물인가" 대조 (운영자 인증 확인용, 2026-12-08).
 * AI 특징값(DINOv2)은 분위기만 비슷한 다른 카드를 같다고 하는 일이 있어서, 두 사진에서 작은 점(눈·머리카락·옷 주름 등)을
 * 수백 개 찾아 위치가 한 장의 사진처럼 맞아떨어지는 점 수(ORB + RANSAC)를 셈. 같은 포카면 수십~수백, 다른 카드면 10 안팎.
 * 실제 인증 사진 시험: lip bomb 원이 포토북 #3 → 224 (2등 16), 도감에 없는 Glow Up 단체 사진 → 최고 10.
 * OpenCV 는 jsDelivr 에서 처음 한 번 받음 (약 13MB, 브라우저가 저장). 운영자 화면에서만 씀
 */
const CV_URL = "https://cdn.jsdelivr.net/npm/@techstark/opencv-js@5.0.0-release.1/dist/opencv.js";
const HEIGHT = 480;

/** 같은 카드로 볼 최소 일치 점 수와, 2등보다 몇 배 많아야 하는지 */
export const MATCH_MIN = 40;
export const MATCH_RATIO = 2.5;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CV = any;
let cvPromise: Promise<CV> | null = null;

export function loadCv(): Promise<CV> {
  cvPromise ??= new Promise<CV>((resolve, reject) => {
    const w = window as unknown as { cv?: CV };
    const ready = async () => {
      let cv = w.cv;
      if (cv instanceof Promise) cv = await cv;
      if (cv?.Mat) return resolve(cv);
      cv.onRuntimeInitialized = () => resolve(cv);
    };
    if (w.cv) return void ready();
    const s = document.createElement("script");
    s.src = CV_URL;
    s.async = true;
    s.onload = () => void ready();
    s.onerror = () => {
      cvPromise = null;
      reject(new Error("opencv"));
    };
    document.head.appendChild(s);
  });
  return cvPromise;
}

type Feat = { pts: Float32Array; des: CV; n: number };
const featCache = new Map<string, Promise<Feat | null>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export function features(url: string): Promise<Feat | null> {
  let p = featCache.get(url);
  if (!p) {
    p = (async () => {
      const cv = await loadCv();
      const img = await loadImage(url);
      const canvas = document.createElement("canvas");
      canvas.height = HEIGHT;
      canvas.width = Math.max(1, Math.round((img.naturalWidth * HEIGHT) / img.naturalHeight));
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const src = cv.imread(canvas);
      const gray = new cv.Mat();
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
      const orb = new cv.ORB(1500);
      const kp = new cv.KeyPointVector();
      const des = new cv.Mat();
      const none = new cv.Mat();
      orb.detectAndCompute(gray, none, kp, des);
      const n = kp.size();
      const pts = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const k = kp.get(i);
        pts[i * 2] = k.pt.x;
        pts[i * 2 + 1] = k.pt.y;
      }
      src.delete();
      gray.delete();
      orb.delete();
      kp.delete();
      none.delete();
      if (n < 8) {
        des.delete();
        return null;
      }
      return { pts, des, n };
    })().catch(() => null);
    featCache.set(url, p);
  }
  return p;
}

/** 두 사진에서 한 장의 사진처럼 위치가 맞는 점 수 */
export async function matchCount(a: Feat, b: Feat): Promise<number> {
  const cv = await loadCv();
  const bf = new cv.BFMatcher(cv.NORM_HAMMING, false);
  const knn = new cv.DMatchVectorVector();
  bf.knnMatch(a.des, b.des, knn, 2);
  const src: number[] = [];
  const dst: number[] = [];
  for (let i = 0; i < knn.size(); i++) {
    const pair = knn.get(i);
    if (pair.size() < 2) continue;
    const m0 = pair.get(0);
    const m1 = pair.get(1);
    if (m0.distance < 0.75 * m1.distance) {
      src.push(a.pts[m0.queryIdx * 2], a.pts[m0.queryIdx * 2 + 1]);
      dst.push(b.pts[m0.trainIdx * 2], b.pts[m0.trainIdx * 2 + 1]);
    }
  }
  bf.delete();
  knn.delete();
  const good = src.length / 2;
  if (good < 8) return Math.floor(good / 3);
  const sm = cv.matFromArray(good, 1, cv.CV_32FC2, src);
  const dm = cv.matFromArray(good, 1, cv.CV_32FC2, dst);
  const mask = new cv.Mat();
  const h = cv.findHomography(sm, dm, cv.RANSAC, 8, mask);
  const inl = mask.rows ? cv.countNonZero(mask) : 0;
  sm.delete();
  dm.delete();
  mask.delete();
  h.delete();
  return inl;
}
