// 10초마다 탭 상태 체크하는 알람 생성
chrome.alarms.create("tick", { periodInMinutes: 0.1 });

// 크롬 탭 확인해서 딴짓 감지하는 함수
async function checkTabStatus() {
  const data = await chrome.storage.local.get([
    "task",
    "sites",
    "isRunning",
    "limitMinutes",
    "storageOffTime",
  ]);
  if (!data.isRunning || !data.task || !data.sites) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (
    !tab ||
    !tab.url ||
    tab.url.startsWith("chrome://") ||
    tab.url.startsWith("whale://")
  )
    return;

  const isAllowed = data.sites.some((site) => tab.url.includes(site.trim()));
  const now = Date.now();

  if (isAllowed) {
    // 허용 사이트에 있다면 시작 시각 삭제
    chrome.storage.local.set({ storageOffTime: null });
  } else {
    // 딴짓 중인 경우
    let startTime = data.storageOffTime;

    if (!startTime) {
      // 최초 딴짓 감지 시점 기록
      await chrome.storage.local.set({ storageOffTime: now });
    } else {
      // 경과 시간 계산
      const limitMin = Number(data.limitMinutes) || 1;
      const elapsedSeconds = (now - Number(startTime)) / 1000;
      const limitSeconds = limitMin * 60;

      if (elapsedSeconds >= limitSeconds) {
        // alert 주입
        chrome.scripting
          .executeScript({
            target: { tabId: tab.id },
            func: (taskName) => {
              alert(
                `👀 지켜보고 있다!\n\n지금 ${taskName} 하기로 했잖아요. 얼른 돌아가세요!`,
              );
            },
            args: [data.task],
          })
          .catch((err) => console.log("Script injection failed: ", err));

        // 알림 후 기준점을 현재로 갱신 (반복 알림 방지 및 재시작)
        chrome.storage.local.set({ storageOffTime: now });
      }
    }
  }
}

// 1. 10초마다 자동으로 체크 (alarms 설정)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "tick") checkTabStatus();
});

// 2. 사용자가 탭을 바꿀 때 즉시 체크
chrome.tabs.onActivated.addListener(checkTabStatus);

// 3. 탭 주소가 바뀔 때 즉시 체크
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) checkTabStatus();
});
