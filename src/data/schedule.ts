import type { MemberSlug } from "./members";

/**
 * 리센느 일정. 순서는 상관없고 날짜순으로 자동 정렬됩니다.
 * 멤버 생일은 src/data/members.ts 의 birthday로 자동 추가되니 여기 적지 않아도 돼요.
 *
 * members: 비워두면 "단체" 일정, ["woni"] 처럼 적으면 해당 멤버 개인 일정
 * date / endDate: 한국 시간(+09:00)으로. 하루 일정이면 endDate는 빼도 돼요.
 * allDay: 시간이 정해지지 않은 일정이면 true (날짜만 표시)
 * important: 컴백처럼 중요한 일정이면 true (달력·목록에 ★). 곡 발매일은 자동으로 ★
 * tentative: 공식 확정이 아닌 예상 일정이면 true (점선·"미확정" 표시)
 * i18n: 일본어·영어 제목 { ja, en } (장소는 아래 placeI18n 에 한국어 장소 이름으로 추가)
 * live: 실시간으로 볼 수 있는 주소(유튜브 라이브 등). 적으면 그 시간(date ~ endDate, 없으면 2시간) 동안
 *       사이트 위쪽에 빨간 LIVE 줄이 뜸. 갑자기 하는 라이브는 /admin "라이브" 탭에서 넣는 게 편해요.
 *
 * 2026-10-27 기준. 공식 SNS·유튜브 업로드 기록과 출연 확정 보도로 확인한 일정만 넣었습니다(link 가 출처).
 * 2026-10-31 디시 리센느 갤러리 일정표 공지(261028 ver.)로 11월~1월 일정을 보강했습니다.
 * 2026-11-06 Mnet Plus 공식 참여 공지로 11/5~11/7 음악방송 일정을 추가했습니다.
 * 음악방송·쇼케이스·팬사인회·연말 가요제는 공식 발표가 나오면 추가해 주세요.
 * 곡 발매일은 src/data/songs.ts 에서 자동으로 달력에 들어갑니다.
 */
export type ScheduleType = "release" | "broadcast" | "event" | "content" | "birthday" | "etc";

export type ScheduleEvent = {
  id: string;
  date: string;
  endDate?: string;
  allDay?: boolean;
  title: string;
  type: ScheduleType;
  members?: MemberSlug[];
  place?: string;
  link?: string;
  important?: boolean;
  tentative?: boolean;
  live?: string;
  /** 일본어·영어 제목 (없으면 한국어 제목 그대로) */
  i18n?: { ja: string; en: string };
};

/** 장소 번역 (한국어 장소 이름 그대로를 열쇠로) */
export const placeI18n: Record<string, { ja: string; en: string }> = {
  "Mnet Plus 앱": { ja: "Mnet Plusアプリ", en: "Mnet Plus app" },
  "유튜브 KBS Kpop": { ja: "YouTube KBS Kpop", en: "YouTube: KBS Kpop" },
  "KBS 별관": { ja: "KBS別館", en: "KBS Annex" },
  "상암 MBC 신사옥 공개홀 앞": { ja: "上岩MBC新社屋 公開ホール前", en: "In front of the public hall, MBC Sangam headquarters" },
  "상암 SBS 프리즘타워": { ja: "上岩SBSプリズムタワー", en: "SBS Prism Tower, Sangam" },
  "경주 엑스포대공원 신라광장": { ja: "慶州エキスポ大公園 新羅広場", en: "Silla Plaza, Gyeongju Expo Park" },
  "블루스퀘어 우리WON뱅킹홀": { ja: "BLUE SQUARE ウリWONバンキングホール", en: "Blue Square Woori WON Banking Hall, Seoul" },
  "엠넷플러스": { ja: "Mnet Plus", en: "Mnet Plus" },
  "유튜브 SBSKPOP X INKIGAYO": { ja: "YouTube SBSKPOP X INKIGAYO", en: "YouTube: SBSKPOP X INKIGAYO" },
  메이크스타: { ja: "MAKESTAR", en: "MAKESTAR" },
  "서울 강남권": { ja: "ソウル江南エリア", en: "Gangnam area, Seoul" },
  "일본 MUFG 스타디움(국립경기장)": { ja: "MUFGスタジアム（国立競技場）", en: "MUFG Stadium (Japan National Stadium)" },
  "서울 여의도 KBS홀": { ja: "ソウル 汝矣島 KBSホール", en: "KBS Hall, Yeouido, Seoul" },
  킨텍스: { ja: "KINTEX", en: "KINTEX" },
  "프랑스 파리 플레니튀드 아레나": { ja: "フランス パリ・プレニチュード・アリーナ", en: "Paris Plenitude Arena, France" },
  MBC: { ja: "MBC", en: "MBC" },
  "베트남 하노이 VEC 야외 특설무대": { ja: "ベトナム ハノイ VEC 野外特設ステージ", en: "VEC outdoor stage, Hanoi, Vietnam" },
  "각종 음원 사이트": { ja: "各音楽配信サイト", en: "Major streaming platforms" },
  "서울 고척스카이돔": { ja: "ソウル 高尺スカイドーム", en: "Gocheok Sky Dome, Seoul" },
  "일본 오사카 교세라 돔": { ja: "大阪 京セラドーム", en: "Kyocera Dome Osaka, Japan" },
  "대만 가오슝 내셔널 스타디움": { ja: "台湾 高雄国家体育場", en: "Kaohsiung National Stadium, Taiwan" },
  "쿠팡플레이 앱": { ja: "Coupang Playアプリ", en: "Coupang Play app" },
  "서울 무신사 개러지": { ja: "ソウル MUSINSA GARAGE", en: "MUSINSA GARAGE, Seoul" },
  "위드뮤 (WITHMUU)": { ja: "WITHMUU", en: "WITHMUU" },
  마이스타굿즈: { ja: "MYSTARGOODS", en: "MYSTARGOODS" },
  뮤직앤드라마: { ja: "Music&Drama", en: "Music&Drama" },
  "ENA · 디즈니+": { ja: "ENA・ディズニープラス", en: "ENA · Disney+" },
  "인천 남동체육관": { ja: "仁川 南洞体育館", en: "Namdong Gymnasium, Incheon" },
  "서울 올림픽공원 올림픽홀": { ja: "ソウル オリンピック公園 オリンピックホール", en: "Olympic Hall, Olympic Park, Seoul" },
  "프랑스 파리 라데팡스 아레나": { ja: "フランス パリ ラ・デファンス・アリーナ", en: "Paris La Défense Arena, France" },
  "안원잘부 몰 (helloiamwoni.com)": { ja: "안원잘부 モール（helloiamwoni.com）", en: "안원잘부 Mall (helloiamwoni.com)" },
  "유튜브 안녕하세요원이입니다잘부탁드립니다 · 이후 약 3주 휴재(컴백 활동·연말 무대 준비)": {
    ja: "YouTube「안녕하세요원이입니다잘부탁드립니다」・その後約3週間お休み（カムバック活動・年末ステージ準備）",
    en: "YouTube: 안녕하세요원이입니다잘부탁드립니다 · then a ~3-week break (comeback promotions, year-end stages)",
  },
  "유튜브 안녕하세요원이입니다잘부탁드립니다": {
    ja: "YouTube「안녕하세요원이입니다잘부탁드립니다」",
    en: "YouTube: 안녕하세요원이입니다잘부탁드립니다 (Woni's channel)",
  },
  "유튜브 안녕하세요원이입니다잘부탁드립니다 · 매주 금요일 목표(요일·주기 바뀔 수 있음)": {
    ja: "YouTube「안녕하세요원이입니다잘부탁드립니다」・毎週金曜目標（曜日・周期は変わる場合あり）",
    en: "YouTube: 안녕하세요원이입니다잘부탁드립니다 · aiming for Fridays (day and frequency may change)",
  },
};

