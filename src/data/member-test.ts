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
    o("일정표와 예약을 챙기는 총무", "日程や予約を仕切る幹事", "the one who plans the schedule and bookings", { woni: 2, may: 1 }),
    o("플레이리스트와 사진 담당", "プレイリストと写真担当", "in charge of the playlist and photos", { liv: 2, minami: 1 }),
    o("처음 보는 곳에 제일 먼저 뛰어드는 사람", "知らない場所に一番に飛び込む人", "the first to jump into somewhere new", { minami: 2, zena: 1 }),
    o("조용히 필요한 걸 챙겨 주는 사람", "静かに必要なものを用意してくれる人", "the quiet one who packs what everyone needs", { may: 2, woni: 1 }),
    o("웃음을 책임지는 분위기 메이커", "笑いを担当するムードメーカー", "the mood maker who keeps everyone laughing", { zena: 2, liv: 1 }),
  ]),
  q("rest", "아무 일정 없는 휴일, 가장 끌리는 건?", "予定のない休日、一番惹かれるのは？", "A free day off. What sounds best?", [
    o("밀린 일을 정리하고 내일을 준비하기", "溜まったことを片づけて明日の準備", "clear my to-do list and prep for tomorrow", { woni: 2, may: 1 }),
    o("카페에서 음악 들으며 멍 때리기", "カフェで音楽を聴いてぼーっとする", "zone out at a café with music", { liv: 2, may: 1 }),
    o("갑자기 약속을 잡고 밖으로 나가기", "急に約束を入れて外に出る", "make sudden plans and head out", { minami: 2, zena: 1 }),
    o("좋아하는 취미 하나를 끝까지 파기", "好きな趣味を一つとことん極める", "dive deep into one favorite hobby", { may: 2, liv: 1 }),
    o("침대에서 영상 보면서 뒹굴기", "ベッドで動画を見てゴロゴロ", "roll around in bed watching videos", { zena: 2, minami: 1 }),
  ]),
  q("conflict", "팀 과제에서 의견이 갈렸을 때?", "チーム課題で意見が割れたとき？", "When opinions clash in a group project…", [
    o("의견을 정리해서 결론을 내린다", "意見をまとめて結論を出す", "I sum things up and make the call", { woni: 2, may: 1 }),
    o("각자 마음이 어떤지부터 들어 본다", "まずそれぞれの気持ちを聞く", "I listen to how everyone feels first", { liv: 2, woni: 1 }),
    o("일단 해 보자고 밀어붙인다", "とりあえずやってみようと押し切る", "I say let's just try it", { minami: 2, zena: 1 }),
    o("근거를 차분하게 하나씩 설명한다", "根拠を落ち着いて一つずつ説明する", "I calmly explain my reasons one by one", { may: 2, woni: 1 }),
    o("농담으로 분위기를 풀어 준다", "冗談で空気をほぐす", "I lighten the mood with a joke", { zena: 2, minami: 1 }),
  ]),
  q("nerves", "큰 발표 직전 긴장될 때 나는?", "大事な発表の直前、緊張したら？", "Nervous right before a big presentation?", [
    o("체크리스트를 한 번 더 확인한다", "チェックリストをもう一度確認する", "I check my checklist once more", { woni: 2, may: 1 }),
    o("좋아하는 노래를 들으며 마음을 가라앉힌다", "好きな曲を聴いて心を落ち着ける", "I calm down with a favorite song", { liv: 2, may: 1 }),
    o("긴장보다 설렘이 더 커진다", "緊張よりワクワクが大きくなる", "the excitement beats the nerves", { minami: 2, zena: 1 }),
    o("연습한 걸 머릿속으로 계속 되풀이한다", "練習したことを頭の中で繰り返す", "I replay my practice in my head", { may: 2, woni: 1 }),
    o("장난을 치면서 긴장을 잊는다", "ふざけて緊張を忘れる", "I goof around until I forget the nerves", { zena: 2, liv: 1 }),
  ]),
  q("praise", "가장 듣고 싶은 칭찬은?", "一番言われたい褒め言葉は？", "Which compliment would you love most?", [
    o("너 덕분에 든든해", "あなたがいると心強い", "I feel safe with you around", { woni: 2, may: 1 }),
    o("너한테는 분위기가 있어", "あなたには雰囲気がある", "You have such a vibe", { liv: 2, minami: 1 }),
    o("너랑 있으면 괜히 기분이 밝아져", "あなたといると自然と明るくなる", "you brighten the room", { minami: 2, zena: 1 }),
    o("꾸준히 노력하는 모습이 멋져", "コツコツ頑張る姿がかっこいい", "your steady effort is so cool", { may: 2, woni: 1 }),
    o("너 진짜 귀엽고 에너지 넘쳐", "本当にかわいくてエネルギッシュ", "you're so cute and full of energy", { zena: 2, liv: 1 }),
  ]),
  q("room", "내 방을 한마디로 하면?", "私の部屋をひとことで言うと？", "Describe your room in one phrase.", [
    o("항상 정돈돼 있는 깔끔한 방", "いつも片づいたすっきりした部屋", "always tidy and in order", { woni: 2, may: 1 }),
    o("취향 소품과 조명이 있는 분위기 있는 방", "お気に入り雑貨と照明の雰囲気ある部屋", "cozy, with favorite props and mood lighting", { liv: 2, zena: 1 }),
    o("여행 기념품과 사진이 가득한 방", "旅のおみやげと写真でいっぱいの部屋", "full of travel souvenirs and photos", { minami: 2, liv: 1 }),
    o("꼭 필요한 것만 있는 단정한 방", "必要なものだけのこざっぱりした部屋", "minimal, only the essentials", { may: 2, woni: 1 }),
    o("인형과 좋아하는 물건이 쌓인 아기자기한 방", "ぬいぐるみと好きなものが並ぶかわいい部屋", "cute, stacked with plushies and favorites", { zena: 2, minami: 1 }),
  ]),
  q("gift", "깜짝 선물을 받았다! 내 반응은?", "サプライズプレゼントをもらった！私の反応は？", "You get a surprise gift! You…", [
    o("고마운 마음을 꼼꼼하게 전한다", "感謝の気持ちをしっかり伝える", "thank them properly and sincerely", { woni: 2, liv: 1 }),
    o("말없이 조용히 감동받는다", "何も言わず静かに感動する", "quietly get emotional", { liv: 2, may: 1 }),
    o("소리를 지르며 온몸으로 기뻐한다", "声を上げて全身で喜ぶ", "scream and celebrate with my whole body", { minami: 2, zena: 1 }),
    o("차분하게 고맙다고 하고 소중히 간직한다", "落ち着いてお礼を言い大切にしまう", "say thanks calmly and treasure it", { may: 2, woni: 1 }),
    o("바로 친구들에게 자랑한다", "すぐ友だちに自慢する", "show it off to my friends right away", { zena: 2, minami: 1 }),
  ]),
  q("seat", "다섯 명이 모이면 내가 앉는 자리는?", "5人で集まったら、私が座る場所は？", "Five friends sit down. Where do you sit?", [
    o("한가운데서 대화를 이끄는 자리", "真ん中で会話をリードする席", "the middle, leading the conversation", { woni: 2, minami: 1 }),
    o("창가 쪽, 조용히 분위기를 보는 자리", "窓際で静かに空気を眺める席", "by the window, watching the vibe", { liv: 2, may: 1 }),
    o("제일 앞에서 신나게 떠드는 자리", "一番前で盛り上がる席", "the front, chatting excitedly", { minami: 2, zena: 1 }),
    o("가장자리에서 모두를 살피는 자리", "端でみんなを見守る席", "the edge, keeping an eye on everyone", { may: 2, woni: 1 }),
    o("막내 자리, 장난치기 좋은 자리", "末っ子席、いたずらしやすい席", "the maknae seat, perfect for teasing", { zena: 2, liv: 1 }),
  ]),
];

