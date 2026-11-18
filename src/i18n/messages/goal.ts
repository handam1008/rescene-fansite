/** 홈 맨 아래 사이트 목표 카드 (SiteGoalCard) */

const ko = {
  goal: {
    eyebrow: "OUR GOAL",
    title: "리센느에게 닿는 날까지!",
    body: "쪽지 하나, 추천 하나, 투표 한 번이 모여서 리센느에게 닿아요. 이 사이트는 리마인이 함께 만드는 응원판이에요 💜",
    members: "함께하는 리마인",
    overseas: "해외 리마인",
    notes: "생일 축하 쪽지",
    cta: "생일 쪽지 남기기",
  },
};

const ja: typeof ko = {
  goal: {
    eyebrow: "OUR GOAL",
    title: "RESCENEに届くその日まで！",
    body: "メッセージひとつ、おすすめひとつ、投票一回が集まってRESCENEに届きます。このサイトはREMINEみんなで作る応援ボードです 💜",
    members: "一緒にいるREMINE",
    overseas: "海外のREMINE",
    notes: "誕生日メッセージ",
    cta: "誕生日メッセージを書く",
  },
};

const en: typeof ko = {
  goal: {
    eyebrow: "OUR GOAL",
    title: "Until our love reaches RESCENE!",
    body: "Every note, upvote and vote adds up and reaches RESCENE. This site is a cheer board REMINE build together 💜",
    members: "REMINE with us",
    overseas: "Overseas REMINE",
    notes: "Birthday notes",
    cta: "Leave a birthday note",
  },
};

const goal = { ko, ja, en };
export default goal;
