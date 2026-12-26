import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui";
import { PRIVACY_EFFECTIVE_DATE, privacyOfficer } from "@/data/privacy";
import { getI18n, setRequestLocale, type LocaleParams } from "@/i18n/server";
import { localeAlternates } from "@/lib/seo";

async function pageMetadata({ params }: LocaleParams): Promise<Metadata> {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return { title: m.privacy.title };
}

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-bold">
        {n}. {title}
      </h2>
      <div className="space-y-2 text-sm leading-relaxed text-ink-soft [&_b]:text-ink">{children}</div>
    </section>
  );
}

const th = "border border-lilac-200 bg-lilac-50 px-2 py-1.5 text-left font-semibold text-ink";
const td = "border border-lilac-200 px-2 py-1.5 align-top";

/** 본문은 한국어로만 둠 (법적 문서라 번역본과 뜻이 어긋나지 않게). 다른 언어로 볼 때는 위에 안내만 */
export default async function PrivacyPage({ params }: LocaleParams) {
  await setRequestLocale(params);
  const { m } = await getI18n();
  return (
    <div className="mx-auto max-w-3xl">
      {m.privacy.koreanOnly && <p className="mb-4 border border-lilac-200 bg-lilac-50 px-4 py-2.5 text-sm">ℹ️ {m.privacy.koreanOnly}</p>}
      <PageHeader
        eyebrow="Privacy"
        title="개인정보처리방침"
        description={`RESCENE 팬사이트(비공식, 이하 "사이트")가 회원의 개인정보를 어떻게 다루는지 알려드려요. 시행일: ${PRIVACY_EFFECTIVE_DATE}`}
      />

      <div className="card space-y-7 p-5 sm:p-6">
        <Section n={1} title="수집하는 개인정보">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs sm:text-sm">
              <thead>
                <tr>
                  <th className={th}>언제</th>
                  <th className={th}>항목</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>이메일로 가입</td>
                  <td className={td}>이메일, 비밀번호(복원할 수 없는 해시로만 저장), 닉네임, 가입할 때 동의한 항목(만 14세 이상·개인정보·게시판 규칙, 선택한 경우 투표·이벤트 알림)과 동의한 시각</td>
                </tr>
                <tr>
                  <td className={td}>구글로 가입·로그인</td>
                  <td className={td}>구글이 보내주는 이메일, 이름, 프로필 사진 주소, 구글 회원 식별값 / 닉네임</td>
                </tr>
                <tr>
                  <td className={td}>카카오로 가입·로그인</td>
                  <td className={td}>카카오가 보내주는 닉네임, 프로필 사진 주소, 카카오 회원 식별값, 이메일(동의한 경우) / 닉네임</td>
                </tr>
                <tr>
                  <td className={td}>사이트를 쓰는 동안</td>
                  <td className={td}>
                    내가 쓴 글·댓글·첨부 사진과 영상, 추천·비추천과 신고 기록, 포카 인증 사진과 도감 이미지 공개 동의 여부, 도감에 없는 카드 제보(사진·카드 정보·메모),
                    운영자에게 보낸 문의와 답변(운영자가 답변에 붙인 사진 포함, 보낸 회원과 운영자만 볼 수 있음), 응원 롤링페이퍼에 남긴 응원, 생일 롤링페이퍼에 남긴 쪽지(내용·색·스티커, 닉네임과 함께 공개), 리센느 수능 답안과 점수·제출 시각(순위·점수·등급은 닉네임과 국기와 함께 공개), 공식영상에 남긴 소감(닉네임·국기와 함께 공개)과 누른 좋아요(누가 눌렀는지는 공개하지 않고 수만 보여 줌), 퀴즈 배틀 기록(점수·걸린 시간·대결 승패, 이번 주 랭킹에 닉네임과 함께 공개), 가입·로그인 시각, 친구 초대 이벤트 기록(내 초대 코드, 누구의 초대로 가입했는지, 공유 인증으로 넣은 X 글 주소, 티켓 수와 초대한 친구 수는 이벤트 순위에 닉네임과 함께 공개, 이벤트가 끝나고 당첨자 발표 뒤 지움), 이벤트에 당첨되면 문의로 보내 준 받는 분 이름·연락처·주소(경품 배송에만 쓰고 배송이 끝나면 바로 지움)
                  </td>
                </tr>
                <tr>
                  <td className={td}>접속할 때 자동으로</td>
                  <td className={td}>
                    IP 주소, 브라우저·기기 정보, 접속 시각 (사이트를 호스팅하는 업체의 서버 기록), 로그인 유지용 쿠키. 실시간 접속자 수를 세려고 지금 보고 있는 페이지 주소를 접속해 있는 동안만 주고받아요(이름·계정은 보내지 않고 저장하지 않음, 날짜별 최대 동시 접속자 수만 숫자로 남김). 로그인한 회원은 접속 시작·마지막 시각을 회원마다 한 줄만 덮어써서 운영자에게만 보여줘요. 방문 한 번에 화면을 본 시간(초)을 탭마다 만든 무작위 번호와 함께 저장해요(누구인지·본 페이지는 저장하지 않고 400일 뒤 지움). 같은 곳에서 가짜 기록을 쌓지 못하게 IP 주소를 알아볼 수 없게 바꾼 값(해시)을 다음 날까지만 함께 두었다가 지워요. 갤러리 글 조회수도 같은 곳에서 하루 한 번만 세려고 같은 방식의 해시와 글 번호를 이틀 동안만 보관하고 지워요(누가 어떤 글을 봤는지는 알 수 없음). 로그인한 회원은 사이트에 온 날짜(하루 한 번), 출석 체크한 날과 경험치 기록(무엇으로 몇 점을 받았는지), 오늘의 투표 체크 기록을 저장해요. 내 정보에서 나라를 고르면 그 나라 코드(KR, JP 등)를 저장해 닉네임 옆 국기로 누구나 볼 수 있게 보여주고, ‘선택 안 함’으로 바꾸면 지워요(접속 위치로 알아내지 않음). 생일카페 페이지에서 ‘내 위치’를 누르면 브라우저가 알려 준 위치를 이 기기 안에서 거리 계산에만 쓰고, 저장하거나 서버로 보내지 않아요. 알림을 켜면 알림을 보낼 기기 주소(브라우저가 만든 값)와 언어를 저장하고, 알림을 끄거나 탈퇴하면 지워요. 이 기기로 투표 알림(아침·저녁)과 내 글 댓글·답글, 문의 답변 알림을 보내요. 홈 화면 원클릭 투표에 참여하거나 ‘나와 닮은 리센느 멤버는?’ 테스트를 끝까지 하면 고른 보기(테스트는 나온 결과)와, 같은 곳에서 몰표를 넣지
                    못하게 IP 주소를 알아볼 수 없게 바꾼 값(해시). 퀴즈 배틀을 끝까지 풀면 로그인하지 않아도 직접 정한 별명·점수·걸린 시간·대결 상대
                    별명과 승패, 같은 해시가 운영자 확인용으로 남아요(공개되지 않음)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>주민등록번호, 실명, 전화번호, 주소, 결제 정보는 받지 않아요.</p>
        </Section>

        <Section n={2} title="쓰는 목적">
          <ul className="list-inside list-disc space-y-0.5">
            <li>회원 확인과 로그인 유지, 가입 인증 메일 보내기</li>
            <li>게시판·포카 도감·칭호·랭킹 같은 사이트 기능 제공</li>
            <li>신고·문의 처리와 답변, 도배·광고·부정 이용 막기, 게시판 규칙 위반 대응</li>
          </ul>
          <p>광고나 마케팅에는 쓰지 않고, 사이트로 돈을 벌지 않아요.</p>
        </Section>

        <Section n={3} title="보관 기간과 파기">
          <ul className="list-inside list-disc space-y-0.5">
            <li>
              <b>회원 탈퇴하면 바로 지워요.</b> 계정과 함께 글·댓글·추천·신고·문의·포카 인증·제보 기록, 내가 올린 사진 파일이
              삭제돼요. (내 정보 → 회원 탈퇴)
            </li>
            <li>
              도감 이미지로 공개에 동의해 쓰인 사진은 다 같이 채우는 도감의 일부라서 탈퇴 후에도 남고, 제공자 닉네임
              표시만 지워져요. 사진도 지우길 원하면 아래 연락처로 요청해 주세요.
            </li>
            <li>서버 접속 기록은 호스팅 업체의 보관 정책에 따라 짧게 보관된 뒤 자동으로 지워져요.</li>
            <li>서비스 업체의 백업에 남아 있는 정보는 그 업체의 백업 주기에 따라 지워져요.</li>
          </ul>
          <p>지울 때는 데이터베이스와 저장소에서 복구할 수 없게 삭제해요.</p>
        </Section>

        <Section n={4} title="다른 곳에 주는 경우">
          <p>
            회원의 개인정보를 다른 사람이나 회사에 주지 않아요. 다만 법령에 따라 수사기관 등이 정해진 절차로 요청하는
            경우는 예외예요.
          </p>
        </Section>

        <Section n={5} title="처리 위탁과 국외 이전">
          <p>사이트를 운영하는 데 필요한 아래 서비스에 개인정보 처리를 맡기고 있고, 이 과정에서 정보가 국외에 저장돼요.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-xs sm:text-sm">
              <thead>
                <tr>
                  <th className={th}>업체 (국가)</th>
                  <th className={th}>맡기는 일</th>
                  <th className={th}>옮겨지는 정보</th>
                  <th className={th}>저장 위치</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Supabase Inc. (미국)</td>
                  <td className={td}>회원·로그인 관리, 데이터베이스, 사진 저장, 가입 인증 메일</td>
                  <td className={td}>1번의 회원 정보와 사이트 이용 정보 전부</td>
                  <td className={td}>일본 (도쿄)</td>
                </tr>
                <tr>
                  <td className={td}>Vercel Inc. (미국)</td>
                  <td className={td}>웹사이트 호스팅, 쿠키 없는 방문 통계(어느 페이지·어느 사이트에서 왔는지)</td>
                  <td className={td}>접속 기록(IP, 브라우저 정보), 요청에 담긴 로그인 쿠키</td>
                  <td className={td}>일본 (도쿄) 및 전 세계 전송망</td>
                </tr>
                <tr>
                  <td className={td}>Cloudflare, Inc. (미국)</td>
                  <td className={td}>게시판 사진·영상, 포카 도감·인증 사진 저장과 전송 (Supabase 사진 저장소에서 차례로 옮기는 중)</td>
                  <td className={td}>회원이 올린 사진·영상 파일 (인증 사진은 비공개로 보관)</td>
                  <td className={td}>아시아·태평양 및 전 세계 전송망</td>
                </tr>
                <tr>
                  <td className={td}>DeepL SE (독일)</td>
                  <td className={td}>게시판 글·댓글 번역 (방문자가 번역 버튼을 누를 때)</td>
                  <td className={td}>번역할 글 제목·본문 또는 댓글 내용 (닉네임·계정 정보는 보내지 않음)</td>
                  <td className={td}>독일 (EU)</td>
                </tr>
                <tr>
                  <td className={td}>Google LLC (미국)</td>
                  <td className={td}>포카 인증 확인 보조 (운영자가 어떤 카드인지 확인이 어려운 인증에 한해 AI 판별을 요청할 때, Gemini)</td>
                  <td className={td}>해당 인증 사진 1장과 그 멤버의 도감 카드 목록 (닉네임·계정 정보는 보내지 않음). 무료 등급 특성상 Google 이 서비스 개선에 이용할 수 있어요</td>
                  <td className={td}>미국</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            옮기는 때·방법: 사이트를 이용할 때마다 암호화된 연결(HTTPS)로 전송돼요. 보관 기간: 3번과 같아요. 국외 이전을
            원하지 않으면 가입하지 않거나 탈퇴하면 되지만, 그 경우 회원 기능은 쓸 수 없어요.
          </p>
          <p>
            구글·카카오 로그인은 회원이 직접 고른 경우에만, 그 회사에 로그인해서 1번의 정보를 받아오는 방식이에요.
          </p>
        </Section>

        <Section n={6} title="쿠키">
          <p>
            로그인을 유지하려고 쿠키를 써요. 광고·추적 쿠키는 쓰지 않아요. 브라우저 설정에서 쿠키를 막을 수 있지만, 그러면
            로그인이 안 돼요. 같은 글의 조회수가 새로고침마다 오르지 않게, 본 글 번호를 브라우저 탭에 잠깐 기억해요(탭을
            닫으면 지워짐). 원클릭 투표는 로그인 없이 한 표만 넣도록 브라우저에 무작위 번호와 고른 보기를 기억해요.
          </p>
        </Section>

        <Section n={7} title="회원의 권리">
          <ul className="list-inside list-disc space-y-0.5">
            <li>내 정보 보기와 닉네임 바꾸기: 로그인 → 위쪽 닉네임 → 내 정보</li>
            <li>글·댓글 지우기: 각 글에서 직접 삭제</li>
            <li>모든 정보 지우기: 내 정보 → 회원 탈퇴</li>
            <li>그 밖에 열람·정정·삭제·처리 정지 요청: 문의 화면이나 아래 연락처로 요청하면 지체 없이 처리해요</li>
          </ul>
        </Section>

        <Section n={8} title="만 14세 미만">
          <p>만 14세 미만은 보호자 동의 절차를 갖추지 않아 가입할 수 없어요. 확인되면 계정을 삭제해요.</p>
        </Section>

        <Section n={9} title="안전하게 지키기 위한 조치">
          <ul className="list-inside list-disc space-y-0.5">
            <li>비밀번호는 원래 값으로 되돌릴 수 없는 해시(bcrypt)로만 저장해요. 운영자도 볼 수 없어요.</li>
            <li>모든 연결은 HTTPS로 암호화돼요.</li>
            <li>데이터베이스 접근 규칙으로 본인 정보는 본인만 바꿀 수 있고, 포카 인증 원본 사진은 본인과 운영자만 볼 수 있어요.</li>
            <li>관리자 기능은 운영자 계정에서만 쓸 수 있어요.</li>
          </ul>
        </Section>

        <Section n={10} title="개인정보 보호책임자와 문의">
          <p>
            <b>
              {privacyOfficer.name} ({privacyOfficer.role})
            </b>
            <br />
            연락처: {privacyOfficer.contact || "사이트의 문의 화면"}{" "}
            <Link href="/contact" className="underline">
              (문의하기)
            </Link>
          </p>
          <p>개인정보 침해로 도움이 필요하면 아래 기관에도 문의할 수 있어요.</p>
          <ul className="list-inside list-disc space-y-0.5">
            <li>개인정보침해 신고센터: (국번 없이) 118 · privacy.kisa.or.kr</li>
            <li>개인정보 분쟁조정위원회: 1833-6972 · kopico.go.kr</li>
            <li>대검찰청: (국번 없이) 1301 · spo.go.kr</li>
            <li>경찰청: (국번 없이) 182 · ecrm.police.go.kr</li>
          </ul>
        </Section>

        <Section n={11} title="방침이 바뀌면">
          <p>내용이 바뀌면 시행 7일 전부터 사이트에 알려요. 이 방침은 {PRIVACY_EFFECTIVE_DATE}부터 적용돼요.</p>
        </Section>
      </div>
    </div>
  );
}

/** 대표 주소: 미리 만든 페이지는 실제 경로가 /ko/privacy 같은 언어 경로라서, 언어 없는 주소로 직접 적어 줌 */
export async function generateMetadata(props: Parameters<typeof pageMetadata>[0]): Promise<Metadata> {
  return { ...(await pageMetadata(props)), alternates: await localeAlternates("/privacy") };
}
