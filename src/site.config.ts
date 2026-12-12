/** Every site-wide value lives here. Content lives in src/content as markdown. */
export const site = {
  name: "Alarming",
  domain: "alarmingapp.com",
  url: "https://alarmingapp.com",
  tagline: "An iPhone alarm clock whose snoozes get shorter.",
  subline: "Choose when it first rings and how each snooze shrinks, and see when you will actually be up.",
  description:
    "Alarming is an iPhone alarm clock whose snoozes get shorter. Choose how each snooze shrinks, and see when you will actually be up.",
  /** The App Store link. While empty, the download badge reads "Coming soon". */
  appStoreUrl: "",
  /** Shown beside the download button. */
  requirements: "iPhone, iOS 26.1 or later",
  supportEmail: "",
  githubUrl: "https://github.com/cwlsn/alarming",
} as const;

export const nav = [
  { href: "/support", label: "Support" },
  { href: "/changelog", label: "Changelog" },
  { href: "/press", label: "Press" },
] as const;
