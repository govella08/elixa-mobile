import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import PinPad from "@/components/PinPad";
import { useChildMode } from "@/lib/childMode";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

/** Shown above the student app while a parent has handed the phone to a child. */
export function ChildModeBar() {
    const t = useT();
    const { active, exit } = useChildMode();
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    if (!active) return null;

    async function check(code: string) {
        setBusy(true);
        setError(null);
        const ok = await exit(code);
        setBusy(false);
        if (!ok) return setError(t("That's not the right code."));
        setAsking(false);
        router.replace("/");
    }

    return (
        <SafeAreaView edges={["top"]} style={{ backgroundColor: C.amber }}>
            <Pressable onPress={() => { setError(null); setAsking(true); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 8 }}>
                <Text style={{ fontWeight: "800", color: C.navy, flex: 1 }} numberOfLines={1}>👀 {t("{name}'s view", { name: active.childName })}</Text>
                <Text style={{ fontWeight: "800", color: C.navy }}>{t("Back to parent")} ›</Text>
            </Pressable>
            <Modal visible={asking} animationType="slide" onRequestClose={() => setAsking(false)}>
                <SafeAreaView style={{ flex: 1, backgroundColor: C.navy, padding: 24, gap: 16 }}>
                    <Pressable onPress={() => setAsking(false)} hitSlop={10}><Text style={{ color: "#C7D2FE", fontWeight: "700" }}>✕ {t("Cancel")}</Text></Pressable>
                    <View style={{ gap: 6, marginTop: 20 }}>
                        <Text style={{ color: "#fff", fontSize: 22, fontFamily: F.heading }}>{t("Parent check")}</Text>
                        <Text style={{ color: "#C7D2FE" }}>{active.usesPhone ? t("Enter the last 4 digits of the parent's phone number.") : t("Enter the parent's 4-digit PIN.")}</Text>
                    </View>
                    <PinPad onDone={check} busy={busy} error={error} />
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}
