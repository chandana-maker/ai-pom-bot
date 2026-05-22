// This runs directly in the webpage's execution context
(function () {
  if (window.hasPomBotNetSpy) return;
  window.hasPomBotNetSpy = true;

  const { fetch: originalFetch } = window;

  window.fetch = async (...args) => {
    const response = await originalFetch(...args);
    const url = typeof args[0] === "string" ? args[0] : args[0].url;

    // Target typical API indicators or json data content headers
    if (
      url.includes("/api/") ||
      response.headers.get("content-type")?.includes("application/json")
    ) {
      try {
        const clonedResponse = response.clone();
        const jsonBody = await clonedResponse.json();

        // Dispatch a custom window event to pass data out of the isolated world boundary
        const event = new CustomEvent("POM_BOT_NET_CAP", {
          detail: {
            url: url,
            status: response.status,
            method: args[1]?.method || "GET",
            payload: jsonBody,
          },
        });
        window.dispatchEvent(event);
      } catch (e) {
        // Not JSON data, ignore safely
      }
    }
    return response;
  };
})();
