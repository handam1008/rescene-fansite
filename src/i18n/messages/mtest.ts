/** 나와 닮은 리센느 멤버는? 테스트 (/member-test): 화면 문구. 문제·결과는 data/member-test.ts */

const ko = {
  mtest: {
    title: "나와 닮은 리센느 멤버는?",
    metaTitle: "나와 닮은 리센느 멤버는? 리센느(RESCENE) 멤버 유형 테스트",
    desc: "질문 8개로 알아보는 리센느 멤버 유형 테스트! 결과를 친구와 공유해 보세요. (팬이 재미로 만든 비공식 테스트)",
    homeDesc: "질문 8개 · 나는 어떤 멤버 유형?",
    intro: "8가지 질문에 골라 답하면 원이·리브·미나미·메이·제나 중 나와 닮은 유형이 나와요.",
    note: "팬이 재미로 만든 비공식 테스트예요. 멤버의 실제 성격과는 관계 없어요.",
    start: "테스트 시작하기",
    progress: "{n} / {total}",
    back: "이전 질문",
    resultLabel: "나와 닮은 멤버 유형",
    retry: "다시 해보기",
    sharedBanner: "친구가 공유한 결과예요. 나는 어떤 유형일까요?",
    tryMine: "나도 해보기",
    shareText: "나와 닮은 리센느 멤버는 {name}! ({type})",
    moreLink: "다른 멤버 결과 보기",
    visitSite: "리센느 팬사이트 둘러보기",
    statsTitle: "참여한 사람들의 결과",
    statsMe: "← 나",
    statsTotal: "총 {n}명 참여",
  },
};
export type MtestMessages = typeof ko;

const ja: MtestMessages = {
  mtest: {
    title: "私に似ているRESCENEのメンバーは？",
    metaTitle: "私に似ているRESCENE（リセンヌ）のメンバーは？ メンバータイプ診断",
    desc: "8つの質問でわかるRESCENE（リセンヌ）メンバータイプ診断！結果を友だちとシェアしよう。（ファンが作った非公式の診断）",
    homeDesc: "8つの質問・私はどのメンバータイプ？",
    intro: "8つの質問に答えると、ウォニ・リブ・ミナミ・メイ・ジェナのうち、自分に近いタイプがわかります。",
    note: "ファンが楽しみで作った非公式の診断です。メンバーの実際の性格とは関係ありません。",
    start: "診断スタート",
    progress: "{n} / {total}",
    back: "前の質問へ",
    resultLabel: "私に似ているメンバータイプ",
    retry: "もう一度やる",
    sharedBanner: "友だちがシェアした結果です。あなたはどのタイプ？",
    tryMine: "私もやってみる",
    shareText: "私に似ているRESCENEのメンバーは{name}！（{type}）",
    moreLink: "ほかのメンバーの結果を見る",
    visitSite: "RESCENEファンサイトをのぞく",
    statsTitle: "参加した人たちの結果",
    statsMe: "← 私",
    statsTotal: "合計{n}人が参加",
  },
};

const en: MtestMessages = {
  mtest: {
    title: "Which RESCENE member are you?",
    metaTitle: "Which RESCENE member are you? Member type quiz",
    desc: "An 8-question RESCENE member type quiz! Share your result with friends. (An unofficial quiz made by fans for fun)",
    homeDesc: "8 questions · Which member type are you?",
    intro: "Answer 8 questions to find which of Woni, Liv, Minami, May or Zena you're most like.",
    note: "This is an unofficial quiz made by fans for fun. It has nothing to do with the members' real personalities.",
    start: "Start the quiz",
    progress: "{n} / {total}",
    back: "Previous question",
    resultLabel: "Your member type",
    retry: "Try again",
    sharedBanner: "A friend shared this result. Which type are you?",
    tryMine: "Take the quiz",
    shareText: "My RESCENE member type is {name}! ({type})",
    moreLink: "See other members' results",
    visitSite: "Explore the RESCENE fan site",
    statsTitle: "Results from everyone who took it",
    statsMe: "← you",
    statsTotal: "{n} people took the quiz",
  },
};

const mtest = { ko, ja, en };
export default mtest;