export const schedule: ScheduleEvent[] = [
  // ── 미니 4집 'PULSE' 프로모션 (10월 12일 공식 SNS 스케줄러, MK스포츠·톱스타뉴스 보도) ──
  {
    id: "2026-10-13-preorder",
    date: "2026-10-13T00:00:00+09:00",
    allDay: true,
    title: "미니 4집 'PULSE' 예약 판매 시작",
    i18n: { ja: "4thミニアルバム『PULSE』予約販売開始", en: "4th Mini Album 'PULSE' pre-orders open" },
    type: "release",
    link: "https://www.mksports.co.kr/news/entertain/12174129",
  },
  {
    id: "2026-10-19-concept-a",
    date: "2026-10-19T00:00:00+09:00",
    allDay: true,
    title: "'PULSE' 콘셉트 포토 A 공개",
    i18n: { ja: "『PULSE』コンセプトフォトA公開", en: "'PULSE' concept photo A" },
    type: "content",
    link: "https://www.mksports.co.kr/news/entertain/12174129",
  },
  {
    id: "2026-10-20-concept-b",
    date: "2026-10-20T00:00:00+09:00",
    allDay: true,
    title: "'PULSE' 콘셉트 포토 B 공개",
    i18n: { ja: "『PULSE』コンセプトフォトB公開", en: "'PULSE' concept photo B" },
    type: "content",
    link: "https://www.mksports.co.kr/news/entertain/12174129",
  },
  {
    id: "2026-10-22-trailer",
    date: "2026-10-22T00:00:00+09:00",
    allDay: true,
    title: "'PULSE' 콘셉트 트레일러 공개",
    i18n: { ja: "『PULSE』コンセプトトレーラー公開", en: "'PULSE' concept trailer" },
    type: "content",
    link: "https://www.mksports.co.kr/news/entertain/12174129",
  },
  {
    id: "2026-10-23-tracklist",
    date: "2026-10-23T00:00:00+09:00",
    allDay: true,
    title: "'PULSE' 앨범 디테일 · 트랙리스트 공개",
    i18n: { ja: "『PULSE』アルバムディテール・トラックリスト公開", en: "'PULSE' album details · tracklist" },
    type: "content",
    link: "https://www.mksports.co.kr/news/entertain/12174129",
  },
  {
    id: "2026-10-26-highlight",
    date: "2026-10-26T18:00:00+09:00",
    title: "'PULSE' 하이라이트 메들리 공개",
    i18n: { ja: "『PULSE』ハイライトメドレー公開", en: "'PULSE' highlight medley" },
    type: "content",
    link: "https://www.youtube.com/watch?v=kmDGZd1mv7I",
  },
  {
    id: "2026-10-27-title-preview",
    date: "2026-10-27T00:00:00+09:00",
    allDay: true,
    title: "미니 4집 'PULSE' 타이틀 프리뷰 · 스페셜 콘텐츠",
    i18n: { ja: "4thミニアルバム『PULSE』タイトル曲プレビュー・スペシャルコンテンツ", en: "4th Mini Album 'PULSE' title track preview · special content" },
    type: "content",
    link: "https://www.topstarnews.net/news/articleView.html?idxno=16245163",
  },
  {
    id: "2026-10-30-mv-teaser",
    date: "2026-10-30T00:00:00+09:00",
    allDay: true,
    title: "'With' 뮤직비디오 티저 공개",
    i18n: { ja: "『With』MVティーザー公開", en: "'With' music video teaser" },
    type: "content",
    link: "https://www.topstarnews.net/news/articleView.html?idxno=16245163",
  },
  {
    id: "2026-11-03-pulse",
    date: "2026-11-03T18:00:00+09:00",
    title: "미니 4집 'PULSE' 발매",
    i18n: { ja: "4thミニアルバム『PULSE』リリース", en: "4th Mini Album 'PULSE' release" },
    type: "release",
    important: true,
    place: "각종 음원 사이트",
    link: "https://www.mediapen.com/news/view/1132218",
    // 18:00 뮤직비디오 공개 → 30분 전부터 "곧 LIVE", 1시간 동안 LIVE 줄 (공식 유튜브 채널로 연결)
    endDate: "2026-11-03T19:00:00+09:00",
    live: "https://www.youtube.com/watch?v=pey3E47eSc8",
  },

  // ── 방송 출연 ──
  // 2026-11-06 확인: Mnet Plus RESCENE 공식 참여 신청 공지.
  // date는 인원 체크·재모임이 아닌 녹화/생방송 시작 시간(KST). 종료 시간은 추정하지 않음.
  // 현장 상황에 따라 시간이 변경될 수 있으므로 참여 전 링크의 공지와 공식 SNS를 확인.
  {
    id: "2026-11-05-musiccore-prerecording",
    date: "2026-11-05T06:00:00+09:00",
    title: "MBC 쇼! 음악중심 사전녹화",
    i18n: { ja: "MBC『ショー！音楽中心』事前収録", en: "MBC Show! Music Core pre-recording" },
    type: "broadcast",
    place: "상암 MBC 신사옥 공개홀 앞",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/surveys/6ae950c0da3bdb578b518241",
  },
  {
    id: "2026-11-05-inkigayo-prerecording",
    date: "2026-11-05T10:30:00+09:00",
    title: "SBS 인기가요 사전녹화",
    i18n: { ja: "SBS『人気歌謡』事前収録", en: "SBS Inkigayo pre-recording" },
    type: "broadcast",
    place: "상암 SBS 프리즘타워",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/surveys/6ae9537bda3bdb578b51824e",
  },
  {
    id: "2026-11-06-musicbank-prerecording",
    date: "2026-11-06T06:00:00+09:00",
    title: "KBS2 뮤직뱅크 사전녹화",
    i18n: { ja: "KBS2『ミュージックバンク』事前収録", en: "KBS2 Music Bank pre-recording" },
    type: "broadcast",
    place: "KBS 별관",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/surveys/6aeae425da3bdb578b518262",
  },
  {
    id: "2026-11-06-musicbank-live",
    date: "2026-11-06T16:45:00+09:00",
    title: "KBS2 뮤직뱅크 생방송 출연",
    i18n: { ja: "KBS2『ミュージックバンク』生放送出演", en: "KBS2 Music Bank live broadcast" },
    type: "broadcast",
    place: "KBS 별관",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/surveys/6aeae425da3bdb578b518262",
  },
  {
    id: "2026-11-07-musiccore-inside-out-prerecording",
    date: "2026-11-07T06:45:00+09:00",
    title: "MBC 쇼! 음악중심 '백화요란 (Inside Out)' 사전녹화",
    i18n: { ja: "MBC『ショー！音楽中心』「백화요란 (Inside Out)」事前収録", en: "MBC Show! Music Core 'Inside Out' pre-recording" },
    type: "broadcast",
    place: "상암 MBC 신사옥 공개홀 앞",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/surveys/6aec29801d4ce87613caca62",
  },

  // 리센느 유튜브 커뮤니티 공지(2026-10-30): 리무진서비스 240회 리브 출연, 맛보기 쇼츠 2개
  {
    id: "2026-11-04-limousine-liv",
    date: "2026-11-04T18:00:00+09:00",
    title: "리무진서비스 240회 리브 출연",
    i18n: { ja: "「イ・ムジンサービス」第240回 リブ出演", en: "LeeMujin Service Ep. 240 · Liv" },
    type: "broadcast",
    members: ["liv"],
    place: "유튜브 KBS Kpop",
    link: "https://www.youtube.com/shorts/yQWGzkM_bhA",
  },

  // ── 2026-10-31: 디시 리센느 갤러리 공지 "리센느 스케줄 및 일정표 (261028 ver.)" 반영 (link 가 그 공지인 일정) ──
  {
    id: "2026-10-31-apec",
    date: "2026-10-31T16:45:00+09:00",
    title: "경주 APEC 정상회의장 기념관 개관식 축하 공연",
    i18n: { ja: "慶州APEC首脳会議場記念館 開館式 祝賀公演", en: "Gyeongju APEC Summit Memorial Hall opening ceremony performance" },
    type: "event",
    place: "경주 엑스포대공원 신라광장",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    id: "2026-11-03-showcase",
    date: "2026-11-03T20:00:00+09:00",
    title: "미니 4집 'PULSE' 쇼케이스",
    i18n: { ja: "4thミニアルバム『PULSE』ショーケース", en: "4th Mini Album 'PULSE' showcase" },
    type: "event",
    important: true,
    place: "블루스퀘어 우리WON뱅킹홀",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
    // 생중계 채널은 아직 발표 전이라 공식 유튜브 라이브 탭으로 연결. 다른 곳에서 중계하면 /admin "라이브" 탭에서 그 주소로 추가
    endDate: "2026-11-03T21:30:00+09:00",
    // 유튜브 생중계 (Mnet Plus 앱에서도 중계)
    live: "https://www.youtube.com/watch?v=1BC-953eVP4",
  },
  {
    id: "2026-11-03-idols-table",
    date: "2026-11-03T20:00:00+09:00",
    title: "IDOL'S TABLE 미나미 출연",
    i18n: { ja: "IDOL'S TABLE ミナミ出演", en: "IDOL'S TABLE · Minami" },
    type: "broadcast",
    members: ["minami"],
    place: "엠넷플러스",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    id: "2026-11-05-upkono",
    date: "2026-11-05T19:00:00+09:00",
    title: "UP 코노 시즌2 MC (메이·제나)",
    i18n: { ja: "UP コノ シーズン2 MC（メイ・ジェナ）", en: "UP Kono Season 2 · MC May & Zena" },
    type: "content",
    members: ["may", "zena"],
    place: "유튜브 SBSKPOP X INKIGAYO",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    id: "2026-11-07-kgma",
    date: "2026-11-07T17:00:00+09:00",
    title: "KGMA 코리아 그랜드 뮤직 어워즈 출연 · 원이 MC",
    i18n: { ja: "KGMA コリア・グランド・ミュージック・アワーズ出演・ウォニがMC", en: "KGMA (Korea Grand Music Awards) · Woni as MC" },
    type: "event",
    place: "서울 고척스카이돔",
    link: "https://isplus.com/article/view/isp202609090130",
  },
  {
    id: "2026-11-07-hangout",
    date: "2026-11-07T19:30:00+09:00",
    tentative: true,
    title: "놀면 뭐하니 '95 MBC 서울가요제' 미나미 출연 예정",
    i18n: { ja: "『遊ぶなら何する？』'95 MBCソウル歌謡祭 ミナミ出演予定", en: "Hangout with Yoo: '95 MBC Seoul Song Festival · Minami (expected)" },
    type: "broadcast",
    members: ["minami"],
    place: "MBC",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    id: "2026-11-08-makestar",
    date: "2026-11-08T18:30:00+09:00",
    title: "메이크스타 대면 팬사인회 · 단체 영상통화 팬사인회",
    i18n: { ja: "MAKESTAR 対面サイン会・グループビデオ通話サイン会", en: "MAKESTAR in-person fan sign & group video-call fan sign" },
    type: "event",
    place: "메이크스타",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    // 해외 팬 디스코드 공지(2026-11-10): 쇼챔피언 생방송 출연, 트로피
    id: "2026-11-11-showchampion",
    date: "2026-11-11T17:00:00+09:00",
    title: "쇼챔피언 생방송 출연 🏆",
    i18n: { ja: "SHOW CHAMPION 生放送出演 🏆", en: "Show Champion live broadcast 🏆" },
    type: "broadcast",
    place: "MBC M · MBC every1",
    link: "https://www.youtube.com/live/3CNv-awCE_Y",
  },
  {
    id: "2026-11-12-biodance",
    date: "2026-11-12T00:00:00+09:00",
    allDay: true,
    title: "바이오던스 대면 팬사인회 (원이)",
    i18n: { ja: "BIODANCE 対面サイン会（ウォニ）", en: "BIODANCE in-person fan sign (Woni)" },
    type: "event",
    members: ["woni"],
    place: "서울 강남권",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    // 숨바꼭질2 최종회 (마지막 플레이어 리센느). 위키트리 보도·Mnet 공식 인스타 기준
    id: "2026-11-13-sumbakkokjil2-mnetplus",
    date: "2026-11-13T18:00:00+09:00",
    title: "숨바꼭질2 최종회 공개 (리센느 편)",
    i18n: { ja: "『かくれんぼ2』最終回公開（RESCENE編）", en: "Hide and Seek 2 finale release (RESCENE episode)" },
    type: "broadcast",
    place: "Mnet Plus · 전국 CGV 지정 상영관",
    link: "https://www.wikitree.co.kr/articles/1172298",
  },
  {
    id: "2026-11-14-sumbakkokjil2-mnet",
    date: "2026-11-14T23:00:00+09:00",
    title: "숨바꼭질2 최종회 Mnet 방송 (리센느 편)",
    i18n: { ja: "『かくれんぼ2』最終回 Mnet放送（RESCENE編）", en: "Hide and Seek 2 finale on Mnet (RESCENE episode)" },
    type: "broadcast",
    place: "Mnet",
    link: "https://www.wikitree.co.kr/articles/1172298",
  },
  {
    id: "2026-11-14-mma",
    date: "2026-11-14T18:00:00+09:00",
    title: "MMA 2026 (멜론뮤직어워드) 출연",
    i18n: { ja: "MMA 2026（Melon Music Awards）出演", en: "MMA 2026 (Melon Music Awards)" },
    type: "event",
    place: "서울 고척스카이돔",
    link: "https://www.dailian.co.kr/news/view/1698649",
  },
  {
    // 출연은 1일 차(11/20 CHAPTER 1)만: 조이뉴스24·PAP 매거진 보도(2026-11-20 확인). 본 시상식 18:00, 무대 순서는 비공개
    id: "2026-11-20-mama",
    date: "2026-11-20T18:00:00+09:00",
    title: "2026 MAMA AWARDS 출연 (CHAPTER 1)",
    i18n: { ja: "2026 MAMA AWARDS 出演（CHAPTER 1）", en: "2026 MAMA AWARDS (CHAPTER 1)" },
    type: "event",
    place: "일본 오사카 교세라 돔",
    link: "https://www.sportsseoul.com/news/read/1641156",
  },
  {
    // 리센느 음원총공팀 공지(2026-11-20): 생방송 중 대상 실시간 투표는 엔하이픈 연합 (votes.ts mama2026-live-fans-choice-of-the-year)
    id: "2026-11-20-mama-live-vote",
    date: "2026-11-20T18:00:00+09:00",
    title: "MAMA 생방송 실시간 투표 (대상 · 엔하이픈 연합)",
    i18n: { ja: "MAMA生放送リアルタイム投票（大賞・ENHYPENと連合）", en: "MAMA live vote (Daesang · allied with ENHYPEN)" },
    type: "event",
    place: "Mnet Plus 앱",
    link: "https://x.com/ResceneStream",
  },
  {
    id: "2026-11-22-makestar",
    date: "2026-11-22T13:00:00+09:00",
    title: "메이크스타 대면 팬사인회 · 개인 영상통화 팬사인회",
    i18n: { ja: "MAKESTAR 対面サイン会・個人ビデオ通話サイン会", en: "MAKESTAR in-person fan sign & solo video-call fan sign" },
    type: "event",
    place: "메이크스타",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  // 엠넷플러스 리센느 공식 스케줄(12월)에 올라온 항목
  {
    id: "2026-12-08-withmuu-videocall",
    date: "2026-12-08T20:00:00+09:00",
    title: "[PULSE] 영상통화 팬사인회 by 위드뮤",
    i18n: { ja: "[PULSE] ビデオ通話サイン会 by WITHMUU", en: "[PULSE] Video-call fan sign by WITHMUU" },
    type: "event",
    place: "위드뮤 (WITHMUU)",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/schedule/2026/12?eventId=6ae5f5805e04b81dc54f1f02",
  },
  // 엠넷플러스 리센느 공식 공지 제목 "[PULSE] 개인 영상통화 팬사인회 - 261210 위드뮤", 2026-12-18 확인. 시간은 공지 본문을 못 읽어서 allDay
  {
    id: "2026-12-10-withmuu-videocall",
    date: "2026-12-10T00:00:00+09:00",
    allDay: true,
    title: "[PULSE] 개인 영상통화 팬사인회 by 위드뮤",
    i18n: { ja: "[PULSE] 個人ビデオ通話サイン会 by WITHMUU", en: "[PULSE] Solo video-call fan sign by WITHMUU" },
    type: "event",
    place: "위드뮤 (WITHMUU)",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/contents/6afa800ccca8df50a046b66f",
  },
  // 엠넷플러스 리센느 공식 공지 제목 "[PULSE] 대면 사인회/개인 영상통화 팬사인회 - 261219 마이스타굿즈", 2026-12-18 확인. 시간·장소는 공지 본문을 못 읽어서 allDay
  {
    id: "2026-12-19-mystargoods",
    date: "2026-12-19T00:00:00+09:00",
    allDay: true,
    title: "[PULSE] 마이스타굿즈 대면 팬사인회 · 개인 영상통화 팬사인회",
    i18n: { ja: "[PULSE] MYSTARGOODS 対面サイン会・個人ビデオ通話サイン会", en: "[PULSE] MYSTARGOODS in-person & solo video-call fan sign" },
    type: "event",
    place: "마이스타굿즈",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/contents/6b0cdb4fb8da4710f67840f9",
  },
  // 엠넷플러스 리센느 공식 공지 제목 "2027 SEASON'S GREETINGS [PAGES OF YOUTH] 대면사인회 - 261227 위드뮤", 2026-12-18 확인. 시간·장소는 공지 본문을 못 읽어서 allDay
  {
    id: "2026-12-27-withmuu-seasons-greetings",
    date: "2026-12-27T00:00:00+09:00",
    allDay: true,
    title: "2027 시즌 그리팅 [PAGES OF YOUTH] 대면 팬사인회 by 위드뮤",
    i18n: { ja: "2027 シーズングリーティング [PAGES OF YOUTH] 対面サイン会 by WITHMUU", en: "2027 Season's Greetings [PAGES OF YOUTH] in-person fan sign by WITHMUU" },
    type: "event",
    place: "위드뮤 (WITHMUU)",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/tag/NOTICE",
  },
  // 엠넷플러스 리센느 공식 공지 제목 "[PULSE] 대면 사인회/개인 영상통화 팬사인회 - 270131 뮤직앤드라마", 2026-12-18 확인. 시간·장소는 공지 본문을 못 읽어서 allDay
  {
    id: "2027-01-31-musicndrama",
    date: "2027-01-31T00:00:00+09:00",
    allDay: true,
    title: "[PULSE] 뮤직앤드라마 대면 팬사인회 · 개인 영상통화 팬사인회",
    i18n: { ja: "[PULSE] Music&Drama 対面サイン会・個人ビデオ通話サイン会", en: "[PULSE] Music&Drama in-person & solo video-call fan sign" },
    type: "event",
    place: "뮤직앤드라마",
    link: "https://artist.mnetplus.world/main/stg/rescene-official/tag/NOTICE",
  },
  {
    id: "2026-12-05-aaa-redcarpet",
    date: "2026-12-05T16:00:00+09:00",
    title: "AAA 2026 레드카펫",
    i18n: { ja: "AAA 2026 レッドカーペット", en: "AAA 2026 red carpet" },
    type: "event",
    place: "대만 가오슝 내셔널 스타디움",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    id: "2026-12-05-aaa",
    date: "2026-12-05T18:00:00+09:00",
    title: "AAA 2026 (아시아 아티스트 어워즈) 1일 차",
    i18n: { ja: "AAA 2026（Asia Artist Awards）1日目", en: "AAA 2026 (Asia Artist Awards) · Day 1" },
    type: "event",
    place: "대만 가오슝 내셔널 스타디움",
    link: "https://www.koreadaily.com/article/20260914152857308",
  },
  {
    id: "2026-12-06-aaa",
    date: "2026-12-06T18:00:00+09:00",
    title: "AAA 2026 (아시아 아티스트 어워즈) 2일 차",
    i18n: { ja: "AAA 2026（Asia Artist Awards）2日目", en: "AAA 2026 (Asia Artist Awards) · Day 2" },
    type: "event",
    place: "대만 가오슝 내셔널 스타디움",
    link: "https://www.koreadaily.com/article/20260914152857308",
  },
  {
    id: "2026-12-13-musicbank-japan",
    date: "2026-12-13T17:00:00+09:00",
    title: "2026 MUSIC BANK GLOBAL FESTIVAL IN JAPAN",
    i18n: { ja: "2026 MUSIC BANK GLOBAL FESTIVAL IN JAPAN", en: "2026 MUSIC BANK GLOBAL FESTIVAL IN JAPAN" },
    type: "event",
    place: "일본 MUFG 스타디움(국립경기장)",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  {
    // Mnet Plus 공식 인스타그램 발표 (2026-12-04 확인): 리센느의 첫 MAMA AWARDS 도전기
    id: "2026-12-14-my-first-mama",
    date: "2026-12-14T18:00:00+09:00",
    title: "Mnet Plus 오리지널 'MY FIRST MAMA' 공개",
    i18n: { ja: "Mnet Plusオリジナル『MY FIRST MAMA』公開", en: "Mnet Plus Original 'MY FIRST MAMA' premiere" },
    type: "content",
    place: "Mnet Plus 앱",
    link: "https://www.instagram.com/mnetplus_official/",
  },
  {
    id: "2026-12-20-1000days",
    date: "2026-12-20T00:00:00+09:00",
    allDay: true,
    important: true,
    title: "리센느 데뷔 1000일 🎉",
    i18n: { ja: "RESCENE デビュー1000日 🎉", en: "RESCENE 1000 days since debut 🎉" },
    type: "etc",
  },
  {
    id: "2026-12-24-sbs-gayo",
    date: "2026-12-24T00:00:00+09:00",
    allDay: true,
    // 11/9 공개된 최종 라인업: 리센느는 DAY 1(12/24) 출연
    title: "2026 SBS 가요대전 1일 차 출연",
    i18n: { ja: "2026 SBS歌謡大戦 1日目 出演", en: "2026 SBS Gayo Daejeon · Day 1" },
    type: "event",
    place: "킨텍스",
    link: "https://gall.dcinside.com/mgallery/board/view/?id=rescene1&no=781241",
  },
  // 2026 KBS 연예대상(12/26, 여의도 KBS홀) 40주년 축하 무대 라인업에 리센느 포함: 경향신문 보도(2026-12-10) 뒤
  // 마이데일리(2026-12-17) 시상자 라인업 기사로 축하 공연 합류와 12/26 오후 9시 20분 KBS 2TV 생방송 확인, 2026-12-18 확인
  {
    id: "2026-12-26-kbs-entertainment-awards",
    date: "2026-12-26T21:20:00+09:00",
    title: "2026 KBS 연예대상 40주년 축하 무대",
    i18n: { ja: "2026 KBS芸能大賞 40周年記念ステージ", en: "2026 KBS Entertainment Awards · 40th anniversary stage" },
    type: "event",
    place: "서울 여의도 KBS홀",
    link: "https://www.mydaily.co.kr/page/view/2026121708043217595",
  },
  // 2026 KBS 연예대상 시상자 라인업에 원이·미나미: 마이데일리 보도(2026-12-17), 2026-12-18 확인. 12/26 오후 9시 20분 KBS 2TV 생방송
  {
    id: "2026-12-26-kbs-entertainment-awards-presenters",
    date: "2026-12-26T21:20:00+09:00",
    members: ["woni", "minami"],
    title: "2026 KBS 연예대상 시상자",
    i18n: { ja: "2026 KBS芸能大賞 プレゼンター", en: "Presenters at the 2026 KBS Entertainment Awards" },
    type: "broadcast",
    place: "서울 여의도 KBS홀",
    link: "https://www.mydaily.co.kr/page/view/2026121708043217595",
  },
  // 원이 출연 보드게임 예능 '카우몰' 첫 방송: 이투데이 보도(2026-12-17), 2026-12-18 확인. ENA 오후 8시 30분 (디즈니+는 오후 9시 50분 공개)
  {
    id: "2026-12-18-kaumol-woni",
    date: "2026-12-18T20:30:00+09:00",
    members: ["woni"],
    title: "보드게임 예능 '카우몰' 첫 방송",
    i18n: { ja: "ボードゲームバラエティ『カウモル』初回放送", en: "Board game variety show 'Kaumol' premiere" },
    type: "broadcast",
    place: "ENA · 디즈니+",
    link: "https://www.etoday.co.kr/news/view/2662235",
  },
  // D AWARDS 2027: 사무국 발표(2026-12-08)로 파리(1/16~17) 개최가 무산되고 2027-01-16 인천 남동체육관 개최로 바뀜. 출연진에 리센느 포함.
  // 뉴스엔·미디어펜 보도(2026-12-08), 2026-12-18 확인. 시작 시간은 미공개라 allDay. 파리 2일 차 일정은 없어져서 뺌
  {
    id: "2027-01-16-dawards",
    date: "2027-01-16T00:00:00+09:00",
    allDay: true,
    title: "D AWARDS 2027 출연",
    i18n: { ja: "D AWARDS 2027 出演", en: "D AWARDS 2027" },
    type: "event",
    place: "인천 남동체육관",
    link: "https://www.newsen.com/news_view.php?uid=202612081116432410",
  },
  // 제41회 골든디스크어워즈 1차 라인업(주최 HLL, 2026-11-26 발표): 리센느 포함. 코리아데일리·톱스타뉴스 보도, 2026-12-03 확인.
  // 1/9~1/10 중 어느 날 무대인지·시간은 미공개라 이틀 구간 allDay
  {
    id: "2027-01-09-golden-disc",
    date: "2027-01-09T00:00:00+09:00",
    endDate: "2027-01-10T23:59:00+09:00",
    allDay: true,
    title: "제41회 골든디스크어워즈 출연 (1/9~1/10 중 하루)",
    i18n: { ja: "第41回ゴールデンディスクアワード 出演（1/9〜1/10のいずれか）", en: "41st Golden Disc Awards (performing on Jan 9 or 10)" },
    type: "event",
    place: "베트남 하노이 VEC 야외 특설무대",
    link: "https://www.topstarnews.net/news/articleView.html?idxno=16286931",
  },
  // 2026 MBC 방송연예대상: 스타뉴스 보도(2026-11-26) 후 MBC 공식 기사(enews.imbc.com 526827)로 12/29(화) 20:50 방송·미나미 MC(전현무·장도연과 함께) 확인. 2026-12-08 확인
  {
    id: "2026-12-29-mbc-entertainment-awards",
    date: "2026-12-29T20:50:00+09:00",
    members: ["minami"],
    title: "2026 MBC 방송연예대상 MC",
    i18n: { ja: "2026 MBC放送芸能大賞 MC", en: "MC at the 2026 MBC Entertainment Awards" },
    type: "broadcast",
    place: "MBC",
    link: "https://enews.imbc.com/News/ViewAmp/526827",
  },
  // 2026 MBC 방송연예대상 원이 시상자: MBC 연예뉴스(enews.imbc.com 527409, 2026-12-08)·일간스포츠(2026-12-08) 보도, 2026-12-17 확인. 12/29(화) 20:50 방송
  {
    id: "2026-12-29-mbc-entertainment-awards-woni",
    date: "2026-12-29T20:50:00+09:00",
    members: ["woni"],
    title: "2026 MBC 방송연예대상 시상자",
    i18n: { ja: "2026 MBC放送芸能大賞 プレゼンター", en: "Presenter at the 2026 MBC Entertainment Awards" },
    type: "broadcast",
    place: "MBC",
    link: "https://enews.imbc.com/News/ViewAmp/527409",
  },
  // 2026 MBC 가요대제전 : 샤라웃 37팀 라인업에 리센느 포함: MBC 연예뉴스(enews.imbc.com 528027, 2026-12-14) 보도, 2026-12-17 확인. 12/31 20:50 방송
  {
    id: "2026-12-31-mbc-gayo",
    date: "2026-12-31T20:50:00+09:00",
    title: "2026 MBC 가요대제전 : 샤라웃 출연",
    i18n: { ja: "2026 MBC歌謡大祭典：SHOUT OUT 出演", en: "2026 MBC Gayo Daejejeon: SHOUT OUT" },
    type: "event",
    place: "MBC",
    link: "https://enews.imbc.com/News/ViewAmp/528027",
  },

  // 멜론 프라이빗 팬밋업 STAGE 99: 지디넷코리아·뉴시스 보도(2026-11-04), 2026-11-23 확인.
  // 멜론 뮤직웨이브 리센느 채널 친밀도 99도 달성자 중 추첨 560명. 시작 시간은 기사에 없어서 allDay
  {
    id: "2026-11-24-melon-stage99",
    date: "2026-11-24T00:00:00+09:00",
    allDay: true,
    title: "멜론 프라이빗 팬밋업 'STAGE 99'",
    i18n: { ja: "Melon プライベートファンミート『STAGE 99』", en: "Melon private fan meetup 'STAGE 99'" },
    type: "event",
    place: "서울 무신사 개러지",
    link: "https://zdnet.co.kr/view/?no=20261104160841",
  },
  // 콘서트 티켓 예매: 쿠팡플레이 보도자료(2026-11-23, 쿠팡 뉴스룸 68924)·톱스타뉴스 보도, 2026-11-23 확인.
  // 쿠팡플레이 앱에서만, 와우회원 대상. 선예매는 REMINE 가입 + 사전 서베이 제출 + 앱에서 멤버십 번호 인증. 회차별 1인 2매
  {
    id: "2026-12-10-concert-presale",
    date: "2026-12-10T20:00:00+09:00",
    important: true,
    title: "리센느 콘서트 팬클럽(REMINE) 선예매",
    i18n: { ja: "RESCENEコンサート ファンクラブ（REMINE）先行予約", en: "RESCENE concert fan club (REMINE) presale" },
    type: "event",
    place: "쿠팡플레이 앱",
    link: "https://news.coupang.com/archives/68924/",
  },
  {
    id: "2026-12-11-concert-general-sale",
    date: "2026-12-11T20:00:00+09:00",
    important: true,
    title: "리센느 콘서트 일반 예매",
    i18n: { ja: "RESCENEコンサート 一般予約", en: "RESCENE concert general ticket sale" },
    type: "event",
    place: "쿠팡플레이 앱",
    link: "https://news.coupang.com/archives/68924/",
  },
  // 첫 단독 콘서트: 쿠팡플레이 공식 보도자료(2026-11-11, 쿠팡 뉴스룸)·톱스타뉴스 보도, 2026-11-17 확인.
  // 회차별 시작 시간은 추후 공개라 allDay. 시간이 나오면 date 를 고치고 allDay 를 빼 주세요
  {
    id: "2027-02-19-concert",
    date: "2027-02-19T00:00:00+09:00",
    allDay: true,
    important: true,
    title: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 1일 차",
    i18n: { ja: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 1日目", en: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL · Day 1" },
    type: "event",
    place: "서울 올림픽공원 올림픽홀",
    link: "https://news.coupang.com/archives/68452/",
  },
  {
    id: "2027-02-20-concert",
    date: "2027-02-20T00:00:00+09:00",
    allDay: true,
    important: true,
    title: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 2일 차",
    i18n: { ja: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 2日目", en: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL · Day 2" },
    type: "event",
    place: "서울 올림픽공원 올림픽홀",
    link: "https://news.coupang.com/archives/68452/",
  },
  {
    id: "2027-02-21-concert",
    date: "2027-02-21T00:00:00+09:00",
    allDay: true,
    important: true,
    title: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 3일 차",
    i18n: { ja: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL 3日目", en: "2027 RESCENE CONCERT <NOTES : BLOOMING> IN SEOUL · Day 3" },
    type: "event",
    place: "서울 올림픽공원 올림픽홀",
    link: "https://news.coupang.com/archives/68452/",
  },
  // ── 안원잘부 (원이 유튜브 '안녕하세요원이입니다잘부탁드립니다') 시즌2 업로드. 시각은 유튜브 공식 업로드 기록 ──
  {
    id: "2026-08-07-anwonjalbu",
    date: "2026-08-07T00:00:00+09:00",
    allDay: true,
    title: "[안원잘부] 시즌2 첫 공개",
    i18n: { ja: "[안원잘부] シーズン2 初公開", en: "[안원잘부] Season 2 premiere" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://m.news.nate.com/view/20260807n26483",
  },
  {
    id: "2026-08-21-anwonjalbu",
    date: "2026-08-21T19:00:00+09:00",
    title: "[안원잘부] 고윤정을 좋아하세요?",
    i18n: { ja: "[안원잘부] コ・ユンジョンは好きですか？", en: "[안원잘부] Do you like Go Youn-jung?" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=6y_g78FQ3io",
  },
  {
    id: "2026-08-28-anwonjalbu",
    date: "2026-08-28T19:00:00+09:00",
    title: "[안원잘부] 원이 근황",
    i18n: { ja: "[안원잘부] ウォニの近況", en: "[안원잘부] What Woni's been up to" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=EsKmhBMmqIM",
  },
  {
    id: "2026-09-04-anwonjalbu",
    date: "2026-09-04T19:00:00+09:00",
    title: "[안원잘부] 지금 기분이 어때요?",
    i18n: { ja: "[안원잘부] 今の気分はどうですか？", en: "[안원잘부] How are you feeling right now?" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=WQIerKK8zUQ",
  },
  {
    id: "2026-09-08-anwonjalbu",
    date: "2026-09-08T17:00:00+09:00",
    title: "[안원잘부] 두 번째 급습",
    i18n: { ja: "[안원잘부] 2度目の急襲", en: "[안원잘부] The second surprise visit" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=xCvbDeMKm3E",
  },
  {
    id: "2026-09-11-anwonjalbu",
    date: "2026-09-11T19:00:00+09:00",
    title: "[안원잘부] 살과의 전쟁: 20kg의 진실",
    i18n: { ja: "[안원잘부] 体重との戦い：20kgの真実", en: "[안원잘부] War on weight: the truth about 20kg" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=GJuMbGXXedY",
  },
  {
    id: "2026-09-15-anwonjalbu",
    date: "2026-09-15T18:00:00+09:00",
    title: "[안원잘부] 스팸 원이 에디션(?)",
    i18n: { ja: "[안원잘부] スパム ウォニ エディション(?)", en: "[안원잘부] Spam: Woni Edition(?)" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=mFM2hP5LEhM",
  },
  {
    id: "2026-09-18-anwonjalbu",
    date: "2026-09-18T19:00:00+09:00",
    title: "[안원잘부] [추석 특집] 제나의 트로트 메들리",
    i18n: { ja: "[안원잘부] [秋夕特集] ジェナのトロットメドレー", en: "[안원잘부] [Chuseok special] Zena's trot medley" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=JYUilbw34Z0",
  },
  {
    id: "2026-10-01-anwonjalbu",
    date: "2026-10-01T17:00:00+09:00",
    title: "[안원잘부] 치명적인 실수",
    i18n: { ja: "[안원잘부] 致命的なミス", en: "[안원잘부] A fatal mistake" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=zxNoW_LtVLE",
  },
  {
    id: "2026-10-04-anwonjalbu",
    date: "2026-10-04T19:00:00+09:00",
    title: "[안원잘부] 오사카에서 생긴 일",
    i18n: { ja: "[안원잘부] 大阪で起きたこと", en: "[안원잘부] What happened in Osaka" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=8tmaJYDMp5w",
  },
  {
    id: "2026-10-09-anwonjalbu",
    date: "2026-10-09T11:00:00+09:00",
    title: "[안원잘부] 명장면 이모티콘2 출시",
    i18n: { ja: "[안원잘부] 名場面スタンプ2 発売", en: "[안원잘부] Best-scene emoticons 2 released" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=DKDmFgXzxs8",
  },
  {
    id: "2026-10-12-anwonjalbu",
    date: "2026-10-12T19:30:00+09:00",
    title: "[안원잘부] ㅁㅁㅁㅁㅁㅁㅁㅁㅁㅁ",
    i18n: { ja: "[안원잘부] ㅁㅁㅁㅁㅁㅁㅁㅁㅁㅁ", en: "[안원잘부] ㅁㅁㅁㅁㅁㅁㅁㅁㅁㅁ" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=8e0FfuwOI9M",
  },
  {
    id: "2026-10-17-anwonjalbu",
    date: "2026-10-17T17:00:00+09:00",
    title: "[안원잘부] 언니 나 빼고 촬영 갔어?",
    i18n: { ja: "[안원잘부] オンニ、私抜きで撮影に行ったの？", en: "[안원잘부] Unnie, you went filming without me?" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=3Vb2TGjxDes",
  },
  {
    id: "2026-10-25-anwonjalbu",
    date: "2026-10-25T19:00:00+09:00",
    title: "[안원잘부] 4인조 걸그룹 리센느",
    i18n: { ja: "[안원잘부] 4人組ガールズグループ RESCENE", en: "[안원잘부] RESCENE, the four-member girl group" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/watch?v=1kHqK1oqHzc",
  },
  // ── 안원잘부 11월 일정: 원이 유튜브 채널 고정 댓글 공지(2026-10-26) ──
  {
    id: "2026-11-01-anwonjalbu-mall",
    date: "2026-11-01T00:00:00+09:00",
    endDate: "2026-11-05T23:59:00+09:00",
    allDay: true,
    title: "[안원잘부] 굿즈 몰 2차 예약 판매",
    i18n: { ja: "[안원잘부] グッズモール 第2次予約販売", en: "[안원잘부] Merch mall: 2nd pre-order" },
    type: "etc",
    place: "안원잘부 몰 (helloiamwoni.com)",
    link: "https://helloiamwoni.com/",
  },
  // 예고(11/3 또는 11/6)보다 이른 11/1 에 업로드됨. 이후 약 3주 휴재
  {
    id: "2026-11-01-anwonjalbu",
    date: "2026-11-01T00:00:00+09:00",
    allDay: true,
    title: "[안원잘부] 원이를 찾아서 (특별편)",
    i18n: { ja: "[안원잘부] ウォニを探して（特別編）", en: "[안원잘부] Finding Woni (special)" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다 · 이후 약 3주 휴재(컴백 활동·연말 무대 준비)",
    link: "https://www.youtube.com/watch?v=Ky4R8o5cTKQ",
  },
  // 원이 유튜브 채널 고정 댓글 공지(운영자 제보 캡처, 2026-12-01): "원스트라다무스 영상은 12/6(일) 17시에 공개". 영상 주소는 공개 전이라 채널로 연결
  {
    id: "2026-12-06-anwonjalbu",
    date: "2026-12-06T17:00:00+09:00",
    title: "[안원잘부] 원스트라다무스",
    i18n: { ja: "[안원잘부] ウォンストラダムス", en: "[안원잘부] Wonstradamus" },
    type: "content",
    place: "유튜브 안녕하세요원이입니다잘부탁드립니다",
    link: "https://www.youtube.com/@helloiamwoninicetomeetyou",
  },
];

/**
 * 안원잘부 예상 업로드: 솔파스튜디오 공지(2026-10 초) "연말까지 매주 금요일을 목표로 하되, 상황에 따라 주기와 요일이 바뀔 수 있음".
 * 11월 공지(2026-10-26 채널 고정 댓글): 다음 영상은 11/3 또는 11/6, 그 뒤 약 3주 휴재 → 예상은 12월 첫 금요일부터.
 * 이 기간의 금요일마다 "미확정" 일정으로 달력에 자동 표시됩니다(lib/schedule.ts).
 * 지난 날짜와, 그 주에 실제 업로드([안원잘부] 일정)가 이미 적혀 있는 주는 자동으로 빠집니다.
 */
export const anwonjalbuPlan = {
  from: "2026-11-28",
  until: "2026-12-31",
  link: "https://www.youtube.com/post/UgkxYZhaOWAFY3P8Zb6YbEYPXX7_lEb6kR61",
};
