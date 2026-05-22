let isRecording = false;
let targetTabId = null;
let sessionData = { ui: [], api: [], name: "RecordedPage" };

// Centralized Injection Engine to handle initial load, reloads, and redirects
function injectTrackingFramework(tabId) {
  console.log(`🤖 POM Bot: Deploying telemetry grid to Tab [${tabId}]...`);

  // 1. Inject UI Tracker into the ISOLATED world
  chrome.scripting
    .executeScript({
      target: { tabId: tabId },
      files: ["content.js"],
    })
    .catch((err) => console.warn("⚠️ UI Injection delayed:", err));

  // 2. Inject Network Spy (Fetch & XHR) into the MAIN execution world context
  chrome.scripting
    .executeScript({
      target: { tabId: tabId },
      world: "MAIN",
      func: () => {
        if (window.hasPomBotNetSpy) return;
        window.hasPomBotNetSpy = true;

        console.log("📡 Network Interception grid online.");

        // --- PROTOCOL 1: PATCH FETCH ---
        const { fetch: originalFetch } = window;
        window.fetch = async (...args) => {
          const response = await originalFetch(...args);
          const url = typeof args[0] === "string" ? args[0] : args[0].url;
          const normalizedUrl = url.toLowerCase();
          const normalizedContentType =
            response.headers.get("content-type")?.toLowerCase() || "";

          if (
            normalizedUrl.includes("api") ||
            normalizedContentType.includes("application/json")
          ) {
            window.dispatchEvent(
              new CustomEvent("POM_BOT_API_HIT", {
                detail: {
                  url,
                  status: response.status,
                  method: args[1]?.method || "GET",
                },
              }),
            );
          }
          return response;
        };

        // --- PROTOCOL 2: PATCH XMLHTTPREQUEST (XHR) ---
        const OldXHR = window.XMLHttpRequest;
        function NewXHR() {
          const xhr = new OldXHR();
          let interceptedMethod = "GET";
          let interceptedUrl = "";

          const originalOpen = xhr.open;
          xhr.open = function (method, url, ...rest) {
            interceptedMethod = method;
            interceptedUrl = url;
            return originalOpen.call(this, method, url, ...rest);
          };

          xhr.addEventListener("load", function () {
            const normalizedUrl = interceptedUrl.toLowerCase();
            const normalizedContentType =
              xhr.getResponseHeader("content-type")?.toLowerCase() || "";

            if (
              normalizedUrl.includes("api") ||
              normalizedContentType.includes("application/json")
            ) {
              window.dispatchEvent(
                new CustomEvent("POM_BOT_API_HIT", {
                  detail: {
                    url: interceptedUrl,
                    status: xhr.status,
                    method: interceptedMethod,
                  },
                }),
              );
            }
          });

          return xhr;
        }
        window.XMLHttpRequest = NewXHR;
      },
    })
    .catch((err) => console.warn("⚠️ Network Injection delayed:", err));
}

// Watch tab updates to log redirection URLs and heal scripts across page loads
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (isRecording && tabId === targetTabId) {
    // Catch dynamic redirect URLs immediately to map page navigation workflows
    if (changeInfo.url) {
      console.log(
        `🧭 POM Bot: Captured page transition to -> ${changeInfo.url}`,
      );
      sessionData.ui.push({
        action: "navigation",
        url: changeInfo.url,
        title: tab.title || "Next Page",
      });
    }

    // Re-deploy tracking frames once the page lifecycle load stabilizes
    if (changeInfo.status === "complete") {
      injectTrackingFramework(tabId);
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "GET_STATUS") {
    sendResponse({ isRecording: isRecording });
    return true;
  } else if (message.action === "START_RECORDING") {
    isRecording = true;
    sessionData = { ui: [], api: [], name: message.pageName || "RecordedPage" };

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        targetTabId = tabs[0].id;
        injectTrackingFramework(targetTabId);
      }
    });
  } else if (message.action === "STOP_RECORDING") {
    isRecording = false;
    targetTabId = null;
    console.log(
      "Stopping session. Compiling and sending telemetry payload...",
      sessionData,
    );

    fetch("http://localhost:3000/generate-pom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pageName: sessionData.name,
        uiActions: sessionData.ui,
        apiActions: sessionData.api,
      }),
    })
      .then((res) => res.json())
      .then((data) => console.log("Backend response processed:", data))
      .catch((err) =>
        console.error("Error writing to asset compiler server:", err),
      );
  } else if (message.type === "UI_ACTION" && isRecording) {
    sessionData.ui.push(message.data);
  } else if (message.type === "API_CALL" && isRecording) {
    sessionData.api.push(message.data);
  }
});
