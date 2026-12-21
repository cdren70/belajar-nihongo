"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";
export type JpFontScale = "normal" | "large" | "xlarge";
export type SpeechSpeed = "normal" | "slow";

export type ReadingPreferences = {
  showFurigana: boolean;
  showRomaji: boolean;
  jpFontScale: JpFontScale;
  speechSpeed: SpeechSpeed;
};

const DEFAULT_PREFS: ReadingPreferences = {
  showFurigana: true,
  showRomaji: false,
  jpFontScale: "normal",
  speechSpeed: "normal",
};

const DEFAULT_PREFS_JSON = JSON.stringify(DEFAULT_PREFS);
const THEME_STORAGE_KEY = "bn_theme";
const PREFS_STORAGE_KEY = "bn_reading_prefs";
const LOCAL_SYNC_EVENT = "bn_prefs_sync";

type PreferencesContextValue = {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  prefs: ReadingPreferences;
  updatePrefs: (patch: Partial<ReadingPreferences>) => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

function subscribeStore(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_SYNC_EVENT, callback);
  };
}

function notifyLocalSubscribers() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
  }
}

function readClientTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

function readClientPrefsJson(): string {
  try {
    return localStorage.getItem(PREFS_STORAGE_KEY) ?? DEFAULT_PREFS_JSON;
  } catch {
    return DEFAULT_PREFS_JSON;
  }
}

function parsePrefsJson(raw: string): ReadingPreferences {
  try {
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      showFurigana:
        typeof parsed.showFurigana === "boolean"
          ? parsed.showFurigana
          : DEFAULT_PREFS.showFurigana,
      showRomaji:
        typeof parsed.showRomaji === "boolean" ? parsed.showRomaji : DEFAULT_PREFS.showRomaji,
      jpFontScale:
        parsed.jpFontScale === "large" || parsed.jpFontScale === "xlarge"
          ? parsed.jpFontScale
          : "normal",
      speechSpeed: parsed.speechSpeed === "slow" ? "slow" : "normal",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function updateThemeStore(mode: ThemeMode) {
  applyDomTheme(mode);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
  notifyLocalSubscribers();
}

function toggleThemeStore() {
  const next: ThemeMode = readClientTheme() === "dark" ? "light" : "dark";
  updateThemeStore(next);
}

function updatePrefsStore(patch: Partial<ReadingPreferences>) {
  const current = parsePrefsJson(readClientPrefsJson());
  const next: ReadingPreferences = { ...current, ...patch };
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan
  }
  notifyLocalSubscribers();
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeStore,
    readClientTheme,
    () => "light",
  );

  const prefsJson = useSyncExternalStore<string>(
    subscribeStore,
    readClientPrefsJson,
    () => DEFAULT_PREFS_JSON,
  );

  const prefs = useMemo(() => parsePrefsJson(prefsJson), [prefsJson]);

  useEffect(() => {
    applyDomTheme(theme);
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    updateThemeStore(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    toggleThemeStore();
  }, []);

  const updatePrefs = useCallback((patch: Partial<ReadingPreferences>) => {
    updatePrefsStore(patch);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      prefs,
      updatePrefs,
    }),
    [theme, toggleTheme, setTheme, prefs, updatePrefs],
  );

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

/**
 * Menggunakan `useSyncExternalStore` langsung di dalam hook agar komponen yang
 * berada di dalam batas `<Suspense>` streaming (Next.js Partial Prerendering)
 * selalu memakai `getServerSnapshot` saat hidrasi awal sebelum menyinkronkan
 * nilai `localStorage` — mencegah hydration mismatch.
 */
export function useTheme() {
  const ctx = useContext(PreferencesContext);
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeStore,
    readClientTheme,
    () => "light",
  );

  return {
    theme,
    toggleTheme: ctx?.toggleTheme ?? toggleThemeStore,
    setTheme: ctx?.setTheme ?? updateThemeStore,
  };
}

export function useReadingPreferences() {
  const ctx = useContext(PreferencesContext);
  const prefsJson = useSyncExternalStore<string>(
    subscribeStore,
    readClientPrefsJson,
    () => DEFAULT_PREFS_JSON,
  );
  const prefs = useMemo(() => parsePrefsJson(prefsJson), [prefsJson]);

  return {
    prefs,
    updatePrefs: ctx?.updatePrefs ?? updatePrefsStore,
  };
}
