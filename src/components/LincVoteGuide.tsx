import type { Locale } from "@/i18n/config";
import { ExternalButton } from "./ui";

// LiNC 공식 투표 안내(2026-06-29), 2026-11-06 확인.
// 회차별 RESCENE 후보 등록은 미확인: 진행 중인 투표로 자동 등록하지 않음.
const guideUrl = "https://help.stayge.io/ko/articles/SBS인기가요-사전투표-안내-34d052e7";
const messages = {
  ko: {
    title: "SBS 인기가요 사전투표 · LiNC(링크)",
    badge: "유료 GEM 사용 시 결제 필요",
    cost: "GEM(젬)은 돈을 내고 구매하는 유료 재화예요. GEM으로 투표하려면 결제가 필요해요. 팬포인트로도 투표할 수 있어 결제가 필수는 아니에요. 결제 전 앱에서 가격과 사용할 재화를 확인해 주세요.",
    period: "매주 월요일 12:00 ~ 금요일 23:59 (한국 시간 · 일본 시간과 동일)",
    limit: "1표 = 30팬포인트 또는 8GEM · 1곡을 선택해 하루 최대 10표",
    steps: [
      "LiNC 앱을 설치하고 로그인해요.",
      "앱의 SBS 인기가요 사전투표를 열고, 해당 회차에 RESCENE(리센느)가 후보로 있는지 확인해요.",
      "후보 목록에 있는 리센느의 곡을 선택하고, 사용할 재화와 투표 수를 확인한 뒤 투표해요.",
      "투표 완료 후 인증서를 확인해요. 마이 프로필 → 투표 인증서에서도 확인할 수 있어요.",
    ],
    note: "사전투표 방법 안내예요. 현재 회차의 리센느 후보 등록·출연을 확정하는 안내는 아니에요. 실제 진행 여부와 변경된 규칙은 앱 공지를 우선 확인해 주세요.",
    source: "공식 투표 안내",
    app: "LiNC 앱 안내·다운로드",
    checked: "공식 안내 확인: 2026.11.06",
  },
  ja: {
    title: "SBS 人気歌謡 事前投票 · LiNC",
    badge: "有料GEMの利用には購入が必要",
    cost: "GEM（ジェム）は有料アイテムです。GEMで投票するには購入が必要です。ファンポイントでも投票できるため、課金は必須ではありません。購入前にアプリで価格と使用するアイテムを確認してください。",
    period: "毎週月曜日12:00〜金曜日23:59（韓国時間＝日本時間）",
    limit: "1票＝30ファンポイントまたは8GEM · 1曲を選んで1日最大10票",
    steps: [
      "LiNCアプリをインストールしてログインします。",
      "SBS人気歌謡の事前投票を開き、その回の候補にRESCENEがいるか確認します。",
      "候補一覧からRESCENEの曲を選び、使用するアイテムと票数を確認して投票します。",
      "投票完了後、投票証明書を確認します。マイプロフィール → 投票証明書からも確認できます。",
    ],
    note: "事前投票の方法案内です。現在の回のRESCENEの候補入り・出演を確定するものではありません。開催状況と最新ルールはアプリのお知らせを確認してください。",
    source: "公式投票ガイド",
    app: "LiNCアプリ案内・ダウンロード",
    checked: "公式案内確認：2026.11.06",
  },
  en: {
    title: "SBS Inkigayo pre-voting · LiNC",
    badge: "GEM votes require a paid purchase",
    cost: "GEM is a paid currency: you must pay to buy GEM for voting. You can also vote with Fan Points, so payment is optional. Check the price and the currency you will use in the app before purchasing.",
    period: "Every Monday 12:00–Friday 23:59 KST (UTC+9, same as Japan)",
    limit: "1 vote = 30 Fan Points or 8 GEM · Choose one song, up to 10 votes per day",
    steps: [
      "Install the LiNC app and log in.",
      "Open SBS Inkigayo pre-voting and check whether RESCENE is nominated in the current round.",
      "Choose RESCENE’s song from the nominees, check your currency and vote count, then vote.",
      "Check your voting certificate after voting. You can also find it in My Profile → Voting Certificate.",
    ],
    note: "This is a pre-voting guide, not confirmation of RESCENE’s nomination or appearance in the current episode. Check the app notices for the current poll and any rule changes.",
    source: "Official voting guide",
    app: "LiNC app info & download",
    checked: "Official guide checked: 2026-11-06",
  },
};

export default function LincVoteGuide({ locale }: { locale: Locale }) {
  const text = messages[locale];
  const sourceUrl = locale === "ja" ? guideUrl.replace("/ko/", "/ja/") : guideUrl;

  return (
    <section aria-labelledby="linc-vote-title" className="card mb-6 p-5 sm:p-6">
      <h2 id="linc-vote-title" className="text-lg font-bold">{text.title}</h2>
      <p role="note" className="mt-3 border-2 border-blush-400 bg-blush-100 px-3 py-2 text-sm">
        <strong className="block">{text.badge}</strong>
        <span className="mt-1 block leading-relaxed">{text.cost}</span>
      </p>
      <p className="mt-3 bg-lilac-50 px-3 py-2 text-sm font-semibold">{text.period}</p>
      <p className="mt-2 text-sm">{text.limit}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
        {text.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">{text.note}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ExternalButton href="https://www.stayge.io/linc" variant="solid">{text.app}</ExternalButton>
        <ExternalButton href={sourceUrl}>{text.source}</ExternalButton>
      </div>
      <p className="mt-3 text-xs text-ink-soft">{text.checked}</p>
    </section>
  );
}
