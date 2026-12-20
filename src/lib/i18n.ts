import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { sw } from "@/lib/sw";

/**
 * English and Kiswahili. The English text itself is the key: t("Sign in") shows "Ingia" in Kiswahili.
 * Every text passed to t() must be in lib/sw.ts; `node scripts/i18n-check.mjs` lists any that are missing.
 */
export type Locale = "en" | "sw";
type Vars = Record<string, string | number | null | undefined>;

const KEY = "elixa.locale";

type Store = { locale: Locale; setLocale: (l: Locale) => void };
export const useLocaleStore = create<Store>((set) => ({
    locale: "en",
    setLocale: (locale) => {
        set({ locale });
        void AsyncStorage.setItem(KEY, locale);
    },
}));

/** Reads the saved language once at start-up. */
export async function loadLocale() {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved === "sw" || saved === "en") useLocaleStore.setState({ locale: saved });
}

export function translate(locale: Locale, text: string, vars?: Vars): string {
    let out = locale === "sw" ? (sw[text] ?? text) : text;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v ?? ""));
    return out;
}

export function useT() {
    const locale = useLocaleStore((s) => s.locale);
    return (text: string, vars?: Vars) => translate(locale, text, vars);
}

/** Outside components (e.g. alerts from plain functions). */
export function t(text: string, vars?: Vars): string {
    return translate(useLocaleStore.getState().locale, text, vars);
}
