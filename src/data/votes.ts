import type { Vote } from "@/types";

/**
 * 투표 목록. 순서는 상관없습니다. 진행 중 → 예정 → 종료 순으로 자동 정렬되고,
 * endDate가 지나면 자동으로 "종료" 표시가 붙습니다.
 * 2026-10-26 기준 리센느 공식 X·MAMA 공식 X·언론 보도로 채웠습니다.
 */
export const votes: Vote[] = [
  {
    // D AWARDS 2027 베스트 그룹(여) 결선: OSEN(미주중앙일보 게재, 2026-12-09) 보도로 리센느 본선 상위 5팀 결선 진출 확인,
    // 기간은 스포츠경향(2026-11-17) 보도 기준 12/9 11:00 ~ 12/22 16:00 KST. 아이돌픽 앱, 팬 투표 100%. 하루 한도는 기사에 없어 적지 않음. 2026-12-17 확인
    // 시상식 장소: 사무국 발표(뉴스엔 2026-12-08)로 파리 → 2027-01-16 인천 남동체육관 변경, 투표는 그대로. 2026-12-18 반영
    id: "dawards2027-best-group-female-final",
    i18n: {
      ja: {
        awardName: "D AWARDS 2027 人気賞 決選投票",
        category: "ベストグループ（女性）",
        steps: ["アイドルピック（IDOLPICK）アプリを開きます。", "D AWARDS 2027 投票 →「ベストグループ（女性）」決選に入ります。", "RESCENE（리센느）を選んで投票します。"],
        note: "本選上位5組による決選で、ファン投票100%で決まります。1日の投票回数はアプリの案内を確認してください。授賞式は2027年1月16日、仁川（会場がパリから変更）。",
        alert: "12/22 16時（韓国時間）締め切り！毎日投票をお願いします。",
      },
      en: {
        awardName: "D AWARDS 2027 Popularity Award final vote",
        category: "Best Group (Female)",
        steps: ["Open the IDOLPICK (아이돌픽) app.", "Go to D AWARDS 2027 vote → Best Group (Female) final.", "Pick RESCENE (리센느) and vote."],
        note: "A final between the top 5 teams from the main round, decided 100% by fan votes. Check the app for the daily vote limit. Ceremony: Jan 16, 2027, Incheon (moved from Paris).",
        alert: "Closes Dec 22, 4 PM KST! Please vote every day.",
      },
    },
    awardName: "D AWARDS 2027 인기상 결선 투표",
    category: "베스트 그룹(여)",
    alert: "12/22 오후 4시 마감! 매일 투표해 주세요.",
    startDate: "2026-12-09T11:00:00+09:00",
    endDate: "2026-12-22T16:00:00+09:00",
    links: [{ label: "아이돌픽", url: "https://apps.apple.com/app/id1461429755" }],
    steps: ["아이돌픽 앱을 열어요.", "D AWARDS 2027 투표 → '베스트 그룹(여)' 결선으로 들어가요.", "리센느를 골라 투표해요."],
    note: "본선 상위 5팀이 겨루는 결선이고, 팬 투표 100%로 정해져요. 하루 투표 횟수는 앱 안내를 확인해 주세요. 시상식은 2027년 1월 16일 인천(파리에서 변경).",
  },
  {
    // D AWARDS 2027 아이돌픽 글로벌 초이스(여): OSEN(미주중앙일보 게재, 2026-12-09) 보도. 베스트 그룹 본선 상위 10팀 멤버 전원이 후보라 리센느 멤버도 후보.
    // 12/10 11:00 ~ 12/23 16:00 KST. 하루 한도는 기사에 없어 적지 않음. 2026-12-17 확인
    id: "dawards2027-global-choice-female",
    i18n: {
      ja: {
        awardName: "D AWARDS 2027 IDOLPICK グローバルチョイス",
        category: "グローバルチョイス（女性）",
        steps: ["アイドルピック（IDOLPICK）アプリを開きます。", "D AWARDS 2027 投票 →「グローバルチョイス（女性）」に入ります。", "RESCENEのメンバーを選んで投票します。"],
        note: "ベストグループ本選上位10組のメンバー全員が候補なので、RESCENEのメンバーも候補です。1日の投票回数はアプリの案内を確認してください。",
      },
      en: {
        awardName: "D AWARDS 2027 IDOLPICK Global Choice",
        category: "Global Choice (Female)",
        steps: ["Open the IDOLPICK (아이돌픽) app.", "Go to D AWARDS 2027 vote → Global Choice (Female).", "Pick a RESCENE member and vote."],
        note: "Every member of the top 10 Best Group teams is a candidate, so RESCENE's members are on the list. Check the app for the daily vote limit.",
      },
    },
    awardName: "D AWARDS 2027 아이돌픽 글로벌 초이스",
    category: "글로벌 초이스(여)",
    startDate: "2026-12-10T11:00:00+09:00",
    endDate: "2026-12-23T16:00:00+09:00",
    links: [{ label: "아이돌픽", url: "https://apps.apple.com/app/id1461429755" }],
    steps: ["아이돌픽 앱을 열어요.", "D AWARDS 2027 투표 → '글로벌 초이스(여)'로 들어가요.", "리센느 멤버를 골라 투표해요."],
    note: "베스트 그룹 본선 상위 10팀 멤버 전원이 후보라 리센느 멤버들도 후보예요. 하루 투표 횟수는 앱 안내를 확인해 주세요.",
  },
  {
    // 제41회 골든디스크어워즈 '골든디스크 최애돌 인기상': 스포츠경향·싱글리스트·톱스타뉴스 보도(2026-12-08 확인) 기준.
    // 12/8 0시 ~ 2027-01-03 23:30 KST. 리센느는 본상 부문 후보. 매일 부문별 하트 순위로 점수 → 누적 합산, 투표 100%. 하루 한도는 기사에 없어 적지 않음
    id: "gda41-choeaedol-popularity-2027",
    i18n: {
      ja: {
        awardName: "第41回ゴールデンディスクアワード「ゴールデンディスク CHOEAEDOL 人気賞」",
        category: "本賞部門",
        steps: ["CHOEAEDOL（최애돌）アプリを開きます。", "ゴールデンディスクアワードの投票ページ、またはRESCENEのコミュニティでハートを使って投票します。"],
        note: "毎日の部門別ハート順位で点数がつき、最終日までの累積点数で決まります（投票100%）。毎日少しずつでも続けるのが大事！授賞式は2027年1月9〜10日、ハノイ。",
      },
      en: {
        awardName: "41st Golden Disc Awards — Golden Disc CHOEAEDOL Popularity Award",
        category: "Bonsang category",
        steps: ["Open the CHOEAEDOL (최애돌) app.", "Vote with hearts on the Golden Disc Awards vote page or in RESCENE's community."],
        note: "Points are given each day by the daily heart ranking per category, and the total at the end decides the winner (100% fan vote). Voting a little every day matters! Ceremony: Jan 9–10, 2027, Hanoi.",
      },
    },
    awardName: "제41회 골든디스크어워즈 '골든디스크 최애돌 인기상'",
    category: "본상 부문",
    startDate: "2026-12-08T00:00:00+09:00",
    endDate: "2027-01-03T23:30:00+09:00",
    links: [{ label: "최애돌", url: "https://play.google.com/store/apps/details?id=net.ib.mn" }],
    steps: ["최애돌 앱을 열어요.", "골든디스크어워즈 투표 페이지나 리센느 커뮤니티에서 하트로 투표해요."],
    note: "매일 부문별 하트 순위로 점수가 쌓이고, 마지막 날까지 누적 점수로 결정돼요(팬 투표 100%). 하루도 빠지지 않는 게 중요해요! 시상식은 2027년 1월 9~10일 하노이.",
  },
  {
    // 멜론 주간인기상 12월 1주차: 멜론 모바일 투표 화면(운영자 제보 캡처, 2026-12-01 오전 9:03 확인) 기준. 11/30 투표 시작, 화면 남은 시간 5일 14:56 → 12/6 밤 마감으로 계산.
    // 하루 투표 횟수·시작 시각은 화면에 없어서 적지 않음. 득표 수·순위는 계속 바뀌어서 적지 않음 (곡: With)
    id: "melon-weekly-popular-2026-12-w1",
    i18n: {
      ja: {
        awardName: "Melon 週間人気賞（12月第1週）",
        category: "週間人気賞 投票",
        steps: ["Melonのアプリまたはモバイルサイトを開き、週間人気賞のページに入ります。", "RESCENE（리센느）の「投票する」を押して投票します。"],
        note: "1日の投票回数と開始時刻は、投票画面の案内を確認してください。締切は画面のカウントダウンから計算した12/6の夜です。",
      },
      en: {
        awardName: "Melon Weekly Popularity Award (Dec, week 1)",
        category: "Weekly Popularity Award vote",
        steps: ["Open the Melon app or mobile site and go to the Weekly Popularity Award page.", "Tap 'Vote' on RESCENE (리센느)."],
        note: "Check the vote screen for the daily vote limit and start time. The closing time (night of Dec 6) is worked out from the on-screen countdown.",
      },
    },
    awardName: "멜론 주간인기상 (12월 1주차)",
    category: "주간인기상 투표",
    startDate: "2026-11-30T00:00:00+09:00",
    startUnknown: true,
    endDate: "2026-12-06T23:59:00+09:00",
    links: [{ label: "멜론", url: "https://www.melon.com/" }],
    steps: ["멜론 앱(또는 모바일 웹)에서 주간인기상 페이지로 들어가요.", "리센느의 '투표하기'를 눌러 투표해요."],
    note: "하루 투표 횟수와 시작 시각은 투표 화면 안내를 확인해 주세요. 마감은 화면의 남은 시간으로 계산한 12/6 밤이에요.",
  },
  {
    // KBS N 브랜드어워즈 2026 K-POP 대상 1위 결정전: THE FAN(thefan.kr) 공식 인스타 게시물(운영자 제보 캡처, 2026-11-28 확인) 기준.
    // 오늘 23:59 마감. 시작 시각·하루 투표 횟수·앱 안의 정확한 경로는 게시물에 없어 투표 화면 안내를 따르도록 적음. 표 수는 계속 바뀌어서 적지 않음
    id: "kbsn-brand-awards-2026-kpop-daesang-final",
    i18n: {
      ja: {
        awardName: "KBS N ブランドアワーズ 2026",
        category: "K-POP 大賞 1位決定戦（THE FAN 公式投票アプリ）",
        steps: ["THE FAN アプリを開き、KBS N ブランドアワーズ 2026 の K-POP 大賞の投票に入ります。", "RESCENE（리센느）に投票します。"],
        note: "開始時刻や1日の投票回数は、投票画面の案内を確認してください。",
        alert: "今夜23:59締切、最終日です！最後まで THE FAN アプリで投票をお願いします。",
      },
      en: {
        awardName: "KBS N Brand Awards 2026",
        category: "K-POP Daesang — final for #1 (THE FAN official voting app)",
        steps: ["Open the THE FAN app and go to the KBS N Brand Awards 2026 K-POP Daesang vote.", "Vote for RESCENE (리센느)."],
        note: "Check the vote screen for the start time and the daily vote limit.",
        alert: "Last day — closes tonight at 23:59 KST! Please vote on the THE FAN app until the end.",
      },
    },
    awardName: "KBS N 브랜드어워즈 2026",
    category: "K-POP 대상 1위 결정전 (THE FAN 공식 투표앱)",
    alert: "오늘 밤 23:59 마감, 마지막 날이에요! 끝까지 THE FAN 앱에서 투표해 주세요.",
    startDate: "2026-11-28T00:00:00+09:00",
    startUnknown: true,
    endDate: "2026-11-28T23:59:00+09:00",
    links: [{ label: "THE FAN 공식 인스타", url: "https://www.instagram.com/thefan.kr/" }],
    steps: ["THE FAN 앱을 열고 KBS N 브랜드어워즈 2026 K-POP 대상 투표로 들어가요.", "리센느를 선택해 투표해요."],
    note: "시작 시각과 하루 투표 횟수는 투표 화면 안내를 확인해 주세요.",
  },
  {
    // ASEA 2027 본선 1차 투표: 싱글리스트·뉴스엔 보도(2026-11-26) + 포도알 공식 공지 이미지(운영자 제보) 기준. 11/26 11:00 ~ 12/13.
    // 마감 시각은 보도에 없어서 12/13 23:59 로 표시하고 앱 공지 확인 안내. 3개 앱 합산 → 상위 20팀이 2차(12/17~1/3, 뉴스엔), 시상식은 2027년 1월 타이베이
    id: "asea2027-round1-best-group-female",
    i18n: {
      ja: {
        awardName: "ASEA 2027（アジアスターエンターテイナーアワード）本選1次投票",
        category: "ザ・ベストグループ（女性）",
        steps: [
          "アイドルチャンプ・Mubeat・podoal のどれか（全部でもOK）のアプリを開きます。",
          "ASEA 2027 投票 →「ザ・ベストグループ（女性）」部門に入ります。",
          "RESCENE（리센느）を選んで投票します。アプリごとに別々に投票できます。",
        ],
        note: "1アカウントあたり各部門1日最大200票。3つのアプリの合計で集計され、上位20組が2次投票（12/17〜1/3）へ。締切時刻はアプリの告知を確認してください。結果は asea.kr で見られます。",
        alert: "上位20組に入らないと2次投票に進めません！12/13まで毎日3つのアプリで投票をお願いします。",
      },
      en: {
        awardName: "ASEA 2027 (Asia Star Entertainer Awards) main vote, round 1",
        category: "The Best Group (Female)",
        steps: [
          "Open IDOLCHAMP, Mubeat or podoal (or all three).",
          "Go to ASEA 2027 vote → 'The Best Group (Female)'.",
          "Pick RESCENE and vote. You can vote separately in each app.",
        ],
        note: "Up to 200 votes per account per category per day. Votes from the 3 apps are added up and the top 20 go to round 2 (Dec 17 – Jan 3). Check each app for the exact closing time. Results at asea.kr.",
        alert: "Only the top 20 make round 2! Please vote every day on all 3 apps until Dec 13.",
      },
    },
    awardName: "ASEA 2027 (아시아스타엔터테이너어워즈) 본선 1차 투표",
    category: "더 베스트 그룹(여)",
    alert: "상위 20팀 안에 들어야 2차 투표에 올라가요! 12/13까지 매일 앱 3곳에서 투표해 주세요.",
    startDate: "2026-11-26T11:00:00+09:00",
    endDate: "2026-12-13T23:59:00+09:00",
    links: [
      { label: "아이돌챔프", url: "https://www.idolchamp.co.kr/" },
      { label: "뮤빗", url: "https://www.mubeat.tv/" },
      { label: "포도알", url: "https://www.podoal.com/" },
      { label: "ASEA 공식", url: "https://asea.kr/" },
    ],
    steps: [
      "아이돌챔프·뮤빗·포도알 중 하나(셋 다 해도 돼요) 앱을 열어요.",
      "ASEA 2027 투표 → '더 베스트 그룹(여)' 부문으로 들어가요.",
      "리센느를 골라 투표해요. 앱마다 따로 투표할 수 있어요.",
    ],
    note: "계정당 각 부문 하루 최대 200표. 앱 3곳 표를 합쳐서 상위 20팀이 2차 투표(12/17~1/3)로 가요. 마감 시각은 앱 공지를 확인해 주세요. 결과는 asea.kr 에서 볼 수 있어요.",
  },
  {
    // 리센느 음원총공팀(@ResceneStream) 공지(2026-11-20): MAMA 1일 차 생방송 중 FANS' CHOICE OF THE YEAR(대상) 실시간 투표는 엔하이픈과 연합.
    // 끝나는 시각은 방송 종료라 정확한 시각이 공지되지 않음 → 그날 밤까지로 표시. 세부 방법·인증은 총공팀 추가 공지를 따름
    id: "mama2026-live-fans-choice-of-the-year",
    i18n: {
      ja: {
        awardName: "2026 MAMA AWARDS リアルタイム投票",
        category: "FANS' CHOICE OF THE YEAR（大賞）· ENHYPENと連合",
        steps: ["Mnet Plusアプリ → MAMAリアルタイム投票ページに入ります。", "ENHYPEN（エンハイプン）を選びます。（RESCENEとの連合投票）", "広告を最後まで見て投票し、投票証明書をダウンロードします。"],
        note: "1台1アカウントにつき1票。複数の端末があれば端末ごとに投票できます。詳しい方法と認証は音源総攻撃チームが追って告知します。",
        alert: "生放送中だけ投票できます！今日（11/20）18時から。ENHYPENに投票してください。",
      },
      en: {
        awardName: "2026 MAMA AWARDS live vote",
        category: "FANS' CHOICE OF THE YEAR (Daesang) · allied with ENHYPEN",
        steps: ["Mnet Plus app → open the MAMA live vote page.", "Choose ENHYPEN (an ally vote with RESCENE).", "Watch the ad to the end, vote, and download your vote certificate."],
        note: "1 vote per account per device. If you have several devices, you can vote on each. Detailed steps and verification will be announced later by the streaming team.",
        alert: "Live-only vote! From today (Nov 20) 6 PM KST. Please vote for ENHYPEN.",
      },
    },
    awardName: "2026 MAMA AWARDS 실시간 투표",
    category: "FANS' CHOICE OF THE YEAR (대상) · 엔하이픈 연합",
    alert: "생방송 중에만 투표돼요! 오늘(11/20) 오후 6시부터, 엔하이픈을 선택해 주세요.",
    startDate: "2026-11-20T18:00:00+09:00",
    endDate: "2026-11-20T23:59:00+09:00",
    links: [
      { label: "Mnet Plus", url: "https://www.mnetplus.world/" },
      { label: "음원총공팀 X", url: "https://x.com/ResceneStream" },
    ],
    steps: [
      "Mnet Plus 앱 → MAMA 실시간 투표 페이지로 들어가요.",
      "ENHYPEN(엔하이픈)을 선택해요. (리센느 × 엔하이픈 연합 투표)",
      "광고를 끝까지 보고 투표한 뒤 투표 인증서를 다운받아요.",
    ],
    note: "1기기 1계정당 1표. 기기가 여러 대면 기기마다 투표할 수 있어요. 세부 방법과 인증은 음원총공팀이 추후 다시 공지해요.",
    allies: [{ category: "FANS' CHOICE OF THE YEAR (대상)", team: "엔하이픈", i18n: { ja: "FANS' CHOICE OF THE YEAR（大賞）", en: "FANS' CHOICE OF THE YEAR (Daesang)" } }],
  },
  {
    // 놀면 뭐하니? '95 MBC 서울가요제 최고 인기스타상: 스타뉴스·스포탈코리아 보도(2026-11-18) 기준 11/18 09:00~11/25 23:50, MBC 공식 홈페이지.
    // 미나미는 'M' 팀으로 본선 합격(톱스타뉴스 등). 로그인·하루 횟수는 보도에 없어 투표 화면 안내를 따르도록 적음 (2026-11-18 확인)
    id: "hangout-95-seoul-festival-popularity",
    i18n: {
      ja: {
        awardName: "遊ぶなら何する？『'95 MBCソウル歌謡祭』最高人気スター賞",
        category: "ミナミ（Mチーム）",
        steps: ["下の「투표하러 가기（投票ページへ）」ボタンでMBCの最高人気スター賞投票ページを開きます。", "ミナミ（RESCENE）に投票します。"],
        note: "ログインの有無や1日の投票回数は投票画面の案内を確認してください。最多得票のアーティストが本選当日に最高人気スター賞を受賞します。",
        alert: "ミナミが1位になれるよう、締切（11/25 23:50）まで毎日投票をお願いします！",
      },
      en: {
        awardName: "Hangout with Yoo '95 MBC Seoul Song Festival — Most Popular Star",
        category: "Minami (Team M)",
        steps: ["Tap the '투표하러 가기 (Go vote)' button below to open MBC's Most Popular Star vote page.", "Vote for Minami (RESCENE)."],
        note: "Check the vote page for whether login is needed and how many times you can vote per day. The artist with the most votes wins the award on the day of the finals.",
        alert: "Let's get Minami to No.1 — please vote every day until Nov 25, 11:50 PM KST!",
      },
    },
    awardName: "놀면 뭐하니? '95 MBC 서울가요제 최고 인기스타상",
    category: "미나미 (M팀)",
    alert: "미나미가 1등 할 수 있게 마감(11/25 밤 11:50)까지 매일 한 표씩 부탁해요!",
    startDate: "2026-11-18T09:00:00+09:00",
    endDate: "2026-11-25T23:50:00+09:00",
    links: [
      { label: "투표하러 가기 (MBC)", url: "https://m.imbc.com/wiz/ent/hangoutwithyoo/95gayo/" },
      { label: "보도 기사", url: "https://www.sportalkorea.com/news/articleView.html?idxno=2025052909553710488" },
    ],
    steps: [
      "아래 '투표하러 가기' 버튼을 눌러 MBC '95 서울가요제 최고 인기스타상 투표 페이지로 가요.",
      "미나미(리센느)에게 투표해요.",
    ],
    note: "로그인이 필요한지, 하루에 몇 번 투표할 수 있는지는 투표 화면 안내를 확인해 주세요. 가장 많은 표를 받은 아티스트가 본선 당일 최고 인기스타상을 받아요.",
  },
  {
    // 쇼! 음악중심 971회 실시간 투표 (11/21 생방송). 리시안셔스 카페 공지(2026-11-21 "15:30 시작")·11/14 방법 기준.
    // 앱 투표(무료)를 먼저, 문자 투표는 유료라고 분명히 표시
    id: "musiccore-live-1121",
    i18n: {
      ja: { awardName: "SHOW! 音楽中心 リアルタイム投票", category: "第971回（11/21 生放送）", steps: ["【無料】Mubeatアプリ → MBC SHOW! 音楽中心 生放送アプリ投票 → RESCENEに投票します。", "【無料】MUNIVERSEアプリ → MBC SHOW! 音楽中心 生放送アプリ投票 → RESCENEに投票します。", "【有料・任意】韓国の携帯電話なら、#0505 に「리센느」とメッセージを送ると文字投票になります。"], note: "15:30から生放送中だけ投票できます。まずは無料のアプリ投票から！文字投票は有料（情報利用料あり）なので、できる人だけで大丈夫です。候補番号は放送画面の案内を確認してください。", alert: "今日15:30から生放送中だけ！無料のアプリ投票からお願いします。" },
      en: { awardName: "Show! Music Core live vote", category: "Episode 971 (Nov 21 live show)", steps: ["[Free] Mubeat app → MBC Show! Music Core live app vote → vote for RESCENE.", "[Free] MUNIVERSE app → MBC Show! Music Core live app vote → vote for RESCENE.", "[Paid, optional] With a Korean phone number, text '리센느' to #0505 for an SMS vote."], note: "Open only during the live show, from 3:30 PM KST. Start with the free app votes! SMS votes cost money (an information fee applies), so only if you can. Check the candidate number shown on screen.", alert: "Live-only from 3:30 PM KST today! Please start with the free app votes." },
    },
    awardName: "쇼! 음악중심 실시간 투표",
    category: "971회 (11/21 생방송)",
    alert: "오늘 오후 3시 30분부터 생방송 중에만! 무료 앱 투표부터 해 주세요.",
    startDate: "2026-11-21T15:30:00+09:00",
    endDate: "2026-11-21T16:30:00+09:00",
    links: [
      { label: "Mubeat", url: "https://www.mubeat.tv/" },
      { label: "리센느 공식 X", url: "https://x.com/RESCENEofficial" },
    ],
    steps: [
      "[무료] Mubeat 앱 → MBC 쇼! 음악중심 생방송 앱 투표 → 리센느에 투표해요.",
      "[무료] MUNIVERSE 앱 → MBC 쇼! 음악중심 생방송 앱 투표 → 리센느에 투표해요.",
      "[유료·선택] 문자 투표: #0505로 '리센느'라고 보내요.",
    ],
    note: "생방송 중에만 투표할 수 있어요. 무료 앱 투표 먼저! 문자 투표는 유료(정보이용료)라 할 수 있는 분만 해 주셔도 충분해요. 후보 번호는 방송 화면 안내를 확인해 주세요.",
  },
  {
    // 쇼! 음악중심 실시간 투표 (11/14 생방송). 방법은 리센느 공식 X의 음악중심 투표 공지 형식 기준. 오늘 후보 번호는 방송 화면 안내 확인
    id: "musiccore-live-with-1114",
    i18n: {
      ja: { awardName: "SHOW! 音楽中心 リアルタイム投票", category: "'With'（11/14 生放送）", steps: ["Mubeatアプリ → MBC SHOW! 音楽中心 生放送アプリ投票 → RESCENE『With』に投票します。", "MUNIVERSEアプリ → MBC SHOW! 音楽中心 生放送アプリ投票 → RESCENE『With』に投票します。", "韓国の携帯電話なら、#0505 に「리센느」とメッセージを送ると文字投票になります。"], note: "生放送中だけ投票できます。文字投票は有料（情報利用料あり）。候補番号で送る場合は放送画面の案内を確認してください。" },
      en: { awardName: "Show! Music Core live vote", category: "'With' (Nov 14 live show)", steps: ["Mubeat app → MBC Show! Music Core live app vote → vote for RESCENE 'With'.", "MUNIVERSE app → MBC Show! Music Core live app vote → vote for RESCENE 'With'.", "With a Korean phone number, text '리센느' to #0505 for an SMS vote."], note: "Voting is open only during the live show. SMS votes are paid (an information fee applies). If you vote by candidate number, check the number shown on screen." },
    },
    awardName: "쇼! 음악중심 실시간 투표",
    category: "'With' (11/14 생방송)",
    alert: "생방송 중에만 투표돼요! 지금 바로 해 주세요.",
    startDate: "2026-11-14T15:15:00+09:00",
    endDate: "2026-11-14T16:30:00+09:00",
    links: [
      { label: "Mubeat", url: "https://www.mubeat.tv/" },
      { label: "리센느 공식 X", url: "https://x.com/RESCENEofficial" },
    ],
    steps: [
      "Mubeat 앱 → MBC 쇼! 음악중심 생방송 앱 투표 → 리센느 'With'에 투표해요.",
      "MUNIVERSE 앱 → MBC 쇼! 음악중심 생방송 앱 투표 → 리센느 'With'에 투표해요.",
      "문자 투표: #0505로 '리센느'라고 보내요.",
    ],
    note: "생방송 중에만 투표할 수 있어요. 문자 투표는 유료예요(정보이용료가 붙어요). 후보 번호로 보내려면 방송 화면에 나오는 번호를 확인해 주세요.",
  },
  {
    // 해외 팬 디스코드 공지(2026-11-10): 인기가요 사전투표 LiNC, 방송 중 실시간 투표 Higher
    id: "inkigayo-prevote-with-1115",
    i18n: {
      ja: { awardName: "SBS人気歌謡 事前投票", category: "'With'（11/15放送）", steps: ["LiNCアプリでSBS人気歌謡の事前投票を開き、RESCENE『With』に投票します。", "1アカウント1日10票。毎日投票してください。"], note: "放送中のリアルタイム投票：11/15（日）15:30ごろ、Higherアプリで1アカウント5票。" },
      en: { awardName: "SBS Inkigayo pre-vote", category: "'With' (Nov 15 show)", steps: ["Open the SBS Inkigayo pre-vote in the LiNC app and vote for RESCENE 'With'.", "10 votes per account per day — vote every day."], note: "Live vote during the show: Sun Nov 15 around 3:30 PM KST, 5 votes per account in the Higher app." },
    },
    awardName: "SBS 인기가요 사전투표",
    category: "'With' (11/15 방송)",
    startDate: "2026-11-09T12:00:00+09:00",
    endDate: "2026-11-13T23:59:00+09:00",
    links: [{ label: "LiNC", url: "https://www.stayge.io/linc" }],
    steps: [
      "LiNC 앱에서 SBS 인기가요 사전투표를 열고 RESCENE(리센느) 'With'에 투표해요.",
      "계정당 하루 10표. 매일 투표해 주세요.",
    ],
    note: "방송 중 실시간 투표: 11/15(일) 오후 3시 30분쯤, Higher 앱에서 계정당 5표.",
  },
  // ── 'With' 음악방송 사전투표 (리센느 음원총공팀 @ResceneStream 통합 공지, 2026-11-09 기준) ──
  {
    id: "musicbank-prevote-with",
    i18n: {
      ja: { awardName: "ミュージックバンク 事前投票", category: "'With' 1位候補", steps: ["Coogoongアプリをインストールしてログインします。", "無料のコインをできるだけ集めておきます。", "投票が始まってもすぐには投票せず、総攻撃チームのお知らせがあるまで待ちます。", "お知らせが出たら、指示どおりの時間にRESCENEへ投票します。"], note: "無制限投票ですが、1回500票まで・次の投票まで10分のクールタイムがあります。そのため締切直前にまとめて投票するのが難しく、総攻撃チームは複数アカウントに分けてチャージしておくことを勧めています。有料チャージはストア → パッケージタブの月間パッケージ（月1回限定）が一番お得です。", alert: "予測2位です！投票が開いてもすぐ投票せず、総攻撃チームのお知らせまで待ってください。事前投票は1位2000点、それ以下は比率で点数が付くので、1位を狙うには事前投票に集中する必要があります。" },
      en: { awardName: "Music Bank pre-vote", category: "'With' for No.1", steps: ["Install the Coogoong app and log in.", "Collect as many free coins as you can.", "Don't vote as soon as voting opens — wait for the streaming team's notice.", "When the notice comes, vote for RESCENE at the time it says."], note: "Voting is unlimited, but each vote is capped at 500 with a 10-minute cooldown, so it's hard to pour in votes right before the deadline. The streaming team suggests spreading your charges across multiple accounts. For paid charges, the monthly package (once a month) under Store → Package is the cheapest.", alert: "We're predicted 2nd! Don't vote right away when it opens — wait for the streaming team's notice. The No.1 in the pre-vote gets 2,000 points and the rest get points by ratio, so we need to focus on this pre-vote to aim for No.1." },
    },
    awardName: "뮤직뱅크 사전투표",
    category: "'With' 1위 후보",
    alert: "예측 2위예요! 투표가 열려도 바로 투표하지 말고 총공팀 공지가 있을 때까지 기다려 주세요. 사전투표는 1위 2000점, 그 아래는 비율로 점수를 받아서 1위를 노리려면 사전투표에 화력을 모아야 해요.",
    startDate: "2026-11-08T15:00:00+09:00",
    endDate: "2026-11-11T10:59:00+09:00",
    links: [
      { label: "쿠궁 (Coogoong)", url: "https://coogoong.com/" },
      { label: "음원총공팀 X", url: "https://x.com/ResceneStream" },
    ],
    steps: [
      "쿠궁(Coogoong) 앱을 설치하고 로그인해요.",
      "무료 재화를 최대한 모아 둬요.",
      "투표가 열려도 바로 투표하지 말고 총공팀 공지가 나올 때까지 기다려요.",
      "공지가 나오면 안내한 시간에 RESCENE(리센느)에 투표해요.",
    ],
    note: "무제한 투표지만 1회 500표 제한, 다음 투표까지 10분 쿨타임이 있어요. 그래서 마감 직전에 몰아서 투표하기 어려워, 총공팀은 여러 계정에 나눠 충전해 두기를 권해요. 유료 충전은 스토어 → 패키지 탭의 월간 패키지(월 1회 한정)가 가장 저렴해요.",
  },
  {
    id: "showchampion-prevote-with",
    i18n: {
      ja: { awardName: "SHOW CHAMPION 事前投票", category: "'With'", steps: ["IdolChampアプリでRESCENEに投票します。", "期間のあるチャムシム（タイムチャムシムなど）を中心に使います。"], note: "総攻撃チームによると、音源・音盤・MV再生数などの事前集計点数は十分に確保されていて、無理な課金をしてまで投票1位を取る必要はありません。他の候補との差が開きすぎないようにだけ維持してください。" },
      en: { awardName: "Show Champion pre-vote", category: "'With'", steps: ["Vote for RESCENE in the IdolChamp app.", "Mainly use time-limited currency such as Time ChamSim."], note: "According to the streaming team, RESCENE already has enough pre-tallied points (streaming, album sales, MV views), so there's no need to spend money to win the vote. Just keep the gap with other candidates from getting too big." },
    },
    awardName: "쇼챔피언 사전투표",
    category: "'With'",
    startDate: "2026-11-08T00:00:00+09:00",
    startUnknown: true,
    endDate: "2026-11-09T14:59:00+09:00",
    links: [{ label: "아이돌챔프 (IdolChamp)", url: "https://idolchamp.co.kr/" }],
    steps: [
      "아이돌챔프(IdolChamp) 앱에서 RESCENE(리센느)에 투표해요.",
      "타임챔심처럼 기간이 있는 재화를 위주로 써요.",
    ],
    note: "총공팀 공지에 따르면 음원·음반·뮤비 조회수 등 사전 집계 점수가 충분히 확보돼 있어서, 무리한 현질로 투표 1위를 할 필요는 없어요. 다른 후보와 격차가 너무 크게 나지 않게만 유지해 주세요.",
  },
  {
    id: "theshow-prevote-with",
    i18n: {
      ja: { awardName: "THE SHOW 事前投票", category: "'With'", steps: ["BIGCアプリでRESCENEに投票します。", "すでに持っているコインと無料でもらえるコインだけを使います。"], note: "総攻撃チームによると、音源・音盤・ファンエンゲージメントなどの事前集計点数が十分に確保されているので、今回は無理な課金を控えて最小限の参加だけ維持してください。" },
      en: { awardName: "THE SHOW pre-vote", category: "'With'", steps: ["Vote for RESCENE in the BIGC app.", "Only use coins you already have and free coins."], note: "According to the streaming team, RESCENE already has enough pre-tallied points (streaming, album sales, fan engagement), so skip paid charges this time and just keep a minimal level of participation." },
    },
    awardName: "더쇼 사전투표",
    category: "'With'",
    startDate: "2026-11-08T00:00:00+09:00",
    startUnknown: true,
    endDate: "2026-11-09T10:00:00+09:00",
    links: [{ label: "빅크 (BIGC)", url: "https://www.bigc.im/" }],
    steps: [
      "빅크(BIGC) 앱에서 RESCENE(리센느)에 투표해요.",
      "이미 가진 재화와 무료로 얻을 수 있는 재화만 써요.",
    ],
    note: "총공팀 공지에 따르면 음원·음반·팬 인게이지먼트 등 사전 집계 점수가 충분히 확보돼 있어서, 이번에는 무리한 현질은 하지 말고 최소한의 참여만 유지해 주세요.",
  },
  {
    id: "mma2026-top10",
    i18n: { ja: {"awardName": "MMA 2026（メロンミュージックアワード）", "steps": ["Melonアプリをインストールしてログインします。（本人認証済みのアカウントのみ投票可能）", "画面下部または上部のMMAタブに入ります。", "「TOP10投票する」を押します。", "RESCENEを選んで投票します。"], "note": "1人1アカウント。TOP10は音源60%＋審査20%＋投票20%で決まります。"}, en: {"awardName": "MMA 2026 (Melon Music Awards)", "steps": ["Install the Melon app and log in. (Only identity-verified accounts can vote)", "Open the MMA tab at the bottom or top.", "Tap 'Vote TOP10'.", "Choose RESCENE and vote."], "note": "One account per person. TOP10 is decided by streaming 60% + judges 20% + votes 20%."} },
    awardName: "MMA 2026 (멜론뮤직어워드)",
    category: "TOP10",
    startDate: "2026-10-15T00:00:00+09:00",
    endDate: "2026-10-29T23:59:00+09:00",
    links: [{ label: "멜론", url: "https://www.melon.com/" }],
    steps: [
      "멜론 앱을 설치하고 로그인해요. (본인인증 완료 계정만 투표 가능)",
      "하단 또는 상단의 MMA 탭으로 들어가요.",
      "'TOP10 투표하기'를 눌러요.",
      "RESCENE(리센느)를 선택해 투표해요.",
    ],
    note: "1인 1계정. TOP10은 음원 60% + 심사 20% + 투표 20%로 결정돼요.",
  },
  {
    id: "mma2026-category",
    i18n: { ja: {"awardName": "MMA 2026（メロンミュージックアワード）", "category": "部門別投票", "steps": ["Melonアプリ → MMAタブ → 部門別投票に入ります。", "必須の3部門すべてに投票します：グローバルTOP10はRESCENE、残り2部門は下の連合チームへ。", "Melonの投票履歴をキャプチャして、連合認証ヘルパーで認証します。"], "note": "RESCENE音源総攻撃チーム（@ResceneStream）のお知らせに基づきます。連合は変わることがあるので、投票前にヘルパーサイトを確認してください。"}, en: {"awardName": "MMA 2026 (Melon Music Awards)", "category": "Category votes", "steps": ["Melon app → MMA tab → category voting.", "Vote in all 3 required categories: RESCENE for Global TOP10, and the ally teams below for the other two.", "Screenshot your Melon voting history and submit it on the ally verification helper."], "note": "Based on the RESCENE streaming team (@ResceneStream) notice. Allies can change, so check the helper site before voting."} },
    awardName: "MMA 2026 (멜론뮤직어워드)",
    category: "부문별 투표",
    startDate: "2026-10-30T00:00:00+09:00",
    endDate: "2026-11-13T23:59:00+09:00",
    links: [
      { label: "멜론", url: "https://www.melon.com/" },
      { label: "연합 인증 헬퍼 (음원총공팀)", url: "https://rescene-team.github.io/mama-vote/" },
    ],
    steps: [
      "멜론 앱 → MMA 탭 → 부문별 투표로 들어가요.",
      "필수 3개 부문을 모두 투표해요: 글로벌 TOP10은 RESCENE(리센느), 나머지 두 부문은 아래 연합 팀에게.",
      "멜론 투표 이력을 캡처해서 연합 인증 헬퍼에서 인증해요.",
    ],
    note: "리센느 음원총공팀(@ResceneStream) 공지 기준이에요. 연합은 바뀔 수 있으니 투표 전에 헬퍼 사이트를 확인해 주세요.",
    allies: [
      { category: "올해의 신인", team: "알파드라이브원", hashtag: "#리마인_앨리즈_함께달려", i18n: { ja: "今年の新人", en: "New Artist of the Year" } },
      { category: "올해의 베스트송", team: "코르티스 'RED RED'", i18n: { ja: "今年のベストソング", en: "Best Song of the Year" } },
    ],
  },
  {
    id: "mama2026-fans-choice-2",
    i18n: { ja: {"category": "FANS' CHOICE 女性部門 2次", "steps": ["Mnet Plusアプリをインストールしてログインします。", "2026 MAMA AWARDS → FANS' CHOICE → 女性部門に入ります。", "RESCENEに投票します。", "Xで #2026MAMAVOTE と #RESCENE の両方のハッシュタグを入れて投稿すると追加投票になります。（公開アカウントにつき1日1回）"], "note": "Mnet Plus 90%＋X 10%の合算。RESCENEの2次進出は、1次の結果発表後にMnet Plusで確認してください。", "alert": "投票前の広告はスキップせず最後まで見てください！途中でスキップすると投票が反映されないことがあります。毎日投票できます。"}, en: {"category": "FANS' CHOICE Female, round 2", "steps": ["Install the Mnet Plus app and log in.", "Go to 2026 MAMA AWARDS → FANS' CHOICE → Female.", "Vote for RESCENE.", "On X, post with both #2026MAMAVOTE and #RESCENE for an extra vote. (Once a day per public account)"], "note": "Mnet Plus 90% + X 10%. Check Mnet Plus after the round 1 results to see whether RESCENE advanced to round 2.", "alert": "Watch the ad before voting all the way through — don't skip! Skipping may mean your vote isn't counted. You can vote every day."} },
    awardName: "2026 MAMA AWARDS",
    category: "FANS' CHOICE 여자 부문 2차",
    // 게시판 제보(2026-10-31): 광고를 건너뛰면 투표가 안 들어간다는 점을 강조해 달라는 요청
    alert: "투표 전에 나오는 광고는 건너뛰지 말고 끝까지 봐 주세요! 중간에 건너뛰면 투표가 반영되지 않을 수 있어요. 매일 투표할 수 있어요.",
    startDate: "2026-10-28T18:00:00+09:00",
    endDate: "2026-11-08T23:59:00+09:00",
    links: [
      { label: "Mnet Plus", url: "https://www.mnetplus.world/" },
      { label: "X 인증 헬퍼 (음원총공팀)", url: "https://rescene-team.github.io/mama-vote/" },
    ],
    allies: [{ category: "연합 팀 투표", team: "앤더블 (AND2BLE)", hashtag: "#리마인과_앤클로의_HappyBloom", i18n: { ja: "連合チームへの投票", en: "Ally team vote" } }],
    steps: [
      "Mnet Plus 앱을 설치하고 로그인해요.",
      "2026 MAMA AWARDS → FANS' CHOICE → 여자 부문으로 들어가요.",
      "RESCENE(리센느)에 투표해요.",
      "X에서 #2026MAMAVOTE 와 #RESCENE 해시태그를 모두 넣어 글을 올리면 추가 투표가 돼요. (공개 계정당 하루 1회)",
    ],
    note: "Mnet Plus 90% + X 10% 합산. 리센느의 2차 진출 여부는 1차 결과 발표 후 Mnet Plus에서 확인해 주세요.",
  },
  {
    id: "mama2026-fans-choice-1",
    i18n: { ja: {"category": "FANS' CHOICE 女性部門 1次", "steps": ["Mnet Plusアプリ → 2026 MAMA AWARDS FANS' CHOICE 1次投票に入ります。", "ファンズチョイス女性部門 → RESCENEに投票します。"]}, en: {"category": "FANS' CHOICE Female, round 1", "steps": ["Mnet Plus app → open 2026 MAMA AWARDS FANS' CHOICE round 1.", "Fans' Choice Female → vote for RESCENE."]} },
    awardName: "2026 MAMA AWARDS",
    category: "FANS' CHOICE 여자 부문 1차",
    startDate: "2026-10-12T19:00:00+09:00",
    endDate: "2026-10-22T23:59:00+09:00",
    links: [{ label: "Mnet Plus", url: "https://www.mnetplus.world/" }],
    steps: [
      "Mnet Plus 앱 → 2026 MAMA AWARDS FANS' CHOICE 1차 투표로 들어가요.",
      "팬스 초이스 여자 → RESCENE(리센느)에 투표해요.",
    ],
  },
];
