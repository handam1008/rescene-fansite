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
];
