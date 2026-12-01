import type { Locale } from "@/i18n/config";
import type { MemberSlug } from "./members";

/**
 * "나와 닮은 리센느 멤버는?" 테스트 (팬이 재미로 만든 것, 멤버의 실제 성격과는 관계 없음).
 * 보기마다 점수를 주고 가장 높은 멤버가 결과. 점수가 같으면 members.ts 순서(원이→제나)가 앞.
 * 문제·보기를 바꿀 때는 ko·ja·en 을 같이 고치고, 보기 순서는 아무렇게나 섞여도 됨 (점수는 보기마다 따로 적힘)
 */
type T = Record<Locale, string>;
export type TestOption = { text: T; score: Partial<Record<MemberSlug, number>> };
export type TestQuestion = { id: string; text: T; options: TestOption[] };

const o = (ko: string, ja: string, en: string, score: TestOption["score"]): TestOption => ({ text: { ko, ja, en }, score });
const q = (id: string, ko: string, ja: string, en: string, options: TestOption[]): TestQuestion => ({ id, text: { ko, ja, en }, options });

export const testQuestions: TestQuestion[] = [
  q("trip", "친구들과 여행을 가면 나는?", "友だちと旅行に行ったら、私は？", "On a trip with friends, you are…", [
    o("누가 다 챙겨 줬으면! 졸졸 따라다니는 애기", "誰かに全部お世話してほしい！ついて回る赤ちゃん", "the baby who hopes someone takes care of everything", { woni: 2, may: 1 }),
    o("여행 내내 웃긴 말과 행동으로 분위기 담당", "旅行中ずっと笑わせる担当", "the one who keeps everyone laughing the whole trip", { liv: 2, may: 1 }),
    o("일정을 짜고 앞장서서 이끄는 사람", "日程を組んで先頭に立って引っ張る人", "the one who plans and leads the way", { minami: 2, woni: 1 }),
    o("이동 중에도 쉬지 않고 이야기하는 수다쟁이", "移動中もずっとしゃべり続けるおしゃべりさん", "the chatterbox who talks even while travelling", { may: 2, liv: 1 }),
    o("조용히 풍경을 보다가 필요할 때만 말하는 사람", "静かに景色を眺め、必要なときだけ話す人", "the quiet one who watches the view and speaks only when needed", { zena: 2, minami: 1 }),
  ]),
  q("rest", "아무 일정 없는 휴일, 가장 끌리는 건?", "予定のない休日、一番惹かれるのは？", "A free day off. What sounds best?", [
    o("침대에서 뒹굴며 누가 맛있는 걸 해 줬으면 하기", "ベッドでゴロゴロして誰かにおいしいものを作ってほしい", "roll around in bed hoping someone cooks for me", { woni: 2, zena: 1 }),
    o("친구에게 웃긴 영상을 보내고 같이 웃기", "友だちに面白い動画を送って一緒に笑う", "send funny videos to friends and laugh together", { liv: 2, may: 1 }),
    o("계획을 세워서 친구들을 불러 모으기", "計画を立てて友だちを集める", "make a plan and gather my friends", { minami: 2, liv: 1 }),
    o("친구와 몇 시간이고 전화로 수다 떨기", "友だちと何時間も電話でおしゃべり", "talk with a friend on the phone for hours", { may: 2, woni: 1 }),
    o("혼자 조용히 쉬면서 충전하기", "ひとり静かに休んで充電する", "rest quietly alone and recharge", { zena: 2, minami: 1 }),
  ]),
  q("conflict", "팀 과제에서 의견이 갈렸을 때?", "チーム課題で意見が割れたとき？", "When opinions clash in a group project…", [
    o("\"나 어떡해~\" 하며 도움을 청한다", "「どうしよう〜」と助けを求める", "I say \"what do I do~\" and ask for help", { woni: 2, may: 1 }),
    o("농담으로 분위기를 풀어 준다", "冗談で空気をほぐす", "I lighten the mood with a joke", { liv: 2, may: 1 }),
    o("의견을 정리해서 결론을 내린다", "意見をまとめて結論を出す", "I sum things up and make the call", { minami: 2, zena: 1 }),
    o("하고 싶은 말을 쏟아낸다", "言いたいことを一気に話す", "I pour out everything I want to say", { may: 2, liv: 1 }),
    o("말을 줄이고 한마디로 핵심만 짚는다", "言葉を減らしてひとことで要点だけ言う", "I say little and hit the point in one line", { zena: 2, minami: 1 }),
  ]),
  q("nerves", "큰 발표 직전 긴장될 때 나는?", "大事な発表の直前、緊張したら？", "Nervous right before a big presentation?", [
    o("옆 사람 손을 꼭 잡고 안아 달라고 한다", "隣の人の手をぎゅっと握って抱きしめてもらう", "I hold a friend's hand tight and ask for a hug", { woni: 2, zena: 1 }),
    o("웃긴 이야기로 모두의 긴장까지 풀어 준다", "面白い話でみんなの緊張までほぐす", "I tell something funny and relax everyone", { liv: 2, may: 1 }),
    o("\"내가 먼저 설게!\" 하고 팀을 이끈다", "「私が先に出る！」とチームを引っ張る", "I say \"I'll go first!\" and lead the team", { minami: 2, woni: 1 }),
    o("계속 떠들면서 긴장을 푼다", "しゃべり続けて緊張をほぐす", "I keep talking until the nerves go away", { may: 2, liv: 1 }),
    o("말없이 숨을 고르며 집중한다", "何も言わず息を整えて集中する", "I steady my breathing and focus without a word", { zena: 2, minami: 1 }),
  ]),
  q("praise", "가장 듣고 싶은 칭찬은?", "一番言われたい褒め言葉は？", "Which compliment would you love most?", [
    o("너 진짜 애기 같아, 너무 귀여워", "本当に赤ちゃんみたい、かわいすぎる", "you're like a baby, so cute", { woni: 2, zena: 1 }),
    o("너 때문에 웃다가 배가 아파", "あなたのせいで笑いすぎてお腹が痛い", "you make me laugh till my stomach hurts", { liv: 2, may: 1 }),
    o("너 있으면 믿음직해, 리더 같아", "あなたがいると頼もしい、リーダーみたい", "you feel dependable, like a leader", { minami: 2, woni: 1 }),
    o("너랑 얘기하면 시간 가는 줄 몰라", "あなたと話していると時間を忘れる", "talking with you, I lose track of time", { may: 2, liv: 1 }),
    o("말이 없어도 분위기가 있어", "話さなくても雰囲気がある", "even without words, you have a presence", { zena: 2, minami: 1 }),
  ]),
  q("room", "내 방을 한마디로 하면?", "私の部屋をひとことで言うと？", "Describe your room in one phrase.", [
    o("인형과 담요가 가득한 포근한 방", "ぬいぐるみとブランケットでいっぱいのふんわり部屋", "cozy, full of plushies and blankets", { woni: 2, zena: 1 }),
    o("웃긴 굿즈와 사진이 붙어 있는 방", "面白いグッズと写真が貼ってある部屋", "covered in funny goods and photos", { liv: 2, may: 1 }),
    o("계획표와 정돈된 책상이 있는 방", "計画表と整った机がある部屋", "a planner and a neat desk", { minami: 2, zena: 1 }),
    o("친구들 사진과 메모로 늘 북적이는 방", "友だちの写真とメモでいつもにぎやかな部屋", "always lively with friends' photos and notes", { may: 2, liv: 1 }),
    o("꼭 필요한 것만 있는 조용한 방", "必要なものだけの静かな部屋", "quiet, with only the essentials", { zena: 2, minami: 1 }),
  ]),
  q("gift", "깜짝 선물을 받았다! 내 반응은?", "サプライズプレゼントをもらった！私の反応は？", "You get a surprise gift! You…", [
    o("안아 달라며 매달린다", "抱きついて離れない", "cling on and ask for a hug", { woni: 2, may: 1 }),
    o("웃긴 리액션을 일부러 보여 준다", "わざと面白いリアクションを見せる", "put on a hilarious reaction on purpose", { liv: 2, woni: 1 }),
    o("다 같이 나누자며 사람들을 챙긴다", "みんなで分けようと周りを気づかう", "suggest sharing it and look after everyone", { minami: 2, liv: 1 }),
    o("쉴 새 없이 고맙다고 말한다", "休みなく「ありがとう」と言い続ける", "keep saying thank you nonstop", { may: 2, woni: 1 }),
    o("조용히 미소 짓고 소중히 간직한다", "静かに微笑んで大切にしまう", "smile quietly and treasure it", { zena: 2, minami: 1 }),
  ]),
  q("seat", "다섯 명이 모이면 내가 앉는 자리는?", "5人で集まったら、私が座る場所は？", "Five friends sit down. Where do you sit?", [
    o("누군가 옆에 딱 붙어서 기댈 수 있는 자리", "誰かの隣にぴったりくっついて寄りかかれる席", "right next to someone I can lean on", { woni: 2, zena: 1 }),
    o("모두를 웃기기 좋은 한가운데 자리", "みんなを笑わせやすい真ん中の席", "the middle, perfect for making everyone laugh", { liv: 2, minami: 1 }),
    o("한가운데서 대화를 이끄는 자리", "真ん中で会話をリードする席", "the middle, leading the conversation", { minami: 2, liv: 1 }),
    o("모두와 마주 보고 이야기하기 좋은 자리", "みんなと向かい合って話しやすい席", "facing everyone so I can talk to all", { may: 2, woni: 1 }),
    o("구석에서 조용히 지켜보는 자리", "隅で静かに見守る席", "a corner where I can quietly watch", { zena: 2, may: 1 }),
  ]),
];

