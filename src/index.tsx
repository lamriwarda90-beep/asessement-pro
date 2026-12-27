import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found.");
}

const root = createRoot(rootElement);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Assessment Pro PWA registration
if (
  process.env.NODE_ENV === "production" &&
  "serviceWorker" in navigator &&
  window.isSecureContext
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js", {
        scope: "/",
        updateViaCache: "none",
      })
      .then((registration) => {
        console.log(
          "Assessment Pro service worker registered:",
          registration.scope
        );
      })
      .catch((error) => {
        console.error("Service worker registration failed:", error);
      });
  });
}
