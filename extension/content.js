console.log("🚀 Omniscient Live Inspector Widget Deployed...");

// Connect the cross-world custom API log router
window.addEventListener("POM_BOT_API_HIT", (event) => {
  chrome.runtime.sendMessage({ type: "API_CALL", data: event.detail });
});

let activeInspectorElement = null;
let visualPromptWidget = null;

// Inject custom indicator tracking frames directly into the page layer
const stylesheet = document.createElement("style");
stylesheet.textContent = `
  .pom-bot-hover-highlight {
    outline: 2px dashed #7367f0 !important;
    outline-offset: 2px !important;
    transition: outline 0.15s ease-in-out !important;
  }
  #pom-bot-interactive-prompt {
    font-family: 'Public Sans', system-ui, -apple-system, sans-serif !important;
    position: absolute !important;
    z-index: 100000000 !important;
    background: #2f2b3d !important;
    color: #fff !important;
    padding: 6px 12px !important;
    border-radius: 6px !important;
    box-shadow: 0 4px 18px rgba(15, 12, 26, 0.45) !important;
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
    pointer-events: auto !important;
  }
  .pom-widget-btn {
    border: none !important;
    padding: 3px 10px !important;
    border-radius: 4px !important;
    font-weight: bold !important;
    cursor: pointer !important;
    font-size: 11px !important;
    text-transform: uppercase !important;
    transition: transform 0.1s ease !important;
  }
  .pom-widget-btn:active { transform: scale(0.92) !important; }
  #pom-widget-yes { background: #28c76f !important; color: #fff !important; }
  #pom-widget-no { background: #ea5455 !important; color: #fff !important; }
`;
document.head.appendChild(stylesheet);

// Universal structural DOM tree tracer
function scrapeStructuralPath(element) {
  if (!element) return {};

  const parentRow = element.closest("tr");
  const parentModal = element.closest(
    '[role="dialog"], .ant-modal, .modal, .MuiDialog-root',
  );
  const parentCard = element.closest(".ant-card, .card, .panel, .MuiCard-root");
  const labelElement =
    document.querySelector(`label[for="${element.id}"]`) ||
    element.closest("label");

  let rowAnchorText = null;
  if (parentRow) {
    // Collect neighboring column data tokens to uniquely identify this row
    rowAnchorText = Array.from(parentRow.querySelectorAll("td, th"))
      .map((cell) => cell.innerText?.trim())
      .filter((text) => text && text !== element.innerText?.trim())
      .join(" | ");
  } else if (parentCard && !parentModal) {
    rowAnchorText = parentCard
      .querySelector(".ant-card-head-title, .card-title, h1, h2, h3, h4")
      ?.innerText?.trim();
  }

  return {
    tag: element.tagName.toLowerCase(),
    id: element.id || "",
    name: element.getAttribute("name") || "",
    type: element.type || "",
    placeholder:
      element.placeholder || element.getAttribute("placeholder") || "",
    text: element.innerText?.trim() || element.value?.trim() || "",
    role: element.getAttribute("role") || "",
    className: element.className || "",
    insideRow: !!parentRow,
    insideModal: !!parentModal,
    insideCard: !!parentCard,
    anchorText: rowAnchorText,
    labelText: labelElement ? labelElement.innerText?.trim() : null,
  };
}

function renderFloatingPrompt(element) {
  if (!visualPromptWidget) {
    visualPromptWidget = document.createElement("div");
    visualPromptWidget.id = "pom-bot-interactive-prompt";
    visualPromptWidget.innerHTML = `
          <span style="font-size: 12px; font-weight: 600;">Record Element?</span>
          <button id="pom-widget-yes" class="pom-widget-btn">Yes</button>
          <button id="pom-widget-no" class="pom-widget-btn">No</button>
        `;
    document.body.appendChild(visualPromptWidget);

    visualPromptWidget
      .querySelector("#pom-widget-yes")
      .addEventListener("click", (e) => {
        e.stopPropagation();
        if (activeInspectorElement) {
          const context = scrapeStructuralPath(activeInspectorElement);
          const isFormInput = ["input", "textarea"].includes(
            activeInspectorElement.tagName.toLowerCase(),
          );

          chrome.runtime.sendMessage({
            type: "UI_ACTION",
            data: {
              action: isFormInput ? "fill" : "click",
              ...context,
              value: isFormInput ? activeInspectorElement.value : undefined,
            },
          });
          console.log("✅ Element path captured successfully:", context);
        }
        dismissHighlight();
      });

    visualPromptWidget
      .querySelector("#pom-widget-no")
      .addEventListener("click", (e) => {
        e.stopPropagation();
        dismissHighlight();
      });
  }

  const rect = element.getBoundingClientRect();
  const scrollY = window.scrollY;
  const scrollX = window.scrollX;

  visualPromptWidget.style.display = "flex";
  visualPromptWidget.style.top = `${rect.top + scrollY - 38}px`;
  visualPromptWidget.style.left = `${rect.left + scrollX}px`;
}

function dismissHighlight() {
  if (activeInspectorElement) {
    activeInspectorElement.classList.remove("pom-bot-hover-highlight");
    activeInspectorElement = null;
  }
  if (visualPromptWidget) {
    visualPromptWidget.style.display = "none";
  }
}

// Global Capture Phase hover detection listeners
document.addEventListener(
  "mouseover",
  (event) => {
    if (event.target.closest("#pom-bot-interactive-prompt")) return;

    const targetCandidate = event.target.closest(
      'p, span, button, a, input, td, th, [role="combobox"], .ant-select-selector',
    );
    if (!targetCandidate || targetCandidate === activeInspectorElement) return;

    if (activeInspectorElement) {
      activeInspectorElement.classList.remove("pom-bot-hover-highlight");
    }

    activeInspectorElement = targetCandidate;
    activeInspectorElement.classList.add("pom-bot-hover-highlight");
    renderFloatingPrompt(activeInspectorElement);
  },
  true,
);

document.addEventListener(
  "mouseleave",
  (event) => {
    if (event.target.tagName?.toLowerCase() === "html") {
      dismissHighlight();
    }
  },
  true,
);
