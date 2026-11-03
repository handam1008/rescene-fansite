/** 오늘의 투표 체크리스트 */

const ko = {
  daily: {
    title: "🗳️ 오늘의 투표",
    desc: "매일 하는 투표, 여기서 바로 가고 체크해요. 하루라도 빠지면 연속 기록이 끊겨요!",
    progress: "{done}/{total} 완료",
    streak: "🔥 투표 {n}일 연속",
    streakZero: "오늘 첫 체크로 연속 기록 시작!",
    go: "투표하러 가기 ↗",
    check: "✅ 했어요",
    checking: "…",
    done: "✓ 완료",
    deadline: "마감 D-{n}",
    deadlineToday: "오늘 마감!",
    allDone: "🎉 오늘 투표 끝! 내일 또 와요",
    gained: "+{n} EXP",
    bonus: "🎉 투표 {n}일 연속 보너스 +30!",
    error: "체크하지 못했어요. 잠시 뒤 다시 해 주세요.",
    login: "로그인하면 체크하고 연속 기록·경험치를 받아요",
    loginButton: "로그인",
    empty: "지금 진행 중인 투표가 없어요.",
    howTo: "투표 방법 보기 →",
    honest: "실제 투표는 각 앱에서 해요. 투표하고 와서 체크해 주세요.",
  },
};

type Dict = typeof ko;

const ja: Dict = {
  daily: {
    title: "🗳️ 今日の投票",
    desc: "毎日の投票、ここからすぐ行ってチェック。1日でも抜けると連続記録が途切れます！",
    progress: "{done}/{total} 完了",
    streak: "🔥 投票 {n}日連続",
    streakZero: "今日の最初のチェックで連続記録スタート！",
    go: "投票しに行く ↗",
    check: "✅ 投票した",
    checking: "…",
    done: "✓ 完了",
    deadline: "締切 D-{n}",
    deadlineToday: "今日締切！",
    allDone: "🎉 今日の投票完了！また明日",
    gained: "+{n} EXP",
    bonus: "🎉 投票 {n}日連続ボーナス +30！",
    error: "チェックできませんでした。しばらくしてからもう一度お試しください。",
    login: "ログインするとチェックして連続記録・経験値がもらえます",
    loginButton: "ログイン",
    empty: "今開催中の投票はありません。",
    howTo: "投票方法を見る →",
    honest: "実際の投票は各アプリで行います。投票してからチェックしてください。",
  },
};

const en: Dict = {
  daily: {
    title: "🗳️ Today's votes",
    desc: "Your daily votes — jump there and check them off here. Miss a day and your streak resets!",
    progress: "{done}/{total} done",
    streak: "🔥 {n}-day voting streak",
    streakZero: "Check one today to start your streak!",
    go: "Go vote ↗",
    check: "✅ Voted",
    checking: "…",
    done: "✓ Done",
    deadline: "Ends in {n} {n|day|days}",
    deadlineToday: "Ends today!",
    allDone: "🎉 All done for today! See you tomorrow",
    gained: "+{n} EXP",
    bonus: "🎉 {n}-day voting streak bonus +30!",
    error: "Couldn't check it off. Please try again later.",
    login: "Log in to check off votes and earn streaks and EXP",
    loginButton: "Log in",
    empty: "No votes are open right now.",
    howTo: "How to vote →",
    honest: "You vote in each app. Come back and check it off after voting.",
  },
};

const daily = { ko, ja, en };
export default daily;
