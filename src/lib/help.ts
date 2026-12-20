import * as WebBrowser from "expo-web-browser";
import { BASE_URL } from "@/lib/api";
import { useLocaleStore } from "@/lib/i18n";

/** Opens the user manual (the website's /help, in the app's language) in an in-app browser. */
export function openManual() {
    const lang = useLocaleStore.getState().locale;
    void WebBrowser.openBrowserAsync(`${BASE_URL}/help?lang=${lang}`);
}
