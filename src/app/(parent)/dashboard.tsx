import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Button, Card, Loading, Screen, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { BellButton } from "@/components/BellButton";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { openManual } from "@/lib/help";
import { useLocaleStore, useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { C, F } from "@/lib/theme";

type Child = { id: string; name: string | null; image: string | null; xp: number; streak: number; attemptCount: number; educationLevel: string | null; gradeLevel: string | null };
type Dashboard = {
    children: Child[];
    stats: { totalChildren: number; totalQuizzes: number; totalAttempts: number };
    recentAttempts: { id: string; childName: string | null; quizTitle: string; subject: string; score: number | null; passed: boolean; completedAt: string }[];
};

/** Parent home: each child at a glance, their latest quizzes, and quick actions. */
export default function ParentDashboard() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const user = useAuthStore((s) => s.user);
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Dashboard>({ queryKey: ["parent-dashboard"], queryFn: async () => (await api.get("/api/mobile/parent/dashboard")).data });

    const actions = [
        { emoji: "➕", label: t("Add a child"), bg: C.goodSoft, go: () => router.push("/parent/add-child") },
        { emoji: "✨", label: t("AI quiz"), bg: C.amberSoft, go: () => router.push("/parent/quizzes/generate") },
        { emoji: "⭐", label: t("Plans"), bg: C.indigoSoft, go: () => router.push("/plans") },
        { emoji: "📦", label: t("Quiz packs"), bg: C.amberSoft, go: () => router.push("/packs") },
        { emoji: "👨‍👩‍👧", label: t("Family"), bg: C.goodSoft, go: () => router.push("/parent/family") },
        { emoji: "📘", label: t("User manual"), bg: C.indigoSoft, go: openManual },
    ];

    return (
        <Screen back={false} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={[st.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, color: C.muted }}>{t("Welcome back,")}</Text>
                    <Text style={st.title}>{t("{name}! 👋", { name: (user?.name ?? "").split(" ")[0] })}</Text>
                    <Text style={st.small}>{t("Here's how your children are doing.")}</Text>
                </View>
                <BellButton />
            </View>
            {planLabel && (
                <Pressable onPress={() => router.push("/plans")} style={{ alignSelf: "flex-start", backgroundColor: user?.plan?.tier === "FREE" ? C.indigoSoft : C.amberSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: C.navy }}>⭐ {planLabel}</Text>
                </Pressable>
            )}

            {isLoading ? <Loading /> : !data ? null : data.children.length === 0 ? (
                <Card style={{ backgroundColor: C.navy, borderColor: "transparent", gap: 10 }}>
                    <Text style={{ fontSize: 34 }}>👨‍👩‍👧</Text>
                    <Text style={{ fontSize: 18, fontFamily: F.heading, color: "#fff" }}>{t("Add your first child")}</Text>
                    <Text style={{ color: "#C7D2FE", lineHeight: 20 }}>{t("Create an account for your child, or link one they already have. Then follow every quiz they take.")}</Text>
                    <Button label={t("Add a child")} variant="amber" onPress={() => router.push("/parent/add-child")} />
                </Card>
            ) : (
                <>
                    {data.children.map((c, i) => (
                        <Card key={c.id} index={i} onPress={() => router.push(`/parent/children/${c.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <ChildAvatar name={c.name} image={c.image} />
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{c.name}</Text>
                                <Text style={st.small}>{[c.gradeLevel ?? c.educationLevel, t("{n} quizzes", { n: c.attemptCount })].filter(Boolean).join(" · ")}</Text>
                            </View>
                            <View style={{ alignItems: "flex-end" }}>
                                <Text style={{ fontWeight: "800", color: C.navy }}>🔥 {c.streak}</Text>
                                <Text style={st.small}>⚡ {c.xp}</Text>
                            </View>
                        </Card>
                    ))}
                </>
            )}

            <Text style={st.section}>{t("Quick actions")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {actions.map((a, i) => (
                    <Animated.View key={a.label} entering={FadeInDown.delay(80 + i * 50).springify()} style={{ width: "30%", flexGrow: 1 }}>
                        <Pressable onPress={a.go} style={({ pressed }) => ({ backgroundColor: a.bg, borderRadius: 18, padding: 14, gap: 6, alignItems: "center", transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                            <Text style={{ fontSize: 24 }}>{a.emoji}</Text>
                            <Text style={{ fontWeight: "800", color: C.navy, fontSize: 12, textAlign: "center" }}>{a.label}</Text>
                        </Pressable>
                    </Animated.View>
                ))}
            </View>

            {!!data?.recentAttempts.length && (
                <>
                    <Text style={st.section}>{t("Latest quizzes")}</Text>
                    {data.recentAttempts.map((a, i) => (
                        <Card key={a.id} index={Math.min(i, 8)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name} numberOfLines={1}>{a.quizTitle}</Text>
                                <Text style={st.small}>{a.childName} · {a.subject} · {new Date(a.completedAt).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" })}</Text>
                            </View>
                            <Text style={{ fontSize: 17, fontFamily: F.heading, color: a.passed ? C.good : C.bad }}>{a.score ?? 0}%</Text>
                        </Card>
                    ))}
                </>
            )}
        </Screen>
    );
}
