document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const statusText = document.getElementById("status");
  const pageNameInput = document.getElementById("pageNameInput");

  // Check the background script context to preserve active session states on popup toggle
  chrome.runtime.sendMessage({ action: "GET_STATUS" }, (response) => {
    if (response && response.isRecording) {
      startBtn.style.display = "none";
      stopBtn.style.display = "block";
      statusText.innerText = "🔴 Recording UI & API...";
      if (pageNameInput) pageNameInput.disabled = true;
    }
  });

  startBtn.addEventListener("click", () => {
    // Read the user's customized file name, falling back seamlessly if blank
    const pageName = pageNameInput?.value.trim() || "RecordedPage";

    startBtn.style.display = "none";
    stopBtn.style.display = "block";
    statusText.innerText = "🔴 Recording UI & API...";
    if (pageNameInput) pageNameInput.disabled = true;

    // Dispatch message containing the customized asset filename string
    chrome.runtime.sendMessage({
      action: "START_RECORDING",
      pageName: pageName,
    });
  });

  stopBtn.addEventListener("click", () => {
    stopBtn.style.display = "none";
    startBtn.style.display = "block";
    statusText.innerText = "✅ Processing Data...";

    chrome.runtime.sendMessage({ action: "STOP_RECORDING" });

    // Reset control fields back to their initial state
    if (pageNameInput) {
      pageNameInput.disabled = false;
      pageNameInput.value = "";
    }
  });
});
