/** 가입할 때 '투표·이벤트 알림 받기'에 동의하고 브라우저 알림을 허용하면, 로그인 뒤 PushToggle 이 저절로 구독을 저장함 */
export const PUSH_OPTIN_KEY = "rescene-push-optin";

/** 클릭 안에서 불러야 함 (브라우저가 사용자 동작 없이 권한 창을 막음) */
export async function askPushPermission() {
  try {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return;
    const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (p === "granted") localStorage.setItem(PUSH_OPTIN_KEY, "1");
  } catch {}
}
