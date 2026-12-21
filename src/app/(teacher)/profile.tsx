import { Pressable, Text } from "react-native";
import { router } from "expo-router";
import { AccountSection } from "@/components/AccountSection";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Card, Screen, st } from "@/components/ui";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useAuthStore } from "@/lib/auth";
import { openManual } from "@/lib/help";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { C } from "@/lib/theme";

/** Teacher account: photo, plan, invitations, insights, language, help, sign out, danger zone. */
export default function TeacherProfile() {
    const t = useT();
    const user = useAuthStore((s) => s.user);
    const planLabel = usePlanLabel();
    const menu = [
        { emoji: "⭐", label: planLabel ?? t("Plans"), go: () => router.push("/plans") },
        { emoji: "🏫", label: user?.invitations ? `${t("School invitations")} (${user.invitations})` : t("School invitations"), go: () => router.push("/school-invitations") },
        { emoji: "📊", label: t("Analytics"), go: () => router.push("/teacher/analytics") },
        { emoji: "🏆", label: t("Leaderboard"), go: () => router.push("/teacher/leaderboard") },
        { emoji: "✍️", label: t("Mark answers"), go: () => router.push("/teacher/marking") },
        { emoji: "📦", label: t("Quiz packs"), go: () => router.push("/packs") },
        { emoji: "🔔", label: t("Notifications"), go: () => router.push("/notifications") },
        { emoji: "📘", label: t("User manual"), go: openManual },
        { emoji: "💬", label: t("Send feedback"), go: () => router.push("/feedback") },
    ];
    return (
        <Screen back={false}>
            <ProfileHeader name={user?.name ?? null} image={user?.image ?? null} subline={`${t("Teacher")} · ${user?.phone ?? user?.email ?? ""}`} queryKey={["me"]} />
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
            <AccountSection />
        </Screen>
    );
}