export type TestResult = { type: T; desc: T; keywords: T };

/** 결과: 멤버마다 유형 이름·설명·키워드. 사실이 아닌 재미 요소이니 "실제 성격"처럼 쓰지 말 것 */
export const testResults: Record<MemberSlug, TestResult> = {
  woni: {
    type: { ko: "든든한 리더형", ja: "頼れるリーダータイプ", en: "The Reliable Leader" },
    desc: {
      ko: "계획을 세우고 사람들을 챙길 때 빛나는 타입! 모두가 기대는 든든함이 있어요. 가끔은 내려놓고 쉬는 날도 꼭 챙겨요.",
      ja: "計画を立てて人をまとめるときに輝くタイプ！みんなが頼れる安心感があります。たまには肩の力を抜く日も大切に。",
      en: "You shine when planning and looking after people, and everyone leans on you. Don't forget to take a day to let go and rest.",
    },
    keywords: { ko: "#책임감 #든든 #계획파", ja: "#責任感 #頼もしい #計画派", en: "#responsible #dependable #planner" },
  },
  liv: {
    type: { ko: "감성 분위기 메이커형", ja: "エモい雰囲気メーカータイプ", en: "The Vibe Curator" },
    desc: {
      ko: "취향과 분위기를 아는 감성파! 음악과 사진처럼 마음에 남는 순간을 잘 알아봐요. 혼자 충전하는 시간이 큰 힘이 돼요.",
      ja: "センスと雰囲気を知っている感性派！音楽や写真のように心に残る瞬間を見つけるのが上手。ひとりで充電する時間が力になります。",
      en: "You have taste and a feel for atmosphere, spotting moments that stay with you like a song or a photo. Time alone recharges you.",
    },
    keywords: { ko: "#감성 #취향 #분위기", ja: "#感性 #センス #雰囲気", en: "#aesthetic #taste #mood" },
  },
  minami: {
    type: { ko: "설렘 가득 도전형", ja: "ワクワク挑戦タイプ", en: "The Bright Adventurer" },
    desc: {
      ko: "새로운 곳, 새로운 사람 앞에서 더 반짝이는 타입! 일단 해 보는 용기가 주변까지 밝게 만들어요.",
      ja: "新しい場所や人の前でもっと輝くタイプ！まずやってみる勇気が周りまで明るくします。",
      en: "You sparkle even more somewhere new or with new people. Your try-it-first courage brightens everyone around you.",
    },
    keywords: { ko: "#도전 #밝음 #행동파", ja: "#挑戦 #明るい #行動派", en: "#adventurous #bright #doer" },
  },
  may: {
    type: { ko: "차분한 노력파형", ja: "落ち着いたコツコツタイプ", en: "The Steady Achiever" },
    desc: {
      ko: "조용히 한 걸음씩 쌓아 가는 꾸준한 타입! 말은 적어도 해낸 결과로 믿음을 줘요. 가끔은 스스로를 칭찬해 주세요.",
      ja: "静かに一歩ずつ積み上げるコツコツタイプ！口数は少なくても結果で信頼を得ます。たまには自分を褒めてあげて。",
      en: "You build things up quietly, one step at a time. You may say little, but your results earn trust. Praise yourself once in a while.",
    },
    keywords: { ko: "#꾸준 #집중 #차분", ja: "#コツコツ #集中 #落ち着き", en: "#steady #focused #calm" },
  },
  zena: {
    type: { ko: "에너지 폭발 막내형", ja: "エネルギー全開の末っ子タイプ", en: "The Energetic Maknae" },
    desc: {
      ko: "솔직하고 장난기 넘치는 에너지 담당! 같이 있으면 웃음이 나요. 하고 싶은 말도 잘 표현하는 당당함이 매력이에요.",
      ja: "素直でいたずら好きなエネルギー担当！一緒にいると笑顔になります。言いたいことをはっきり伝える堂々とした魅力。",
      en: "You're the honest, playful energy source, and people smile around you. Your confident way of speaking your mind is your charm.",
    },
    keywords: { ko: "#솔직 #장난꾸러기 #에너지", ja: "#素直 #いたずらっ子 #エネルギー", en: "#honest #playful #energetic" },
  },
};
