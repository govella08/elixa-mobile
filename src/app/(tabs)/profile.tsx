import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AccountSection } from "@/components/AccountSection";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Card, Loading, Screen, st } from "@/components/ui";
import LanguageSwitch from "@/components/LanguageSwitch";
import { api } from "@/lib/api";
import { useChildMode } from "@/lib/childMode";
import { openManual } from "@/lib/help";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { C, F } from "@/lib/theme";

type Profile = {
    user: { name: string | null; email: string | null; image: string | null; xp: number; streak: number; createdAt: string; educationLevel: { name: string } | null; gradeLevel: { name: string } | null };
    stats: { totalAttempts: number; passedAttempts: number; passRate: number; avgScore: number; globalRank: number };
    badges: { id: string; name: string; icon: string | null; description: string | null }[];
};

/** Stats, badges, plan, language, help and account actions. */
export default function ProfileTab() {
    const t = useT();
    const childMode = useChildMode((s) => !!s.active);
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Profile>({ queryKey: ["profile"], queryFn: async () => (await api.get("/api/mobile/profile")).data });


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
                    <ProfileHeader
                        name={data.user.name}
                        image={data.user.image}
                        subline={[data.user.educationLevel?.name, data.user.gradeLevel?.name].filter(Boolean).join(" · ") || data.user.email}
                        queryKey={["profile"]}
                    />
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
                                <Text style={{ fontSize: 17, fontFamily: F.heading, color: C.navy }}>{s.value}</Text>
                                <Text style={st.small}>{s.label}</Text>
                            </Card>
                        ))}
                    </View>
                    {data.badges.length > 0 && (
                        <>
                            <Text style={st.section}>{t("Badges")}</Text>
                            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                                {data.badges.map((b, i) => (
                                    <Card key={b.id} index={i} style={{ width: "47%", flexGrow: 1, alignItems: "center", gap: 4 }}>
                                        <Text style={{ fontSize: 30 }}>{b.icon ?? "🏅"}</Text>
                                        <Text style={[st.name, { textAlign: "center" }]}>{b.name}</Text>
                                        {b.description ? <Text style={[st.small, { textAlign: "center" }]}>{b.description}</Text> : null}
                                    </Card>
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
            {!childMode && <AccountSection />}
        </Screen>
    );
}
