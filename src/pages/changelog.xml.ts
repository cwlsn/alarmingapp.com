import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { site } from "../site.config";

export async function GET(context: APIContext) {
  const releases = (await getCollection("changelog"))
    .filter((entry) => entry.data.date)
    .sort((a, b) => b.data.build - a.data.build);
  return rss({
    title: "Alarming changelog",
    description: site.tagline,
    site: context.site ?? site.url,
    items: releases.map((entry) => ({
      title: `Alarming ${entry.data.version}`,
      description: entry.data.summary,
      pubDate: entry.data.date!,
      link: `/changelog#${entry.data.version}`,
    })),
  });
}
