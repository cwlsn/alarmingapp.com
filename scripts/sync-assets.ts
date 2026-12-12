// Copies the app's visual assets into this site so the build never depends on the sibling repo.
// Run: pnpm sync-assets [path/to/alarming]   (defaults to ../alarming)
//
// The Arbutus Slab font is subset to Latin and converted to woff2 with fontTools' pyftsubset.
// Set PYFTSUBSET to its path, or have it on PATH. Without it the committed woff2 is kept.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const app = resolve(root, process.argv[2] ?? "../alarming");
const out = join(root, "src/assets");

function copy(from: string, to: string): void {
  mkdirSync(dirname(join(out, to)), { recursive: true });
  copyFileSync(join(app, from), join(out, to));
  console.log(`copied ${from} -> src/assets/${to}`);
}

copy("Resources/Assets.xcassets/AppIcon.appiconset/icon.png", "app/icon.png");
copy("docs/logo.png", "app/logo.png");
for (const name of readdirSync(join(app, "docs/screenshots"))) {
  if (name.endsWith(".png")) copy(`docs/screenshots/${name}`, `app/screenshots/${name}`);
}
copy("Resources/Fonts/OFL.txt", "fonts/OFL.txt");
// Only for drawing the social image at build time; pages use the woff2 below.
copy("Resources/Fonts/ArbutusSlab-Regular.ttf", "fonts/ArbutusSlab-Regular.ttf");

/** Bounding box of an absolute-command SVG path (M, L, H, V, C, Q, Z), control points included. */
function bounds(d: string): { minX: number; minY: number; maxX: number; maxY: number } {
  const tokens = d.match(/[MLHVCQZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let command = "";
  let x = 0;
  let y = 0;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < tokens.length;) {
    const token = tokens[i]!;
    if (/[A-Z]/i.test(token)) {
      if (token !== token.toUpperCase()) throw new Error(`Relative command ${token} is not supported`);
      command = token;
      i += 1;
      continue;
    }
    const take = (): number => Number(tokens[i++]);
    switch (command) {
      case "H":
        x = take();
        break;
      case "V":
        y = take();
        break;
      case "M":
      case "L":
      case "C":
      case "Q":
        x = take();
        y = take();
        break;
      default:
        throw new Error(`Unexpected number after ${command}`);
    }
    xs.push(x);
    ys.push(y);
  }
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/** Pulls the Regular-S glyph out of an SF Symbols template as a standalone, currentColor SVG. */
function symbol(from: string, to: string): void {
  const template = readFileSync(join(app, from), "utf8");
  const match = template.match(/<g id="Regular-S" transform="matrix\(1 0 0 1 ([\d.-]+) 0\)"><path d="([^"]+)"/);
  if (!match) throw new Error(`No Regular-S glyph in ${from}`);
  const [, offset, d] = match as unknown as [string, string, string];
  const box = bounds(d);
  const pad = 2;
  const minX = Number(offset) + box.minX - pad;
  const minY = box.minY - pad;
  const width = box.maxX - box.minX + pad * 2;
  const height = box.maxY - box.minY + pad * 2;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(3)} ${minY.toFixed(3)} ${width.toFixed(3)} ${height.toFixed(3)}" fill="currentColor">` +
    `<path transform="translate(${offset} 0)" d="${d}"/></svg>\n`;
  mkdirSync(dirname(join(out, to)), { recursive: true });
  writeFileSync(join(out, to), svg);
  console.log(`extracted ${from} -> src/assets/${to}`);
}

symbol("Shared/Symbols.xcassets/CatClock.symbolset/CatClock.svg", "symbols/cat-clock.svg");
symbol("Shared/Symbols.xcassets/Poof.symbolset/Poof.svg", "symbols/poof.svg");

const pyftsubset = process.env.PYFTSUBSET ?? "pyftsubset";
try {
  execFileSync(pyftsubset, [
    join(app, "Resources/Fonts/ArbutusSlab-Regular.ttf"),
    "--unicodes=U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    "--layout-features=*",
    "--flavor=woff2",
    `--output-file=${join(out, "fonts/ArbutusSlab-Regular.woff2")}`,
  ]);
  console.log("converted ArbutusSlab-Regular.ttf -> src/assets/fonts/ArbutusSlab-Regular.woff2");
} catch {
  console.warn("pyftsubset not found: kept the committed ArbutusSlab-Regular.woff2");
}
