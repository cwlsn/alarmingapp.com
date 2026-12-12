import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Files offered in the press kit, served at /press/<name> and bundled in the zip. */
export const pressFiles = [
  { name: "alarming-icon.png", source: "src/assets/app/icon.png", label: "App icon", detail: "1024 × 1024 PNG" },
  { name: "alarming-logo.png", source: "src/assets/app/logo.png", label: "Rounded icon", detail: "256 × 256 PNG" },
  { name: "screenshot-list.png", source: "src/assets/app/screenshots/list.png", label: "Alarm list", detail: "Dark" },
  { name: "screenshot-editor.png", source: "src/assets/app/screenshots/editor.png", label: "Editor", detail: "Dark" },
  {
    name: "screenshot-editor-light.png",
    source: "src/assets/app/screenshots/editor-light.png",
    label: "Editor",
    detail: "Light",
  },
  {
    name: "screenshot-quick-add.png",
    source: "src/assets/app/screenshots/quick-add.png",
    label: "Quick add",
    detail: "Dark",
  },
  {
    name: "screenshot-self-destructing.png",
    source: "src/assets/app/screenshots/self-destructing.png",
    label: "Self-destructing",
    detail: "Dark",
  },
  {
    name: "screenshot-day-groups.png",
    source: "src/assets/app/screenshots/day-groups.png",
    label: "Day groups",
    detail: "Dark",
  },
  { name: "screenshot-sounds.png", source: "src/assets/app/screenshots/sounds.png", label: "Sounds", detail: "Dark" },
] as const;

export function readPressFile(source: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(readFileSync(join(process.cwd(), source)));
}
