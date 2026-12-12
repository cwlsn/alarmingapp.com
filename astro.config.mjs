// @ts-check
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  site: "https://alarmingapp.com",
  trailingSlash: "never",
  build: { format: "file" },
  integrations: [react(), mdx(), sitemap()],
  // Shiki's inline styles cannot pass the CSP, and the content has no code blocks to color.
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      // Scripts and stylesheets are hashed. Inline style attributes carry CSS variables and island styles.
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ],
    },
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Arbutus Slab",
      cssVariable: "--font-wordmark",
      fallbacks: ["Georgia", "serif"],
      options: {
        variants: [{ src: ["./src/assets/fonts/ArbutusSlab-Regular.woff2"], weight: 400, style: "normal" }],
      },
    },
  ],
});
