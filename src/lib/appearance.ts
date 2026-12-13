export const themeOptions = ["dark", "light", "system"] as const;
export type ThemePreference = (typeof themeOptions)[number];
export const defaultTheme: ThemePreference = "dark";
export const themeStorageKey = "helpnote-appearance";

export function isThemePreference(value: unknown): value is ThemePreference {
  return themeOptions.some((option) => option === value);
}

// Run in the document head before the browser paints the page.
export const appearanceScript = `try {
  const theme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
  if (${JSON.stringify(themeOptions)}.includes(theme)) {
    document.documentElement.dataset.theme = theme;
  }
} catch {}`;
