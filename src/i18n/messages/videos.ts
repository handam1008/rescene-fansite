/** 홈 "최근 공식 영상" (OfficialVideos) */

const ko = {
  ov: {
    title: "📺 리센느 최근 공식 영상",
    channel: "공식 채널",
    play: "{title} 재생",
    comments: "💬 댓글",
    short: "쇼츠",
    new: "NEW",
  },
};

const ja: typeof ko = {
  ov: {
    title: "📺 RESCENE 最新公式動画",
    channel: "公式チャンネル",
    play: "{title} を再生",
    comments: "💬 コメント",
    short: "ショート",
    new: "NEW",
  },
};

const en: typeof ko = {
  ov: {
    title: "📺 Latest Official RESCENE Videos",
    channel: "Official channel",
    play: "Play {title}",
    comments: "💬 Comments",
    short: "Shorts",
    new: "NEW",
  },
};

const videos = { ko, ja, en };
export default videos;
