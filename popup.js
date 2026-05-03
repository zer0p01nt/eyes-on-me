const taskInput = document.getElementById("taskName");
const sitesInput = document.getElementById("allowedSites");
const limitInput = document.getElementById("limitMinutes");
const statusText = document.getElementById("statusText");

// 팝업 열릴 때 데이터 불러오기
chrome.storage.local.get(
  ["task", "sites", "isRunning", "limitMinutes"],
  (data) => {
    if (data.task) taskInput.value = data.task;
    // 배열로 저장된 데이터를 다시 콤마 문자열로 변환
    if (data.sites) sitesInput.value = data.sites.join(", ");

    if (data.limitMinutes) limitInput.value = data.limitMinutes;

    updateStatusUI(data.isRunning);
  },
);

// 입력할 때마다 실시간으로 내용 저장
const saveTemporarily = () => {
  const task = taskInput.value;
  const sites = sitesInput.value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");
  const limitMinutes = parseInt(limitInput.value) || 3; // 기본값 3분
  chrome.storage.local.set({ task, sites, limitMinutes });
};

taskInput.addEventListener("input", saveTemporarily);
sitesInput.addEventListener("input", saveTemporarily);
limitInput.addEventListener("input", saveTemporarily);

// 집중 시작
document.getElementById("saveBtn").addEventListener("click", () => {
  const task = taskInput.value;
  const sites = sitesInput.value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");

  if (!task || sites.length === 0) {
    alert("할 일과 허용 사이트를 모두 입력해주세요!");
    return;
  }

  chrome.storage.local.set({ isRunning: true }, () => {
    updateStatusUI(true);
    alert(
      `집중 모드 시작! 딴 짓은 ${limitInput.value}분까지만 허용할게요. 화이팅!`,
    );
  });
});

// 집중 종료
document.getElementById("stopBtn").addEventListener("click", () => {
  chrome.storage.local.set({ isRunning: false }, () => {
    updateStatusUI(false);
    alert("집중 모드를 종료했습니다. 수고하셨어요!");
  });
});

// UI 업데이트 함수 분리
function updateStatusUI(isRunning) {
  if (isRunning) {
    statusText.innerText = "현재 상태: 🔥 집중 모드";
    statusText.style.color = "#e74c3c";
  } else {
    statusText.innerText = "현재 상태: 💤 대기 중";
    statusText.style.color = "#666";
  }
}
