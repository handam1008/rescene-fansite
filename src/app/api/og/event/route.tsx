import { ImageResponse } from "next/og";

/*
 * 친구 초대 이벤트(/event) 링크를 공유하면 뜨는 이미지 1200×630.
 * /api 아래에 두어 언어 주소 바꾸기(middleware)를 거치지 않음. 공식 사진 없이 글자·색으로만 만듦.
 */

export const revalidate = 86400;

const INK = "#3d3558";
const INK_SOFT = "#6f6890";
const LILAC_DEEP = "#6a55a8";

const FONT = "https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/Pretendard-";
async function font(weight: "Bold" | "ExtraBold") {
  const res = await fetch(`${FONT}${weight}.otf`);
  if (!res.ok) throw new Error(`font ${weight} ${res.status}`);
  return res.arrayBuffer();
}

export async function GET() {
  const [bold, extra] = await Promise.all([font("Bold"), font("ExtraBold")]);
  const chip = { display: "flex", padding: "10px 22px", border: `3px solid ${LILAC_DEEP}`, background: "#ffffff", fontSize: 30, fontWeight: 700, color: LILAC_DEEP };
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px 80px",
          background: "linear-gradient(135deg, #fde9c8 0%, #fbe0ec 50%, #e6defa 100%)",
          fontFamily: "Pretendard",
          color: INK,
        }}
      >
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: INK_SOFT }}>RESCENE 팬사이트 (비공식) · 제나·미나미 생일 기념</div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 92, fontWeight: 800, lineHeight: 1.1 }}>🎁 PULSE 앨범 나눔</div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 44, fontWeight: 800, color: LILAC_DEEP }}>출석 · 친구 초대 · X 공유로 응모권 모으기</div>
        <div style={{ display: "flex", gap: 16, marginTop: 40 }}>
          <div style={chip}>🎟️ 초대 2장</div>
          <div style={chip}>🐦 공유 1장</div>
          <div style={chip}>📅 출석 3일 1장</div>
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 34, fontWeight: 700, color: INK_SOFT }}>~11/29(일) 23:59 · rescene-fans.site/event</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Pretendard", data: bold, weight: 700, style: "normal" },
        { name: "Pretendard", data: extra, weight: 800, style: "normal" },
      ],
    },
  );
}
