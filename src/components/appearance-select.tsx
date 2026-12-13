"use client";

import { useId, useSyncExternalStore } from "react";
import { defaultTheme, isThemePreference, themeOptions, themeStorageKey, type ThemePreference } from "@/lib/appearance";
import { uiClass } from "./ui/class-name";
import { Select } from "./ui/fields";

const changeEvent = "helpnote-appearance-change";
const themeLabels = { dark: "Dark", light: "Light", system: "System" };

function getPreference() {
  const value = document.documentElement.dataset.theme;
  return isThemePreference(value) ? value : defaultTheme;
}

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.storageArea !== window.localStorage || (event.key !== themeStorageKey && event.key !== null)) return;
    document.documentElement.dataset.theme = isThemePreference(event.newValue) ? event.newValue : defaultTheme;
    onChange();
  }

  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function applyThemePreference(value: ThemePreference) {
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem(themeStorageKey, value);
  } catch {
    // The current page still works when storage is unavailable.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function AppearanceSelect({ className, onPreferenceChange }: {
  className?: string;
  onPreferenceChange?: (value: ThemePreference) => void;
}) {
  const id = useId();
  const preference = useSyncExternalStore<ThemePreference | null>(subscribe, getPreference, () => null);

  return (
    <div className={uiClass("hn-appearance", className)} data-ready={preference !== null || undefined}>
      <label htmlFor={id} className="hn-label">Appearance</label>
      <Select
        id={id}
        value={preference ?? defaultTheme}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (!isThemePreference(value)) return;
          applyThemePreference(value);
          onPreferenceChange?.(value);
        }}
      >
        {themeOptions.map((value) => <option key={value} value={value}>{themeLabels[value]}</option>)}
      </Select>
    </div>
  );
}
