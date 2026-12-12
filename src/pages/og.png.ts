// The social preview image, drawn at build time: the dawn sky an alarm rings under, the icon, the name and the tagline.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { APIRoute } from "astro";
import { css, skyAt } from "../lib/skyPalette";
import { site } from "../site.config";

const width = 1200;
const height = 630;

function stars(): string {
  return Array.from({ length: 70 }, (_, index) => {
    const x = ((index * 0.618034) % 1) * width;
    const y = ((index * 0.414214 + 0.1) % 1) * height * 0.8;
    const radius = (0.6 + (index % 3) * 0.35) * 1.6;
    const opacity = 0.35 + (0.3 * ((index * 7) % 5)) / 4;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(2)}" fill="#fff" opacity="${opacity.toFixed(2)}"/>`;
  }).join("");
}

export const GET: APIRoute = () => {
  const root = process.cwd();
  const sky = skyAt(5 * 60 + 30);
  const icon = readFileSync(join(root, "src/assets/app/icon.png")).toString("base64");
  const [first, second] = ["An iPhone alarm clock whose", "snoozes get shorter."];
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${css(sky.top)}"/>
      <stop offset="0.6" stop-color="${css(sky.middle)}"/>
      <stop offset="1" stop-color="${css(sky.horizon)}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.27" cy="0.5" r="0.4">
      <stop offset="0" stop-color="#8c8cff" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#8c8cff" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="squircle"><rect x="110" y="155" width="320" height="320" rx="72"/></clipPath>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#sky)"/>
  ${stars()}
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <image x="110" y="155" width="320" height="320" clip-path="url(#squircle)" xlink:href="data:image/png;base64,${icon}"/>
  <rect x="110.5" y="155.5" width="319" height="319" rx="72" fill="none" stroke="#fff" stroke-opacity="0.18"/>
  <text x="500" y="282" font-family="Arbutus Slab" font-size="104" fill="#fff">${site.name}</text>
  <text x="502" y="362" font-family="Arbutus Slab" font-size="38" fill="#fff" fill-opacity="0.86">${first}</text>
  <text x="502" y="414" font-family="Arbutus Slab" font-size="38" fill="#fff" fill-opacity="0.86">${second}</text>
  <text x="502" y="482" font-family="Arbutus Slab" font-size="24" fill="#fff" fill-opacity="0.55">${site.domain}</text>
</svg>`;
  const png = new Resvg(svg, {
    font: {
      fontFiles: [join(root, "src/assets/fonts/ArbutusSlab-Regular.ttf")],
      loadSystemFonts: false,
      defaultFontFamily: "Arbutus Slab",
    },
  })
    .render()
    .asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
