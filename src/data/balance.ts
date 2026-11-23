import type { Locale } from "@/i18n/config";

/**
 * 홈 화면 "오늘의 밸런스 게임". 한국 시간 자정마다 아래 목록에서 다음 질문으로 바뀌고, 끝까지 가면 처음부터 다시.
 * 표는 원클릭 투표(0017 SQL)를 그대로 써서 질문 id 마다 따로 셈 (로그인 없이 기기당 1표, 다시 누르면 바꿈).
 * 순서 = 나오는 날짜 순서 (#1 = 11/4). 결과가 반반으로 갈릴 만한 질문을 앞쪽에.
 * 질문을 추가할 때는 목록 끝에 붙이기 (중간에 넣으면 그날부터 순서가 밀림).
 * 같은 질문의 id는 유지하고, 내용을 다른 질문으로 교체할 때는 새 id로 표·댓글을 분리하기.
 */
export type BalanceQuestion = {
  id: string;
  a: Record<Locale, string>;
  b: Record<Locale, string>;
};

type L = Record<Locale, string>;
const q = (id: string, a: L, b: L): BalanceQuestion => ({ id, a, b });

export const BALANCE_START = "2026-11-04";

export const balanceQuestions: BalanceQuestion[] = [
  q(
    "bal-comeback-cycle",
    { ko: "한 달에 한 번 컴백", ja: "毎月カムバック", en: "A comeback every month" },
    { ko: "1년에 한 번 정규 컴백", ja: "年に1回フルアルバム", en: "One full album a year" },
  ),
  q(
    "bal-memo-voice",
    { ko: "최애 손글씨 메모", ja: "推しの手書きメモ", en: "A handwritten note from your bias" },
    { ko: "최애 육성 음성 메시지", ja: "推しの肉声ボイスメッセージ", en: "A voice message from your bias" },
  ),
  q(
    "bal-song-or-face",
    { ko: "입덕 계기는 노래", ja: "沼ったきっかけは曲", en: "You became a fan because of the music" },
    { ko: "입덕 계기는 얼굴", ja: "沼ったきっかけはビジュアル", en: "You became a fan because of the visuals" },
  ),
  q(
    "bal-reborn-bias-or-favorite",
    { ko: "최애로 다시 태어나기", ja: "推しに生まれ変わる", en: "Be reborn as your bias" },
    { ko: "최애의 최애로 태어나기", ja: "推しの最推しに生まれ変わる", en: "Be reborn as your bias’s favorite person" },
  ),
  q(
    "bal-concert-seat",
    { ko: "콘서트 1열 혼자 가기", ja: "コンサート最前列に1人で", en: "Front row at a concert, alone" },
    { ko: "3층 꼭대기 친구랑 가기", ja: "3階の最後列に友達と", en: "Top of the 3rd floor, with friends" },
  ),
  q(
    "bal-group-or-personal-autograph",
    { ko: "멤버 전원 사인 앨범", ja: "メンバー全員のサイン入りアルバム", en: "An album signed by every member" },
    { ko: "최애가 내 이름을 적어준 사인 앨범", ja: "推しが私の名前を書いてくれたサイン入りアルバム", en: "An album signed by your bias with your name on it" },
  ),
  q(
    "bal-remember-name-or-hug",
    { ko: "최애가 내 이름 기억하기", ja: "推しが私の名前を覚えてくれる", en: "Your bias remembers your name" },
    { ko: "최애에게 안기지만 이후 나를 기억 못 하기", ja: "推しにハグしてもらえるけど、その後は私を覚えていない", en: "A hug from your bias, but they don’t remember you afterward" },
  ),
  q(
    "bal-stage-mistake",
    { ko: "무대에서 가사 까먹기", ja: "ステージで歌詞を忘れる", en: "Forget the lyrics on stage" },
    { ko: "무대에서 안무 틀리기", ja: "ステージで振付を間違える", en: "Mess up the choreo on stage" },
  ),
  q(
    "bal-pc-dent",
    { ko: "최애 포카인데 모서리 찍힘", ja: "推しトレカだけど角が折れてる", en: "Your bias's photocard, but with a bent corner" },
    { ko: "완벽한 상태인데 차애 포카", ja: "完璧な状態だけど2推しのトレカ", en: "A mint photocard, but of your second favorite" },
  ),
  q(
    "bal-name-or-letter",
    { ko: "최애가 내 닉네임 불러 주기", ja: "推しが私のニックネームを呼んでくれる", en: "Your bias says your nickname" },
    { ko: "최애가 내 팬레터 읽어 주기", ja: "推しが私のファンレターを読んでくれる", en: "Your bias reads your fan letter" },
  ),
  q(
    "bal-tease-or-sweet",
    { ko: "팬한테 장난 많이 치는 최애", ja: "ファンにいたずら好きな推し", en: "Bias who teases fans a lot" },
    { ko: "팬한테 다정하기만 한 최애", ja: "ファンにひたすら優しい推し", en: "Bias who's only sweet to fans" },
  ),
  q(
    "bal-spoiler",
    { ko: "컴백 스포 미리 다 보기", ja: "カムバのネタバレを全部見る", en: "See every comeback spoiler early" },
    { ko: "발매 순간까지 완전 차단", ja: "リリースまで完全シャットアウト", en: "Avoid everything until release" },
  ),
  q(
    "bal-ticket",
    { ko: "티켓팅 성공, 근데 시야제한석", ja: "チケット当選、でも見切れ席", en: "Got tickets, but obstructed view" },
    { ko: "1열인데 응원봉 놓고 옴", ja: "最前列なのにペンライトを忘れた", en: "Front row, but forgot your lightstick" },
  ),
  q(
    "bal-win-type",
    { ko: "음방 1위 10번", ja: "音楽番組1位を10回", en: "10 music show wins" },
    { ko: "음원 차트 1위 한 달", ja: "音源チャート1位を1か月", en: "#1 on the charts for a month" },
  ),
  q(
    "bal-goods",
    { ko: "굿즈로 방 꾸미기", ja: "グッズで部屋を飾る", en: "Decorate your room with merch" },
    { ko: "굿즈는 상자에 고이 보관", ja: "グッズは箱に大切に保管", en: "Keep merch safe in boxes" },
  ),
  q(
    "bal-random-pc",
    { ko: "최애 포카 1장 확정", ja: "推しトレカ1枚確定", en: "1 guaranteed bias photocard" },
    { ko: "랜덤 5장 (최애 나올 확률 반반)", ja: "ランダム5枚（推しが出る確率は半々）", en: "5 random cards (50% chance of your bias)" },
  ),
  q(
    "bal-fan-friends",
    { ko: "덕메(덕질 친구) 1명", ja: "推し活仲間1人", en: "One close fan friend" },
    { ko: "덕질 단톡방 100명", ja: "推し活グループ100人", en: "A 100-person fan group chat" },
  ),
  q(
    "bal-secret-fan",
    { ko: "덕질 당당하게 공개", ja: "推し活を堂々と公表", en: "Proudly open about being a fan" },
    { ko: "아무도 모르는 비밀 덕질", ja: "誰にも言わない秘密の推し活", en: "A secret fan nobody knows about" },
  ),
  q(
    "bal-stage-vibe",
    { ko: "무대에선 카리스마, 평소엔 허당", ja: "ステージではカリスマ、普段は天然", en: "Fierce on stage, clumsy off stage" },
    { ko: "무대에선 상큼, 평소엔 시크", ja: "ステージでは爽やか、普段はクール", en: "Bright on stage, chic off stage" },
  ),
  q(
    "bal-slang",
    { ko: "신조어 다 아는 최애", ja: "新語に詳しい推し", en: "Bias who knows all the slang" },
    { ko: "신조어 하나도 모르는 최애", ja: "新語を全く知らない推し", en: "Bias who knows zero slang" },
  ),
  // 2026-11-23 운영자 요청: 내일(#21)부터 더 웃긴 질문을 먼저. 아직 안 나온 #21~#26 은 뒤로 미룸(표 0개라 순서만 바꿈)
  q(
    "bal-gallery-or-search",
    { ko: "최애가 내 폰 사진첩 구경하기", ja: "推しが私のスマホのアルバムを見る", en: "Your bias scrolls through your photo gallery" },
    { ko: "최애가 내 검색 기록 구경하기", ja: "推しが私の検索履歴を見る", en: "Your bias reads your search history" },
  ),
  q(
    "bal-fan-account-found",
    { ko: "최애가 내 덕질 계정 발견", ja: "推しが私のオタ垢を発見", en: "Your bias finds your stan account" },
    { ko: "엄마가 내 덕질 계정 발견", ja: "母が私のオタ垢を発見", en: "Your mom finds your stan account" },
  ),
  q(
    "bal-live-comment-typo",
    { ko: "라이브에서 내 댓글 읽힘, 근데 오타 범벅", ja: "ライブで私のコメントが読まれる、でも誤字だらけ", en: "Your comment gets read on live, full of typos" },
    { ko: "완벽한 댓글인데 끝까지 안 읽힘", ja: "完璧なコメントなのに最後まで読まれない", en: "A perfect comment that never gets read" },
  ),
  q(
    "bal-alarm-ringtone",
    { ko: "평생 알람 소리가 최애 노래", ja: "一生アラーム音が推しの曲", en: "Your bias's song as your alarm forever" },
    { ko: "평생 벨소리가 최애 노래 (수업·회의 중에도)", ja: "一生着信音が推しの曲（授業・会議中も）", en: "Your bias's song as your ringtone forever (even in class)" },
  ),
  q(
    "bal-classmate-or-coworker",
    { ko: "최애랑 같은 반 짝꿍, 근데 시험 기간", ja: "推しと同じクラスの隣の席、でもテスト期間", en: "Bias is your desk mate, but it's exam week" },
    { ko: "최애랑 같은 알바, 근데 마감조", ja: "推しと同じバイト、でも閉店シフト", en: "Bias works your part-time job, on closing shift" },
  ),
  q(
    "bal-fanchant-rhythm",
    { ko: "응원법 완벽 마스터, 근데 박치", ja: "掛け声は完璧、でもリズム音痴", en: "Know every fanchant, but zero rhythm" },
    { ko: "응원법 하나도 모름, 근데 목청 최강", ja: "掛け声は全然知らない、でも声量は最強", en: "Know no fanchants, but the loudest voice" },
  ),
  q(
    "bal-live-miss",
    { ko: "음방 1위 순간 생방 놓치기", ja: "1位の瞬間の生放送を見逃す", en: "Miss the live moment of a win" },
    { ko: "생방은 봤는데 투표를 깜빡하기", ja: "生放送は見たのに投票を忘れる", en: "Watched live but forgot to vote" },
  ),
  q(
    "bal-tour",
    { ko: "월드투어, 근데 우리 나라 빠짐", ja: "ワールドツアー、でも自分の国はなし", en: "A world tour that skips your country" },
    { ko: "우리 나라 단독 콘서트, 근데 딱 300석", ja: "自分の国で単独公演、でも300席だけ", en: "A solo show in your country, only 300 seats" },
  ),
  q(
    "bal-korean",
    { ko: "한국어 완벽하게 알아듣기", ja: "韓国語が完璧にわかる", en: "Understand Korean perfectly" },
    { ko: "멤버들이 내 나라 말로 인사해 주기", ja: "メンバーが自分の国の言葉で挨拶してくれる", en: "Members greet you in your language" },
  ),
  q(
    "bal-selfie",
    { ko: "셀카 장인 최애", ja: "自撮り上手な推し", en: "Bias who's a selfie pro" },
    { ko: "셀카 똥손이라 더 귀여운 최애", ja: "自撮り下手でかわいい推し", en: "Bias whose bad selfies are cute" },
  ),
  q(
    "bal-title-or-bside",
    { ko: "평생 타이틀곡만 듣기", ja: "一生タイトル曲だけ聴く", en: "Only title tracks forever" },
    { ko: "평생 수록곡만 듣기", ja: "一生収録曲だけ聴く", en: "Only B-sides forever" },
  ),
  q(
    "bal-past-videos",
    { ko: "입덕 전 영상 전부 정주행", ja: "沼る前の動画を全部見る", en: "Binge every video from before you joined" },
    { ko: "앞으로 나올 영상만 보기", ja: "これからの動画だけ見る", en: "Only watch what comes next" },
  ),
  q(
    "bal-fansign-name",
    { ko: "팬싸에서 최애 앞에서 내 이름 까먹기", ja: "サイン会で推しの前で自分の名前を忘れる", en: "Forget your own name at a fansign" },
    { ko: "팬싸에서 최애 이름 잘못 부르기", ja: "サイン会で推しの名前を言い間違える", en: "Call your bias the wrong name at a fansign" },
  ),
  q(
    "bal-front-row-or-eye",
    { ko: "콘서트 1열인데 최애가 반대쪽만 봄", ja: "コンサート最前列なのに推しが反対側ばかり見る", en: "Front row, but bias only looks the other way" },
    { ko: "2층 맨 끝인데 최애랑 눈 마주침 (아마도)", ja: "2階の一番後ろなのに推しと目が合う（たぶん）", en: "Last row upstairs, but you lock eyes (probably)" },
  ),
  q(
    "bal-pc-luck",
    { ko: "포카 무한 랜덤, 근데 최애 확률 1%", ja: "トレカ無限ランダム、でも推し確率1%", en: "Unlimited random photocards, 1% bias odds" },
    { ko: "최애 포카 확정, 근데 평생 딱 1장", ja: "推しトレカ確定、でも一生で1枚だけ", en: "Guaranteed bias card, but only one ever" },
  ),
  q(
    "bal-wait-or-fancam",
    { ko: "추운 날 6시간 대기하고 무대 3분 직관", ja: "寒い中6時間待って3分のステージを生で見る", en: "Wait 6 hours in the cold for a 3-minute live stage" },
    { ko: "따뜻한 이불 속에서 직캠 100번 보기", ja: "暖かい布団の中で直カムを100回見る", en: "Watch the fancam 100 times under a warm blanket" },
  ),
  q(
    "bal-goods-or-letter",
    { ko: "최애가 내가 만든 굿즈를 들고 나옴", ja: "推しが私の作ったグッズを持って登場", en: "Your bias shows up with goods you made" },
    { ko: "최애가 내 팬레터를 소리 내서 읽음", ja: "推しが私のファンレターを声に出して読む", en: "Your bias reads your fan letter out loud" },
  ),
];

const kstDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);

/** 오늘(한국 시간) 질문과 몇 번째인지 (#1 부터) */
export function todayBalance(now: Date = new Date()) {
  const days = Math.max(0, Math.round((Date.parse(kstDay(now)) - Date.parse(BALANCE_START)) / 86_400_000));
  return { question: balanceQuestions[days % balanceQuestions.length], number: days + 1 };
}
