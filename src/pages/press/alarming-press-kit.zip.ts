import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { pressFiles, readPressFile } from "../../lib/press";
import { zip } from "../../lib/zip";
import { site } from "../../site.config";

export const GET: APIRoute = async () => {
  const page = await getEntry("pages", "press");
  const about = [`Alarming`, ``, site.tagline, ``, page?.body?.trim() ?? "", ``, site.url, ``].join("\n");
  const archive = zip([
    ...pressFiles.map((file) => ({ name: `alarming-press-kit/${file.name}`, data: readPressFile(file.source) })),
    { name: "alarming-press-kit/about.txt", data: new TextEncoder().encode(about) },
  ]);
  return new Response(archive, { headers: { "Content-Type": "application/zip" } });
};
