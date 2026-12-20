import { Pressable, Text, View } from "react-native";
import { useLocaleStore } from "@/lib/i18n";
import { C } from "@/lib/theme";

/** English / Kiswahili switch (remembered on this phone). */
export default function LanguageSwitch({ dark = false }: { dark?: boolean }) {
    const { locale, setLocale } = useLocaleStore();
    return (
        <View style={{ flexDirection: "row", backgroundColor: dark ? "rgba(255,255,255,0.12)" : C.lineSoft, borderRadius: 999, padding: 3 }}>
            {(["en", "sw"] as const).map((l) => (
                <Pressable key={l} onPress={() => setLocale(l)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: locale === l ? (dark ? "#fff" : C.navy) : "transparent" }}>
                    <Text style={{ fontSize: 12, fontWeight: "800", color: locale === l ? (dark ? C.navy : "#fff") : dark ? "#E0E7FF" : C.navy }}>{l === "en" ? "English" : "Kiswahili"}</Text>
                </Pressable>
            ))}
        </View>
    );
}
