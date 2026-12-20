import { Text } from "react-native";
import { Screen } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

/** TEMPORARY: stands in for screens still being rebuilt (self-test, packs, plans). Remove when they are done. */
export function Soon({ title, back = true }: { title: string; back?: boolean }) {
    const t = useT();
    return (
        <Screen title={t(title)} back={back}>
            <Text style={{ color: C.muted }}>{t("This part of the app is coming in the next update. You can use it on the website for now.")}</Text>
        </Screen>
    );
}
