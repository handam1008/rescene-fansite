import type { Locale } from "@/i18n/config";

// 정답은 각 언어의 첫 번째 보기. 나머지 세 개는 오답이며 lib/quiz.ts에서 함께 섞습니다.
type LocalizedQuestion = [question: string, right: string, wrong1: string, wrong2: string, wrong3: string];
type PulseQuestion = { id: string } & Record<Locale, LocalizedQuestion>;

/**
 * 2026-11-08 확인: 유통사 제공 앨범 소개·트랙 목록·크레딧.
 * https://www.melon.com/album/detail.htm?albumId=15082293
 * 질문이나 보기의 의미·순서를 바꾸면 기존 화면과 매칭되지 않도록 BATTLE_LOBBY 버전도 바꿉니다.
 */
export const pulseQuiz: PulseQuestion[] = [
  {
    id: "pulse-album",
    ko: ["2026년 11월 3일 발매한 리센느의 앨범 이름은?", "PULSE", "lip bomb", "SCENEDROME", "Re:Scene"],
    ja: ["2026年11月3日に発売されたRESCENEのアルバム名は？", "PULSE", "lip bomb", "SCENEDROME", "Re:Scene"],
    en: ["Which RESCENE album was released on November 3, 2026?", "PULSE", "lip bomb", "SCENEDROME", "Re:Scene"],
  },
  {
    id: "pulse-ordinal",
    ko: ["PULSE는 리센느의 몇 번째 미니앨범일까요?", "미니 4집", "미니 2집", "미니 3집", "미니 5집"],
    ja: ["PULSEはRESCENEの何枚目のミニアルバム？", "4枚目", "2枚目", "3枚目", "5枚目"],
    en: ["PULSE is RESCENE's which mini album?", "4th", "2nd", "3rd", "5th"],
  },
  {
    id: "pulse-date",
    ko: ["미니 4집 PULSE의 발매일은?", "2026년 11월 3일", "2026년 10월 23일", "2026년 11월 6일", "2026년 11월 10일"],
    ja: ["4thミニアルバムPULSEの発売日は？", "2026年11月3日", "2026年10月23日", "2026年11月6日", "2026年11月10日"],
    en: ["When was the 4th mini album PULSE released?", "November 3, 2026", "October 23, 2026", "November 6, 2026", "November 10, 2026"],
  },
  {
    id: "pulse-title",
    ko: ["PULSE의 타이틀곡은?", "With", "Finest Thing", "MEME", "Dragon"],
    ja: ["PULSEのタイトル曲は？", "With", "Finest Thing", "MEME", "Dragon"],
    en: ["What is the title track of PULSE?", "With", "Finest Thing", "MEME", "Dragon"],
  },
  {
    id: "pulse-count",
    ko: ["PULSE에는 타이틀곡을 포함해 몇 곡이 수록되어 있을까요?", "5곡", "3곡", "4곡", "6곡"],
    ja: ["PULSEの収録曲はタイトル曲を含めて何曲？", "5曲", "3曲", "4曲", "6曲"],
    en: ["How many tracks are on PULSE, including the title track?", "5", "3", "4", "6"],
  },
  {
    id: "pulse-meaning",
    ko: ["공식 앨범 소개에서 PULSE가 뜻하는 것은?", "심장의 박동", "빛의 잔상", "꽃의 개화", "파도의 물결"],
    ja: ["公式アルバム紹介でPULSEが意味するものは？", "心臓の鼓動", "光の残像", "花の開花", "波のうねり"],
    en: ["What does PULSE mean in the official album introduction?", "Heartbeat", "An afterimage of light", "Flowers blooming", "Ocean waves"],
  },
  {
    id: "pulse-scent",
    ko: ["PULSE의 메인 향기로 소개된 것은?", "머스크", "시트러스", "라벤더", "장미"],
    ja: ["PULSEのメインの香りとして紹介されたのは？", "ムスク", "シトラス", "ラベンダー", "ローズ"],
    en: ["Which scent is the main fragrance of PULSE?", "Musk", "Citrus", "Lavender", "Rose"],
  },
  {
    id: "pulse-opening",
    ko: ["PULSE의 첫 번째 트랙은?", "Finest Thing", "With", "MEME", "Dragon"],
    ja: ["PULSEの1曲目は？", "Finest Thing", "With", "MEME", "Dragon"],
    en: ["Which song opens PULSE?", "Finest Thing", "With", "MEME", "Dragon"],
  },
  {
    id: "pulse-closing",
    ko: ["PULSE의 마지막 트랙은?", "Dragon", "With", "Finest Thing", "MEME"],
    ja: ["PULSEの最後の曲は？", "Dragon", "With", "Finest Thing", "MEME"],
    en: ["Which song closes PULSE?", "Dragon", "With", "Finest Thing", "MEME"],
  },
  {
    id: "pulse-third",
    ko: ["PULSE의 세 번째 트랙은?", "백화요란 (Inside Out)", "Finest Thing", "MEME", "Dragon"],
    ja: ["PULSEの3曲目は？", "백화요란 (Inside Out)", "Finest Thing", "MEME", "Dragon"],
    en: ["What is the third track on PULSE?", "백화요란 (Inside Out)", "Finest Thing", "MEME", "Dragon"],
  },
  {
    id: "pulse-fourth",
    ko: ["PULSE의 네 번째 트랙은?", "MEME", "With", "Finest Thing", "Dragon"],
    ja: ["PULSEの4曲目は？", "MEME", "With", "Finest Thing", "Dragon"],
    en: ["What is the fourth track on PULSE?", "MEME", "With", "Finest Thing", "Dragon"],
  },
  {
    id: "pulse-inside-out",
    ko: ["수록곡 '백화요란'에 함께 표기된 영어 제목은?", "Inside Out", "Outside In", "Side by Side", "All Night"],
    ja: ["収録曲「백화요란」に併記された英語タイトルは？", "Inside Out", "Outside In", "Side by Side", "All Night"],
    en: ["Which English title accompanies '백화요란'?", "Inside Out", "Outside In", "Side by Side", "All Night"],
  },
  {
    id: "pulse-not-track",
    ko: ["다음 중 PULSE에 수록되지 않은 곡은?", "LOVE ATTACK", "With", "MEME", "Dragon"],
    ja: ["PULSEに収録されていない曲は？", "LOVE ATTACK", "With", "MEME", "Dragon"],
    en: ["Which song is NOT on PULSE?", "LOVE ATTACK", "With", "MEME", "Dragon"],
  },
  {
    id: "pulse-arranger",
    ko: ["'백화요란 (Inside Out)'의 편곡 크레딧에 적힌 이름은?", "Moonshine", "Billen Ted", "Gusten Dahlqvist", "Voradory"],
    ja: ["「백화요란 (Inside Out)」の編曲者は？", "Moonshine", "Billen Ted", "Gusten Dahlqvist", "Voradory"],
    en: ["Who is credited with arranging '백화요란 (Inside Out)'?", "Moonshine", "Billen Ted", "Gusten Dahlqvist", "Voradory"],
  },
  {
    id: "pulse-meme-instrument",
    ko: ["공식 소개에서 MEME의 빈티지한 테마를 만드는 악기는?", "피아노", "바이올린", "하프", "트럼펫"],
    ja: ["公式紹介でMEMEのヴィンテージなテーマを奏でる楽器は？", "ピアノ", "バイオリン", "ハープ", "トランペット"],
    en: ["Which instrument provides MEME's vintage theme in the official description?", "Piano", "Violin", "Harp", "Trumpet"],
  },
  {
    id: "pulse-dragon-message",
    ko: ["공식 소개에서 Dragon이 전하는 다짐은?", "거친 세상 앞에서 서로의 편이 되기", "어제의 기억을 모두 잊기", "혼자서만 정상에 오르기", "다가올 만남을 피하기"],
    ja: ["公式紹介でDragonが伝える約束は？", "厳しい世界で互いの味方になる", "昨日の記憶をすべて忘れる", "一人だけで頂点に立つ", "これからの出会いを避ける"],
    en: ["What promise does Dragon convey in its official description?", "Stand by each other in a harsh world", "Forget every memory of yesterday", "Reach the top alone", "Avoid future encounters"],
  },
  {
    id: "pulse-label",
    ko: ["PULSE를 기획한 리센느의 소속사는?", "더뮤즈엔터테인먼트", "SM엔터테인먼트", "JYP엔터테인먼트", "스타쉽엔터테인먼트"],
    ja: ["PULSEを制作したRESCENEの所属事務所は？", "The Muze Entertainment", "SM Entertainment", "JYP Entertainment", "Starship Entertainment"],
    en: ["Which RESCENE agency produced PULSE?", "The Muze Entertainment", "SM Entertainment", "JYP Entertainment", "Starship Entertainment"],
  },
  {
    id: "pulse-distribution",
    ko: ["PULSE 앨범 정보에 표기된 발매사는?", "지니뮤직 · STONE MUSIC", "카카오엔터테인먼트", "워너뮤직", "소니뮤직"],
    ja: ["PULSEのアルバム情報に記載された流通会社は？", "GENIE MUSIC · STONE MUSIC", "Kakao Entertainment", "Warner Music", "Sony Music"],
    en: ["Who is listed as the distributor of PULSE?", "GENIE MUSIC · STONE MUSIC", "Kakao Entertainment", "Warner Music", "Sony Music"],
  },
  {
    id: "pulse-finest-theme",
    ko: ["공식 소개에서 Finest Thing이 노래하는 가치는?", "시간과 정성으로 깊어지는 가치", "순간적인 화려함만 좇는 삶", "남보다 앞서야 하는 경쟁", "모든 관계에서 벗어나는 자유"],
    ja: ["公式紹介でFinest Thingが歌う価値は？", "時間と真心で深まる価値", "一瞬の華やかさだけを追う人生", "誰よりも先を目指す競争", "すべての関係から離れる自由"],
    en: ["What kind of value does Finest Thing celebrate in its official description?", "Value that deepens with time and care", "Chasing only fleeting glamour", "Competing to get ahead of everyone", "Freedom from every relationship"],
  },
  {
    id: "pulse-with-theme",
    ko: ["공식 소개에서 타이틀곡 With가 그리는 순간은?", "부르는 목소리를 따라 달려가 너와 만나는 순간", "아무도 없는 도시를 떠나는 순간", "지난 기억을 지워 버리는 순간", "서로 다른 길로 헤어지는 순간"],
    ja: ["公式紹介でタイトル曲Withが描く瞬間は？", "呼ぶ声に向かって走り、君と出会う瞬間", "誰もいない街を離れる瞬間", "過去の記憶を消す瞬間", "別々の道へ別れる瞬間"],
    en: ["What moment does the title track With depict in its official description?", "Running toward a calling voice and meeting you", "Leaving a deserted city", "Erasing memories of the past", "Parting ways on different paths"],
  },
  {
    id: "pulse-bloom-song",
    ko: ["공식 소개에서 기다린 계절에 감정과 향기가 만개하는 곡은?", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
    ja: ["公式紹介で待ち望んだ季節に感情と香りが満開になる曲は？", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
    en: ["Which song's official description features feelings and fragrance blooming in a long-awaited season?", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
  },
  {
    id: "pulse-laughter-song",
    ko: ["공식 소개에서 취향은 달라도 웃음이 통하는 너를 만나는 곡은?", "MEME", "With", "Finest Thing", "Dragon"],
    ja: ["公式紹介で好みが違っても笑い合える君に出会う曲は？", "MEME", "With", "Finest Thing", "Dragon"],
    en: ["Which song describes meeting someone who shares your laughter despite different tastes?", "MEME", "With", "Finest Thing", "Dragon"],
  },
  {
    id: "pulse-with-mixing",
    ko: ["타이틀곡 With의 믹싱을 맡은 사람은?", "Alawn", "Simon Bergseth", "권남우", "Moonshine"],
    ja: ["タイトル曲Withのミキシング担当は？", "Alawn", "Simon Bergseth", "Kwon Namwoo", "Moonshine"],
    en: ["Who mixed the title track With?", "Alawn", "Simon Bergseth", "Kwon Namwoo", "Moonshine"],
  },
  {
    id: "pulse-mastering",
    ko: ["PULSE 전곡의 마스터링 크레딧에 적힌 이름은?", "권남우", "Alawn", "Moonshine", "Gusten Dahlqvist"],
    ja: ["PULSEの全曲のマスタリング担当は？", "Kwon Namwoo", "Alawn", "Moonshine", "Gusten Dahlqvist"],
    en: ["Who is credited with mastering every track on PULSE?", "Kwon Namwoo", "Alawn", "Moonshine", "Gusten Dahlqvist"],
  },
  {
    id: "pulse-ejae-credit",
    ko: ["EJAE가 작곡에 참여한 PULSE 수록곡은?", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
    ja: ["EJAEが作曲に参加したPULSEの収録曲は？", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
    en: ["Which PULSE track has EJAE among its composers?", "백화요란 (Inside Out)", "With", "MEME", "Dragon"],
  },
];
