import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import config from "./src/config/weddingConfig.js";

const escapeHtml = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Fills SEO / Open Graph placeholders in index.html from weddingConfig.js. */
function weddingMeta() {
  const { share } = config;
  const base = (share.siteUrl || "").replace(/\/$/, "");
  const values = {
    WEDDING_TITLE: share.title,
    WEDDING_DESCRIPTION: share.description,
    // Absolute URL is required by WhatsApp/Facebook previews once deployed.
    WEDDING_IMAGE: `${base}${share.image}`,
    WEDDING_URL: base || "/",
    // read by the inline preload script (a JS literal, not text)
    WEDDING_SHOW_INTRO: config.animation.showIntro ? "true" : "false",
  };
  return {
    name: "wedding-meta",
    transformIndexHtml(html) {
      return html.replace(/%(WEDDING_[A-Z_]+)%/g, (_, key) => escapeHtml(values[key] ?? ""));
    },
  };
}

export default defineConfig({
  plugins: [react(), weddingMeta()],
  server: {
    port: 5174,
    strictPort: true,
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Vendor chunks by package path. React's jsx-runtime must sit with
        // React: otherwise Rollup files it in the first chunk sharing it (it
        // landed in framer-motion's), and every visit then preloads that chunk.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          if (/node_modules[\\/]gsap[\\/]/.test(id)) return "gsap";
          if (/node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return "motion";
          return undefined;
        },
      },
    },
  },
});
