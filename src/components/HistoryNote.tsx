import { Pressable, Text } from "react-native";
import { router } from "expo-router";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

/** "Showing the last 7 days · See plans" — shown when the plan limits progress history. */
export function HistoryNote({ days }: { days: number | null }) {
    const t = useT();
    if (days === null) return null;
    return (
        <Pressable onPress={() => router.push("/plans")}>
            <Text style={{ fontSize: 12, color: C.muted }}>
                {t("Showing the last {n} days.", { n: days })} <Text style={{ color: C.indigo, fontWeight: "700", textDecorationLine: "underline" }}>{t("See plans")}</Text>
            </Text>
        </Pressable>
    );
}
