import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const pages = defineCollection({
  loader: glob({ base: "./src/content/pages", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.coerce.date(),
  }),
});

const faq = defineCollection({
  loader: glob({ base: "./src/content/faq", pattern: "**/*.md" }),
  schema: z.object({
    question: z.string(),
    order: z.number().int(),
  }),
});

const changelog = defineCollection({
  loader: glob({ base: "./src/content/changelog", pattern: "**/*.md" }),
  schema: z.object({
    version: z.string().regex(/^\d+\.\d+(\.\d+)?$/),
    build: z.number().int().positive(),
    /** Leave out until the version is on the App Store. */
    date: z.coerce.date().optional(),
    summary: z.string(),
  }),
});

const features = defineCollection({
  loader: glob({ base: "./src/content/features", pattern: "**/*.md" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      caption: z.string(),
      order: z.number().int(),
      icon: z.enum(["bolt", "poof", "days", "tone", "bell", "widget"]),
      screenshot: image().optional(),
      screenshotAlt: z.string().optional(),
    }),
});

export const collections = { pages, faq, changelog, features };
