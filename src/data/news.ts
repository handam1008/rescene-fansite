import type { Locale } from "@/i18n/config";

/**
 * 홈 맨 위 소식 띠. until 이 지나면 저절로 안 보임 (생략하면 계속 표시).
 * 숫자는 공식 집계가 아니면 "집계 중"이라고 꼭 적기
 */
export type NewsItem = {
  id: string;
  emoji: string;
  text: Record<Locale, string>;
  /** 작게 덧붙이는 말 (출처·집계 중 등) */
  note?: Record<Locale, string>;
  href?: string;
  until?: string;
  /** 이 시각부터 보임 (생략하면 바로). 홈은 10분마다 다시 만들어서 최대 10분 늦게 뜰 수 있음 */
  from?: string;
  /** 멤버 slug: 누르면 이동 대신 그 멤버 생일 롤링페이퍼 쪽지가 날아가는 모션 (BirthdayLettersBanner) */
  letters?: string;
  /** true 면 홈 맨 위(대문 사진보다 위)에 따로 표시 */
  pin?: boolean;
};

export const news: NewsItem[] = [
  {
    // 한터 뮤직 어워즈 투표 안내 (2026-12-20 운영자 요청, 리센느 음원총공팀 X 공지 캡처): 인기상은 1위만 수상이라 표를 나누지 말고 후즈팬 '본상 투표 1차'(12/18 11시~12/31)에 집중. 마감까지 맨 위 고정
    id: "2026-hma-vote-focus",
    emoji: "🚨",
    text: {
      ko: "한터 뮤직 어워즈는 ‘본상 1차’ 투표에 모아 주세요! 인기상 투표는 잠시 멈춰요",
      ja: "ハンターミュージックアワードは「本賞1次」投票に集中！人気賞への投票はいったんストップ",
      en: "Hanteo Music Awards: please put all votes into the Main Award round 1! Hold off on the Popularity Award",
    },
    note: {
      ko: "인기상은 1위만 받을 수 있어 표가 나뉘면 둘 다 놓칠 수 있어요 · 후즈팬 본상 투표 1차 ~12/31 · 주변 리마인에게도 알려 주세요 (리센느 음원총공팀 안내)",
      ja: "人気賞は1位のみ受賞のため、票が分かれると両方逃すかもしれません・Whosfan 本賞投票1次 ~12/31・周りのREMINEにも伝えてね（RESCENE音源総攻チーム案内）",
      en: "Only 1st place wins the Popularity Award, so splitting votes could cost us both · Whosfan Main Award vote round 1, until Dec 31 · Please tell other REMINEs too (RESCENE streaming team notice)",
    },
    href: "/votes",
    pin: true,
    until: "2027-01-01T00:00:00+09:00",
  },
  {
    // 원이 건강 응원 (2026-12-19 운영자 요청): 공식 공지(더뮤즈엔터테인먼트 X, 12/19)로 감기·발열 증세로 오늘 팬사인회 불참 확인. 쾌유 응원 띠, 맨 위 고정, 3일 표시
    id: "2026-woni-get-well",
    emoji: "🩷",
    text: {
      ko: "원이야, 아프지 마! 푹 쉬고 건강하게 다시 만나요",
      ja: "ウォニ、無理しないで！ゆっくり休んで、元気な姿でまた会おうね",
      en: "Woni, please don't be sick! Rest well and see you again soon, healthy",
    },
    note: {
      ko: "감기·발열 증세로 오늘 팬사인회 불참 (공식 공지 12/19) · 모두 따뜻한 응원 보내 주세요",
      ja: "風邪・発熱の症状により本日のサイン会は欠席（公式告知 12/19）・みんなで温かい応援を送ろう",
      en: "Missing today's fansign due to a cold and fever (official notice, Dec 19) · Let's send her warm wishes",
    },
    pin: true,
    until: "2026-12-22T00:00:00+09:00",
  },
  {
    // 추천인 티켓 이벤트 당첨 발표 (2026-12-19 유튜브 라이브 핀볼 추첨). 당첨자는 3일(12/22) 안에 문의로 배송 정보를 보내야 하고, 없으면 다음 순번(data/event-winners.ts)
    id: "2026-referral-event-winners",
    emoji: "🎉",
    text: {
      ko: "축하드려요! 꼬맹메이님, 리센느영원히님 앨범 당첨!",
      ja: "おめでとうございます！꼬맹메이さん、리센느영원히さんがアルバム当選！",
      en: "Congratulations to 꼬맹메이 and 리센느영원히 on winning the album!",
    },
    note: {
      ko: "리센느 PULSE 앨범 · 12/22(화)까지 문의로 배송 정보를 보내 주세요 · 없으면 다음 순번에게 넘어가요",
      ja: "RESCENE『PULSE』アルバム・12/22（火）までにお問い合わせで配送情報をお送りください・ない場合は次の順番の方へ",
      en: "RESCENE 'PULSE' album · Please send your shipping details via the contact page by Dec 22 · Otherwise it passes to the next in line",
    },
    href: "https://www.youtube.com/live/PKHiZLumkxo",
    pin: true,
    from: "2026-12-19T00:00:00+09:00",
    until: "2026-12-27T00:00:00+09:00",
  },
  {
    // 콘서트 티켓 사기 주의 (2026-12-11 운영자 요청): SNS 에 BLOOMING 콘서트 양도·되팔이 글이 많이 돌고 사기 피해 제보가 있음. 콘서트 끝날 때까지 맨 위 고정
    id: "2027-concert-ticket-scam-warning",
    emoji: "🚨",
    text: {
      ko: "콘서트 티켓 사기 주의! SNS 양도·되팔이 글은 대부분 사기예요",
      ja: "コンサートチケット詐欺に注意！SNSの譲渡・転売投稿はほとんどが詐欺です",
      en: "Beware of concert ticket scams! Most resale posts on social media are scams",
    },
    note: {
      ko: "선입금 요구·시세보다 싼 표·급처는 의심하기 · 공식 예매처 밖 거래는 보호받기 어려워요",
      ja: "先払いの要求・相場より安いチケット・急ぎの処分は疑って・公式販売元以外の取引は保護されにくいです",
      en: "Be wary of upfront payment, below-market prices and urgent sales · Deals outside the official seller are hard to protect",
    },
    href: "/schedule",
    pin: true,
    until: "2027-02-22T00:00:00+09:00",
  },
  {
    // 포카 도감 개편 공지 (2026-12-08): 사진으로 포카 찾기(브라우저 AI) + 도감에 없는 카드 제보 + 분류(특전·팬싸 등). 맨 위 고정, 2주 표시
    id: "2026-pokedex-renewal",
    emoji: "📸",
    text: {
      ko: "포카 도감 전격 개편! 사진만 찍으면 AI가 내 포카를 찾아 줘요",
      ja: "トレカ図鑑を大幅リニューアル！写真を撮るだけでAIが自分のトレカを探します",
      en: "Big pokedex update! Snap a photo and AI finds your photocard",
    },
    note: {
      ko: "특전·팬싸 분류 추가 · 도감에 없는 카드는 바로 제보 · 사진은 기기 밖으로 안 나가요",
      ja: "特典・サイン会の分類を追加・図鑑にないカードはその場で報告・写真は端末の外に出ません",
      en: "New benefit & fansign categories · Report missing cards right away · Your photo never leaves your device",
    },
    href: "/photocards/scan",
    pin: true,
    until: "2026-12-22T00:00:00+09:00",
  },
  {
    // 앨범 이벤트 참여 감사 인사 (2026-12-19 운영자 요청: 홈의 '나와 닮은 멤버' 테스트 띠를 내리고 그 자리에). 1주 표시
    id: "2026-referral-event-thanks",
    emoji: "💜",
    text: {
      ko: "이벤트에 참여해 주신 모든 분들 감사드려요!",
      ja: "イベントに参加してくださった皆さん、ありがとうございました！",
      en: "Thank you to everyone who joined the event!",
    },
    note: {
      ko: "사이트가 더 알려지면 다시 한번 이벤트를 열게요 · 많은 홍보 부탁드려요!!",
      ja: "サイトがもっと広まったら、またイベントを開きます・たくさんの拡散をお願いします！！",
      en: "When the site grows, we'll hold another event · Please help spread the word!!",
    },
    pin: true,
    until: "2026-12-27T00:00:00+09:00",
  },
  {
    // 스타뉴스 단독 보도(2026-11-26 12:20, 운영자 제보 캡처로 확인): 미나미, 2026 MBC 방송연예대상 MC (전현무·장도연과 함께).
    // MBC 공식 발표 전이라 "보도" 로 표기. 시상식 날짜는 아직 미확인이라 안 적음. 3일 표시
    id: "2026-minami-mbc-entertainment-awards-mc",
    emoji: "🎙️",
    text: {
      ko: "미나미, 2026 MBC 방송연예대상 MC 발탁! (보도)",
      ja: "ミナミ、2026 MBC放送芸能大賞のMCに抜擢！（報道）",
      en: "Minami to host the 2026 MBC Entertainment Awards! (report)",
    },
    note: {
      ko: "전현무·장도연과 함께 진행 · 스타뉴스 단독 (11/26)",
      ja: "チョン・ヒョンム、チャン・ドヨンと共に進行・スターニュース単独（11/26）",
      en: "Co-hosting with Jun Hyun-moo & Jang Do-yeon · Star News exclusive (Nov 26)",
    },
    href: "https://search.naver.com/search.naver?where=news&query=%EB%AF%B8%EB%82%98%EB%AF%B8%20MBC%20%EB%B0%A9%EC%86%A1%EC%97%B0%EC%98%88%EB%8C%80%EC%83%81%20MC",
    until: "2026-11-29T00:00:00+09:00",
  },
  {
    // 제나 생일 당일 (11/27 0시~24시): 롤링페이퍼 '편지 날려 보내기'(BirthdayLetterFlight) 공개와 같이 맨 위 고정
    id: "2026-zena-birthday-day",
    emoji: "🎂",
    text: {
      ko: "오늘은 제나 생일! 모인 편지를 제나에게 날려 보내요 💌",
      ja: "今日はジェナの誕生日！集まった手紙をジェナへ飛ばそう 💌",
      en: "It's Zena's birthday! Send everyone's letters flying to her 💌",
    },
    note: {
      ko: "이 띠를 누르면 리마인들의 편지가 제나에게 날아가요 · 쪽지는 11/30까지",
      ja: "この帯を押すとREMINEの手紙がジェナへ飛んでいきます・11/30まで",
      en: "Tap this banner to send REMINE's letters flying to Zena · Notes until Nov 30",
    },
    href: "/birthday/zena",
    letters: "zena",
    pin: true,
    from: "2026-11-27T00:00:00+09:00",
    until: "2026-11-28T00:00:00+09:00",
  },
  {
    // 미나미 생일 당일 (11/29 0시~24시)
    id: "2026-minami-birthday-day",
    emoji: "🎂",
    text: {
      ko: "오늘은 미나미 생일! 모인 편지를 미나미에게 날려 보내요 💌",
      ja: "今日はミナミの誕生日！集まった手紙をミナミへ飛ばそう 💌",
      en: "It's Minami's birthday! Send everyone's letters flying to her 💌",
    },
    note: {
      ko: "이 띠를 누르면 리마인들의 편지가 미나미에게 날아가요 · 쪽지는 12/2까지",
      ja: "この帯を押すとREMINEの手紙がミナミへ飛んでいきます・12/2まで",
      en: "Tap this banner to send REMINE's letters flying to Minami · Notes until Dec 2",
    },
    href: "/birthday/minami",
    letters: "minami",
    pin: true,
    from: "2026-11-29T00:00:00+09:00",
    until: "2026-11-30T00:00:00+09:00",
  },
  {
    // 운영자 공지: 11/21 기능 중단과 Supabase Pro 업그레이드 (갤러리 공지 글 84번). 맨 위 고정, 일주일
    id: "2026-11-22-server-upgrade-notice",
    emoji: "📢",
    text: {
      ko: "[공지] 11/21 사이트 일부 기능 중단 안내와 서버 업그레이드",
      ja: "[お知らせ] 11/21 サイト一部機能の停止とサーバーアップグレードについて",
      en: "[Notice] Partial outage on Nov 21 and our server upgrade",
    },
    note: {
      ko: "지금은 정상 이용 가능 · 불편을 드려 죄송해요 🙏",
      ja: "現在は通常どおり利用できます・ご不便をおかけしました 🙏",
      en: "Everything is working normally now · Sorry for the trouble 🙏",
    },
    href: "/board/84",
    pin: true,
    until: "2026-11-30T00:00:00+09:00",
  },
  {
    // 2026 MAMA AWARDS CHAPTER 1(11/20) 생방송 중 'Best of Next' 수상: 운영자 생방송 확인 + r/rescene 팬 게시글(2026-11-20). 맨 위 고정
    id: "2026-mama-best-next",
    emoji: "🏆",
    text: {
      ko: "리센느 2026 MAMA AWARDS 'Best of Next'상 수상! 축하해요 🎉",
      ja: "RESCENE、2026 MAMA AWARDS「Best of Next」賞受賞！おめでとう 🎉",
      en: "RESCENE wins 'Best of Next' at the 2026 MAMA AWARDS! Congratulations 🎉",
    },
    note: {
      ko: "11/20 CHAPTER 1 생방송 · 오사카 교세라 돔 · 축하 쪽지는 생일 롤링페이퍼에도 💌",
      ja: "11/20 CHAPTER 1 生放送・大阪 京セラドーム・お祝いメッセージは誕生日ローリングペーパーにも 💌",
      en: "Live on Nov 20, CHAPTER 1 · Kyocera Dome Osaka · Leave a note on the birthday rolling paper too 💌",
    },
    href: "https://www.youtube.com/live/Tnj3q1kTJrg",
    pin: true,
    until: "2026-11-21T00:00:00+09:00",
  },
  {
    // MAMA 생방송 대상 실시간 투표 예고 (votes.ts mama2026-live-fans-choice-of-the-year, 음원총공팀 공지 2026-11-20). 맨 위 고정, 오늘 밤까지만
    id: "2026-mama-live-vote-enhypen",
    emoji: "🗳️",
    text: {
      ko: "오늘 저녁 6시 MAMA 대상 실시간 투표! 엔하이픈에게 한 표 (연합)",
      ja: "今日18時 MAMA大賞リアルタイム投票！ENHYPENに一票（連合）",
      en: "MAMA Daesang live vote today at 6 PM KST! Vote ENHYPEN (ally vote)",
    },
    note: {
      ko: "Mnet Plus 앱 · 생방송 중에만 · 1기기 1계정 1표 · 광고 끝까지 보고 인증서 저장",
      ja: "Mnet Plusアプリ・生放送中のみ・1台1アカウント1票・広告を最後まで見て証明書を保存",
      en: "Mnet Plus app · during the live show only · 1 vote per account per device · watch the ad, save the certificate",
    },
    href: "/votes",
    pin: true,
    // 운영자 요청으로 오늘의 투표 체크리스트로 옮기고 띠는 내림 (2026-11-20 15시)
    until: "2026-11-20T15:00:00+09:00",
  },
  {
    // 추천인 티켓 이벤트 (/event, migration 0049·0054). 맨 위 고정. 12/13 23:59 마감 (11/29 에서 연장, 갤러리 일일 퀘스트 추가)
    id: "2026-birthday-referral-event",
    emoji: "🎟️",
    text: {
      ko: "이벤트 12/13까지 연장! 갤러리에서 추천하고 글만 써도 응모 티켓 🎟️",
      ja: "イベント12/13まで延長！ギャラリーでおすすめ・投稿するだけで応募チケット 🎟️",
      en: "Event extended to Dec 13! Earn tickets by upvoting and posting in the gallery 🎟️",
    },
    note: {
      ko: "리센느 PULSE 앨범 2명 · 하루 추천 5개 1장 · 내 글이 추천 5개 받으면 1장 · 출석 3일 1장 · 친구 초대 2장 · ~12/13",
      ja: "RESCENE『PULSE』アルバム2名・1日5件おすすめで1枚・投稿がおすすめ5件で1枚・3日出席で1枚・友だち招待で2枚・〜12/13",
      en: "RESCENE 'PULSE' album for 2 · 1 ticket for 5 upvotes a day · 1 per 5 upvotes received · 1 per 3 check-ins · 2 per friend · Until Dec 13",
    },
    href: "/event",
    pin: true,
    until: "2026-12-14T00:00:00+09:00",
  },
  {
    // 생일 롤링페이퍼 (/birthday, 0057 SQL). 이벤트 띠 바로 아래 고정. 제나 12/1·미나미 12/3 0시 마감 (data/birthday-papers.ts 와 같게)
    id: "2026-zena-minami-rolling-paper",
    emoji: "💌",
    text: {
      ko: "제나·미나미 생일 롤링페이퍼 오픈! 축하 쪽지 남겨 주세요",
      ja: "ジェナ・ミナミの誕生日ローリングペーパー公開！お祝いメッセージを",
      en: "Zena & Minami birthday rolling paper is open! Leave a note",
    },
    note: {
      ko: "제나 11/27 · 미나미 11/29 · 한 사람당 한 장 · 모인 쪽지는 리센느에게 전해 볼게요",
      ja: "ジェナ11/27・ミナミ11/29・1人1枚・集まったメッセージはRESCENEに届けてみます",
      en: "Zena Nov 27 · Minami Nov 29 · One note each · We'll try to deliver them to RESCENE",
    },
    href: "/birthday",
    pin: true,
    until: "2026-12-03T00:00:00+09:00",
  },
  {
    // 놀뭐 '95 서울가요제 최고 인기스타상 투표 (votes.ts hangout-95-seoul-festival-popularity, 2026-11-18 보도 기준)
    id: "2026-hangout-minami-popularity-vote",
    emoji: "🗳️",
    text: {
      ko: "놀뭐 '95 서울가요제 최고 인기스타상 투표! 미나미에게 한 표 💜",
      ja: "遊ぶなら何する？'95ソウル歌謡祭 最高人気スター賞投票！ミナミに一票 💜",
      en: "Vote Minami for Most Popular Star at Hangout with Yoo's '95 Seoul Song Festival 💜",
    },
    note: {
      ko: "11/18 09:00 ~ 11/25 23:50 · 누르면 MBC 투표 페이지로 바로 가요",
      ja: "11/18 9:00〜11/25 23:50・タップでMBC投票ページへ",
      en: "Nov 18, 9 AM – Nov 25, 11:50 PM KST · Tap to open MBC's vote page",
    },
    href: "https://m.imbc.com/wiz/ent/hangoutwithyoo/95gayo/",
    until: "2026-11-26T00:00:00+09:00",
  },
  {
    // 생일카페 목록: 리마인 팬페이지(remine.ing/cafe) 정리 기준 (2026-11-11 확인). 제나 11/27, 미나미 11/29
    id: "2026-zena-minami-birthday-cafes",
    emoji: "🎂",
    text: {
      ko: "제나(11/27)·미나미(11/29) 생일카페 14곳 열려요!",
      ja: "ジェナ（11/27）・ミナミ（11/29）の誕生日カフェ14か所！",
      en: "14 birthday cafés for Zena (Nov 27) & Minami (Nov 29)!",
    },
    note: {
      ko: "11/21~11/29 · 대부분 홍대(마포), 강남·부산도 · 장소·시간은 목록에서",
      ja: "11/21〜11/29・ほとんどが弘大（麻浦）、江南・釜山も・場所と時間はリストで",
      en: "Nov 21–29 · Mostly Hongdae (Mapo), plus Gangnam & Busan · See the list for places and hours",
    },
    href: "/cafes",
    until: "2026-11-30T00:00:00+09:00",
  },
  {
    // 인기가요 1위: 국제뉴스·톱스타뉴스 등 보도(2026-11-15), 2026-11-17 확인. 'With'로 더쇼·쇼챔피언·쇼! 음악중심·인기가요 1위 (음악방송 4관왕)
    id: "with-inkigayo-1-4wins",
    emoji: "🏆",
    text: {
      ko: "'With' 인기가요 1위! 음악방송 4관왕 🎉",
      ja: "『With』人気歌謡1位！音楽番組4冠 🎉",
      en: "'With' wins #1 on Inkigayo — 4 music show wins! 🎉",
    },
    note: {
      ko: "11/15 SBS 인기가요 · 더쇼·쇼챔피언·쇼! 음악중심·인기가요 · 'PULSE' 활동 마무리",
      ja: "11/15 SBS人気歌謡・THE SHOW・SHOW CHAMPION・SHOW! 音楽中心・人気歌謡・『PULSE』活動終了",
      en: "SBS Inkigayo, Nov 15 · The Show, Show Champion, Music Core & Inkigayo · 'PULSE' promotions wrapped",
    },
    href: "https://www.gukjenews.com/news/articleView.html?idxno=3752483",
    // 운영자 요청으로 11/18 에 내림 (원래 11/20)
    until: "2026-11-18T00:00:00+09:00",
  },
  {
    // 쿠팡플레이 공식 보도자료(2026-11-11)로 콘서트 확정, 2026-11-23 보도자료(쿠팡 뉴스룸 68924)로 예매 일정 공개.
    // 2027-02-19~21 서울 올림픽공원 올림픽홀. 회차 시간·가격은 아직 미공개. 일반 예매 다음 날까지 표시
    id: "2027-02-concert-report",
    emoji: "🎟️",
    text: {
      ko: "리센느 첫 단독 콘서트 예매 일정 공개! 선예매 12/10(목)·일반 12/11(금) 오후 8시",
      ja: "RESCENE初の単独コンサート、チケット日程発表！先行12/10（木）・一般12/11（金）20時",
      en: "RESCENE's first solo concert tickets: presale Dec 10 (Thu), general sale Dec 11 (Fri), 8 PM KST",
    },
    note: {
      ko: "쿠팡플레이 앱·와우회원 · 선예매는 REMINE 가입+사전 서베이 제출 · 회차별 1인 2매 · 공연 2027/2/19~21 올림픽홀",
      ja: "Coupang Playアプリ・WOW会員・先行はREMINE加入＋事前アンケート提出・各公演1人2枚まで・公演 2027/2/19〜21 オリンピックホール",
      en: "Coupang Play app, WOW members only · Presale: REMINE members who submitted the survey · Max 2 per show · Shows Feb 19–21, 2027 at Olympic Hall",
    },
    href: "https://news.coupang.com/archives/68924/",
    until: "2026-12-12T00:00:00+09:00",
  },
  {
    id: "with-melon-1",
    emoji: "🏆",
    text: {
      ko: "'With' 발매 2시간 만에 멜론 TOP100 1위! 🎉",
      ja: "『With』リリース2時間でMelon TOP100 1位！🎉",
      en: "'With' hits #1 on Melon TOP100 just 2 hours after release! 🎉",
    },
    note: {
      ko: "11/3 20:00 멜론 TOP100 기준 · 수록곡도 4·6위 · 1위 지키려면 스밍 계속!",
      ja: "11/3 20:00 Melon TOP100基準・収録曲も4・6位・1位キープはストリーミングで！",
      en: "Melon TOP100 as of Nov 3, 8 PM KST · B-sides at #4 and #6 · Keep streaming to stay #1!",
    },
    href: "/guide",
    until: "2026-11-05T00:00:00+09:00",
  },
];

export function currentNews(now: Date = new Date()) {
  return news.filter((n) => (!n.until || new Date(n.until) > now) && (!n.from || new Date(n.from) <= now));
}
