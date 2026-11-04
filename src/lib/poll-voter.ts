/** 브라우저마다 한 번 만들어 두는 무작위 번호 (원클릭 투표·밸런스 게임 한 표의 주인). 저장소를 못 쓰면 매번 새로 만듦 */
export function pollVoterId() {
  try {
    const saved = localStorage.getItem("rescene-poll-voter");
    if (saved) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem("rescene-poll-voter", id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
