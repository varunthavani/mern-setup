import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Self-hosted fonts (only the weights/subsets actually used).
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/noto-serif-gujarati/gujarati-400.css";
import "@fontsource/noto-serif-gujarati/gujarati-600.css";
import "@fontsource/noto-serif-gujarati/gujarati-700.css";
import "@fontsource/hind-vadodara/gujarati-400.css";
import "@fontsource/hind-vadodara/gujarati-500.css";
import "@fontsource/hind-vadodara/gujarati-600.css";
import "@fontsource/hind-vadodara/gujarati-700.css";
import "@fontsource/hind-vadodara/latin-500.css";
import "@fontsource/hind-vadodara/latin-600.css";
import "@fontsource/noto-serif-devanagari/devanagari-500.css";

// Only what the closed kankotri and the floating controls need blocks the
// first paint; every section's styles load with the invitation itself
// (imported by MainSite.jsx, after these, in the same cascade order).
import "./styles/base.css";
import "./styles/intro.css";

import config from "./config/weddingConfig.js";
import App from "./App.jsx";

// Apply the configurable colour theme as CSS custom properties.
const toKebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
for (const [k, v] of Object.entries(config.theme || {})) {
  document.documentElement.style.setProperty(`--c-${toKebab(k)}`, v);
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
