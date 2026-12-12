# alarmingapp.com

The website for [Alarming](https://github.com/cwlsn/alarming), an iPhone alarm clock whose snoozes get shorter.

A static site built with Astro, React islands and TypeScript. Content is markdown in `src/content`. There is no backend and no CMS.

## Develop

```sh
pnpm install
pnpm dev          # http://localhost:4321
```

## Check

```sh
pnpm check        # types and content schemas
pnpm lint         # ESLint and Prettier
pnpm test         # unit tests: snooze rules, sky palette, quick add, zip
pnpm test:e2e     # Playwright on desktop and mobile, against a production build
```

## Edit content

| What                                        | Where                        |
| ------------------------------------------- | ---------------------------- |
| App Store link, support email, requirements | `src/site.config.ts`         |
| Privacy policy, support intro, press text   | `src/content/pages/*.md`     |
| FAQ, one question per file                  | `src/content/faq/*.md`       |
| Release notes, one version per file         | `src/content/changelog/*.md` |
| Feature cards on the home page              | `src/content/features/*.md`  |

Frontmatter is checked by the schemas in `src/content.config.ts`, so a typo fails the build.

A changelog entry without a `date` reads "Coming soon" and stays out of the RSS feed. Add the date when the version ships.

## Launch checklist

1. Download Apple's official "Download on the App Store" badges from [Apple's marketing guidelines](https://developer.apple.com/app-store/marketing/guidelines/). Save them as `src/assets/badges/app-store-black.svg` and `src/assets/badges/app-store-white.svg`. Apple requires the badge to be used unaltered, so the site does not draw its own.
2. Set `appStoreUrl` in `src/site.config.ts`. The "Coming soon" buttons become the badge, and Safari shows a Smart App Banner. The build fails if the URL is set but the badges are missing.

## Shared with the app

The colors, radii, springs, sky palette and snooze rules come from the app's source. Each file names the Swift file it follows:

- `src/styles/tokens.css`: colors, gradients, radii and springs. `scripts/springs.ts` converts the app's `.spring(duration:bounce:)` values to CSS `linear()` easings.
- `src/lib/snooze.ts`: a port of `SnoozePolicy.swift`, tested against the app's own test cases.
- `src/lib/skyPalette.ts`: a port of `SkyPalette.swift`.

`pnpm sync-assets` copies the icon, screenshots, Arbutus Slab font and custom symbols from `../alarming` into `src/assets`. Run it after the app's look changes. Converting the font to woff2 needs fontTools' `pyftsubset` (with `brotli`); set `PYFTSUBSET` to its path, or put it on your `PATH`.

## Deploy

Cloudflare Workers with static assets, connected to this repository. Cloudflare runs `pnpm build`, then `npx wrangler deploy`, which uploads `dist` as configured in `wrangler.toml`. There is no Worker script. Security and cache headers are in `public/_headers`.

To try the production setup locally: `pnpm build && npx wrangler dev`.
