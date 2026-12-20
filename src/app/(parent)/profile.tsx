import { Alert, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Card, Screen, st } from "@/components/ui";
import LanguageSwitch from "@/components/LanguageSwitch";
import { ChildAvatar } from "@/components/ChildAvatar";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { openManual } from "@/lib/help";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { C } from "@/lib/theme";

/** Parent account: plan, family, language, help, sign out. */
export default function ParentProfile() {
    const t = useT();
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const planLabel = usePlanLabel();

    function deleteAccount() {
        Alert.alert(t("Delete your account?"), t("This removes your parent account. Your children's own accounts stay. It cannot be undone."), [
            { text: t("Cancel"), style: "cancel" },
            {
                text: t("Delete"),
                style: "destructive",
                onPress: async () => {
                    try {
                        await api.delete("/api/mobile/profile/delete");
                        await signOut();
                        router.replace("/");
                    } catch (e) {
                        Alert.alert(t(errorMessage(e, "Something went wrong")));
                    }
                },
            },
        ]);
    }

    const menu = [
        { emoji: "⭐", label: planLabel ?? t("Plans"), go: () => router.push("/plans") },
        { emoji: "👨‍👩‍👧", label: t("Family"), go: () => router.push("/parent/family") },
        { emoji: "📦", label: t("Quiz packs"), go: () => router.push("/packs") },
        { emoji: "🔔", label: t("Notifications"), go: () => router.push("/notifications") },
        { emoji: "📘", label: t("User manual"), go: openManual },
        { emoji: "💬", label: t("Send feedback"), go: () => router.push("/feedback") },
    ];

    return (
        <Screen back={false}>
            <View style={{ alignItems: "center", gap: 6 }}>
                <ChildAvatar name={user?.name ?? null} size={84} />
                <Text style={st.title}>{user?.name}</Text>
                <Text style={st.small}>{t("Parent")} · {user?.phone ?? user?.email}</Text>
            </View>
            <Text style={st.section}>{t("Language")}</Text>
            <LanguageSwitch />
            <Card style={{ padding: 0, gap: 0 }}>
                {menu.map((m, i) => (
                    <Pressable key={m.label} onPress={m.go} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderTopWidth: i ? 1 : 0, borderTopColor: C.lineSoft, backgroundColor: pressed ? C.lineSoft : "transparent" })}>
                        <Text style={{ fontSize: 18 }}>{m.emoji}</Text>
                        <Text style={{ flex: 1, fontWeight: "600", color: C.text }}>{m.label}</Text>
                        <Text style={{ color: C.faint, fontSize: 18 }}>›</Text>
                    </Pressable>
                ))}
            </Card>
            <Pressable onPress={async () => { await signOut(); router.replace("/"); }} style={{ padding: 14, alignItems: "center" }}>
                <Text style={{ color: C.indigo, fontWeight: "800" }}>{t("Sign out")}</Text>
            </Pressable>
            <Pressable onPress={deleteAccount} style={{ padding: 8, alignItems: "center" }}>
                <Text style={{ color: C.bad, fontSize: 13 }}>{t("Delete my account")}</Text>
            </Pressable>
        </Screen>
    );
}
