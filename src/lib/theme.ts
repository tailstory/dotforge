export const THEME_STORAGE_KEY = "dotforge-theme";

/** Each id but "system" has a class in themes.css. */
export const themes = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "solarized", label: "Solarized" },
  { id: "neon", label: "Neon" },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

/** The saved theme. Reading it throws when site storage is blocked. */
export function readTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return themes.find(({ id }) => id === saved)?.id ?? "system";
  } catch {
    return "system";
  }
}

/** Without site storage the choice lasts until the page closes. */
export function saveTheme(theme: ThemeId) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {}
}

/** The script in BaseLayout.astro sets the same class before the first paint. */
export function applyTheme(theme: ThemeId) {
  document.documentElement.className = `theme-${theme}`;
  matchBrowserColor();
}

/** Color the browser's own bar like the page behind the editor. */
export function matchBrowserColor() {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      getComputedStyle(document.documentElement).backgroundColor,
    );
}
