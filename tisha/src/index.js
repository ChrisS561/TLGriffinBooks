import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/marcellus/400.css";
import "./index.css";
import App from "./App";
import { BrowserRouter } from "react-router-dom";

// After an update is published, a page that was already open asks for files that no longer
// exist. Loading it again gets the new ones. The time check stops it from repeating.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("reloadedAt"));
  if (Date.now() - last < 10000) return;
  event.preventDefault();
  sessionStorage.setItem("reloadedAt", String(Date.now()));
  window.location.reload();
});

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <BrowserRouter>
        <App />
    </BrowserRouter>
  </React.StrictMode>
);
