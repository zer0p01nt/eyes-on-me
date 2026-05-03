let offTaskSeconds = 0;

setInterval(async () => {
  // isRunning 상태까지 함께 가져옴
  const data = await chrome.storage.local.get(["task", "sites", "isRunning"]);

  // 기능이 꺼져있거나 설정이 없으면 작동 안 함
  if (!data.isRunning || !data.task || !data.sites) {
    offTaskSeconds = 0; // 초기화
    return;
  }

  // 저장된 분을 초로 환산, 없으면 기본 180초(3분)
  const limitMinutes = (data.limitMinutes || 3) * 60;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (
    !tab ||
    !tab.url ||
    tab.url.startsWith("chrome://") ||
    tab.url.startsWith("whale://")
  )
    return;

  const isAllowed = data.sites.some((site) => tab.url.includes(site.trim()));

  if (isAllowed) {
    offTaskSeconds = 0;
  } else {
    offTaskSeconds += 10;

    if (offTaskSeconds >= limitMinutes) {
      chrome.scripting
        .executeScript({
          target: { tabId: tab.id },
          func: (taskName) => {
            alert(
              `👀 지켜보고 있다!\n\n지금 ${taskName} 하기로 했잖아요.\n얼른 돌아가세요!`,
            );
          },
          args: [data.task],
        })
        .catch((e) => console.log("알림 주입 실패(보안 페이지)"));

      offTaskSeconds = 0;
    }
  }
}, 10000);
