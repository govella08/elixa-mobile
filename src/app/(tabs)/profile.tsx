import { Alert, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import LanguageSwitch from "@/components/LanguageSwitch";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useChildMode } from "@/lib/childMode";
import { openManual } from "@/lib/help";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { C } from "@/lib/theme";

type Profile = {
    user: { name: string | null; email: string | null; image: string | null; xp: number; streak: number; createdAt: string; educationLevel: { name: string } | null; gradeLevel: { name: string } | null };
    stats: { totalAttempts: number; passedAttempts: number; passRate: number; avgScore: number; globalRank: number };
    badges: { id: string; name: string; icon: string | null; description: string | null }[];
};

/** Stats, badges, plan, language, help and account actions. */
export default function ProfileTab() {
    const t = useT();
    const signOut = useAuthStore((s) => s.signOut);
    const childMode = useChildMode((s) => !!s.active);
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Profile>({ queryKey: ["profile"], queryFn: async () => (await api.get("/api/mobile/profile")).data });

    function deleteAccount() {
        Alert.alert(t("Delete your account?"), t("This removes your account, scores and progress for good. It cannot be undone."), [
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
        { emoji: "📈", label: t("My report"), go: () => router.push("/student/report") },
        { emoji: "👨‍👩‍👧", label: t("Parent requests"), go: () => router.push("/student/parent-requests") },
        { emoji: "🏫", label: t("Join a class"), go: () => router.push("/student/join-class") },
        { emoji: "📘", label: t("User manual"), go: openManual },
        { emoji: "💬", label: t("Send feedback"), go: () => router.push("/feedback") },
    ];

    return (
        <Screen back={false} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {isLoading || !data ? <Loading /> : (
                <>
                    <View style={{ alignItems: "center", gap: 6 }}>
                        {data.user.image
                            ? <Image source={{ uri: data.user.image }} style={{ width: 84, height: 84, borderRadius: 42 }} />
                            : <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.navy, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 32, fontWeight: "900" }}>{(data.user.name ?? "?").charAt(0).toUpperCase()}</Text></View>}
                        <Text style={st.title}>{data.user.name}</Text>
                        <Text style={st.small}>{[data.user.educationLevel?.name, data.user.gradeLevel?.name].filter(Boolean).join(" · ") || data.user.email}</Text>
                    </View>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        {[
                            { label: t("XP"), value: `⚡ ${data.user.xp}` },
                            { label: t("Day streak"), value: `🔥 ${data.user.streak}` },
                            { label: t("Rank"), value: `#${data.stats.globalRank}` },
                            { label: t("Quizzes"), value: String(data.stats.totalAttempts) },
                            { label: t("Average"), value: `${data.stats.avgScore}%` },
                            { label: t("Pass rate"), value: `${data.stats.passRate}%` },
                        ].map((s, i) => (
                            <Card key={s.label} index={i} style={{ width: "30%", flexGrow: 1, alignItems: "center", paddingVertical: 12 }}>
                                <Text style={{ fontSize: 17, fontWeight: "900", color: C.navy }}>{s.value}</Text>
                                <Text style={st.small}>{s.label}</Text>
                            </Card>
                        ))}
                    </View>
                    {data.badges.length > 0 && (
                        <>
                            <Text style={st.section}>{t("Badges")}</Text>
                            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                                {data.badges.map((b) => (
                                    <View key={b.id} style={{ backgroundColor: C.amberSoft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 }}>
                                        <Text style={{ fontWeight: "700", color: C.navy }}>{b.icon ?? "🏅"} {b.name}</Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}
                </>
            )}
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
            {!childMode && (
                <>
                <Pressable onPress={async () => { await signOut(); router.replace("/"); }} style={{ padding: 14, alignItems: "center" }}>
                    <Text style={{ color: C.indigo, fontWeight: "800" }}>{t("Sign out")}</Text>
                </Pressable>
                <Pressable onPress={deleteAccount} style={{ padding: 8, alignItems: "center" }}>
                    <Text style={{ color: C.bad, fontSize: 13 }}>{t("Delete my account")}</Text>
                </Pressable>
                </>
            )}
        </Screen>
    );
}