export type TestResult = { type: T; desc: T; keywords: T };

/** 결과: 운영자가 정한 멤버별 성격 콘셉트(원이 애기·리브 개그·미나미 리더 느낌·메이 수다·제나 과묵). 재미 요소이니 "실제 성격"처럼 쓰지 말 것 */
export const testResults: Record<MemberSlug, TestResult> = {
  woni: {
    type: { ko: "애기가 되고 싶은 사람형", ja: "赤ちゃんになりたいタイプ", en: "The One Who Wants to Be the Baby" },
    desc: {
      ko: "누가 챙겨 주면 마음이 놓이는 사랑받고 싶은 타입! 애교와 귀여움으로 주변을 웃게 해요. 가끔은 내가 챙겨 주는 쪽도 해 보세요.",
      ja: "誰かにお世話してもらうとほっとする、愛されたいタイプ！甘えとかわいさで周りを笑顔にします。たまにはお世話する側にも。",
      en: "You feel at ease when someone looks after you, and your charm and cuteness make people smile. Try being the one who takes care of others sometimes.",
    },
    keywords: { ko: "#애기 #애교 #사랑받고싶어", ja: "#赤ちゃん #甘えん坊 #愛されたい", en: "#baby #charming #wantsLove" },
  },
  liv: {
    type: { ko: "웃음 담당 개그형", ja: "笑い担当のおもしろタイプ", en: "The Comedian" },
    desc: {
      ko: "어디서든 웃음을 만드는 분위기 메이커! 한마디만 해도 모두가 웃어요. 웃기다가도 진지할 땐 진지한 반전이 있어요.",
      ja: "どこでも笑いを生むムードメーカー！ひとことで全員が笑います。真剣なときは真剣になるギャップも。",
      en: "You create laughs anywhere, and one line is enough to crack everyone up. You can turn serious when it counts, too.",
    },
    keywords: { ko: "#웃음담당 #개그 #분위기메이커", ja: "#笑い担当 #ギャグ #ムードメーカー", en: "#funny #comedian #moodMaker" },
  },
  minami: {
    type: { ko: "리더 느낌 앞장형", ja: "リーダー感のある先導タイプ", en: "The Born Leader" },
    desc: {
      ko: "공식 리더는 아니어도 분위기상 리더! 앞장서서 이끌고 사람들을 챙기는 믿음직한 타입이에요. 가끔은 짐을 나눠 들어도 괜찮아요.",
      ja: "公式リーダーではなくても雰囲気はリーダー！先頭に立って人を引っ張る頼れるタイプ。たまには荷物を分けてもOK。",
      en: "Not the official leader, but you give off leader energy! You lead from the front and look after people. It's okay to share the load now and then.",
    },
    keywords: { ko: "#리더느낌 #믿음직 #앞장", ja: "#リーダー感 #頼もしい #先導", en: "#leaderVibes #dependable #frontRunner" },
  },
  may: {
    type: { ko: "수다 만렙 토크형", ja: "おしゃべり上手のトークタイプ", en: "The Talker" },
    desc: {
      ko: "이야기가 끊이지 않는 토크 담당! 같이 있으면 시간 가는 줄 몰라요. 가끔은 상대의 이야기를 들어 주는 시간도 좋아요.",
      ja: "話が尽きないトーク担当！一緒にいると時間を忘れます。たまには相手の話を聞く時間も素敵。",
      en: "You're the talk lead who never runs out of stories, and time flies around you. Listening for a while is nice, too.",
    },
    keywords: { ko: "#수다 #토크 #말많음", ja: "#おしゃべり #トーク #話好き", en: "#chatty #talker #neverQuiet" },
  },
  zena: {
    type: { ko: "말을 아끼는 쿨한 관찰형", ja: "口数少なめのクールな観察タイプ", en: "The Quiet Observer" },
    desc: {
      ko: "말은 적어도 존재감이 있는 타입! 조용히 지켜보다가 한마디로 핵심을 짚어요. 가끔 하는 말이 더 크게 와닿아요.",
      ja: "口数は少なくても存在感があるタイプ！静かに見守り、ひとことで要点を突きます。たまに言う言葉ほど心に響きます。",
      en: "You say little but have a presence. You watch quietly and hit the point in one line, and your rare words land harder.",
    },
    keywords: { ko: "#과묵 #쿨 #한마디", ja: "#寡黙 #クール #ひとこと", en: "#quiet #cool #fewWords" },
  },
};
