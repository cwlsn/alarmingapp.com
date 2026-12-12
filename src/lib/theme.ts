export type Theme = "light" | "dark";

const key = "theme";

export function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(key);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function currentTheme(): Theme {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : systemTheme();
}

export function applyTheme(theme: Theme, { remember = false } = {}): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0a0a0a" : "#fcfcfc");
  document.dispatchEvent(new CustomEvent<Theme>("themechange", { detail: theme }));
  if (remember) {
    try {
      localStorage.setItem(key, theme);
    } catch {
      // Private browsing can refuse storage; the theme still applies for this page.
    }
  }
}
