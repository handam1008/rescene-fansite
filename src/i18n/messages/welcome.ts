/** 처음 로그인했을 때 닉네임·나라 정하기 팝업 (WelcomeSetup) */

const ko = {
  welcome: {
    title: "리마인이 된 걸 환영해요! 💜",
    desc: "닉네임과 나라를 정해 주세요. 나라를 고르면 닉네임 옆에 국기가 붙어요.\nPick a nickname and your country 🌏",
    descCountry: "어느 나라에서 오셨어요? 고르면 닉네임 옆에 국기가 붙어요 🌏\nWhere are you from? Pick your country 🌏",
    nickname: "닉네임 · Nickname",
    country: "나라 · Country",
    save: "시작하기 · Start",
    saving: "저장 중…",
    later: "나중에 · Later",
  },
};

const ja: typeof ko = {
  welcome: {
    title: "REMINEへようこそ！💜",
    desc: "ニックネームと国を決めてください。国を選ぶとニックネームの横に国旗が付きます。",
    descCountry: "どこの国から来ましたか？選ぶとニックネームの横に国旗が付きます 🌏\nWhere are you from? Pick your country 🌏",
    nickname: "ニックネーム · Nickname",
    country: "国 · Country",
    save: "はじめる",
    saving: "保存中…",
    later: "あとで",
  },
};

const en: typeof ko = {
  welcome: {
    title: "Welcome to REMINE! 💜",
    desc: "Pick a nickname and your country. Your country's flag will show next to your nickname.",
    descCountry: "Where are you from? Your flag will show next to your nickname 🌏",
    nickname: "Nickname",
    country: "Country",
    save: "Let's go",
    saving: "Saving…",
    later: "Later",
  },
};

const welcome = { ko, ja, en };
export default welcome;
