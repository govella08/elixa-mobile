import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Card, Empty, Loading, Screen, ScoreBadge, Section, st } from "@/components/ui";
import { BellButton } from "@/components/BellButton";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { openManual } from "@/lib/help";
import { useLocaleStore, useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { useCountUp } from "@/lib/useCountUp";
import { C, F } from "@/lib/theme";

type Dashboard = {
    profile: { school: string | null; status: string };
    stats: { totalClasses: number; totalStudents: number; totalQuizzes: number; pendingMarking: number };
    classes: { id: string; name: string; code: string; studentCount: number; assignmentCount: number }[];
    recentAttempts: { id: string; studentName: string | null; quizTitle: string; score: number | null; completedAt: string }[];
};

function Stat({ emoji, value, label, index }: { emoji: string; value: number; label: string; index: number }) {
    const n = useCountUp(value);
    return (
        <Animated.View entering={FadeInDown.delay(index * 60).springify()} style={[st.card, { width: "47%", flexGrow: 1, alignItems: "center", paddingVertical: 14, gap: 2 }]}>
            <Text style={{ fontSize: 20, fontFamily: F.heading, color: C.navy }}>{emoji} {n}</Text>
            <Text style={{ fontSize: 11, color: C.faint }}>{label}</Text>
        </Animated.View>
    );
}

/** Teacher home, as in the original app: greeting, answers to mark, numbers, classes, latest results. */
export default function TeacherDashboard() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const user = useAuthStore((s) => s.user);
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Dashboard>({ queryKey: ["teacher-dashboard"], queryFn: async () => (await api.get("/api/mobile/teacher/dashboard")).data });
    const first = (user?.name ?? "").split(" ")[0] || t("Teacher");

    const more = [
        { emoji: "📊", label: t("Analytics"), go: () => router.push("/teacher/analytics") },
        { emoji: "✍️", label: t("Mark answers"), go: () => router.push("/teacher/marking") },
        { emoji: "📝", label: t("Notes"), go: () => router.navigate("/(teacher)/notes") },
        { emoji: "📦", label: t("Quiz packs"), go: () => router.push("/packs") },
        { emoji: "⭐", label: t("Plans"), go: () => router.push("/plans") },
        { emoji: "📘", label: t("User manual"), go: openManual },
    ];

    return (
        <Screen back={false} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={[st.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, color: C.muted }}>{t("Welcome back,")}</Text>
                    <Text style={st.title}>{t("{name}! 👋", { name: first })}</Text>
                    {data?.profile.school ? <Text style={st.small}>🏫 {data.profile.school}</Text> : null}
                </View>
                <BellButton />
            </View>
            {planLabel && (
                <Pressable onPress={() => router.push("/plans")} style={{ alignSelf: "flex-start", backgroundColor: user?.plan?.tier === "FREE" ? C.indigoSoft : C.amberSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: C.navy }}>⭐ {planLabel}</Text>
                </Pressable>
            )}

            {isLoading || !data ? <Loading /> : (
                <>
                    {data.stats.pendingMarking > 0 && (
                        <Card onPress={() => router.push("/teacher/marking")} style={{ backgroundColor: C.amberSoft, borderColor: C.amberLine, flexDirection: "row", alignItems: "center", gap: 10 }}>
                            <Text style={{ fontSize: 22 }}>✍️</Text>
                            <Text style={{ flex: 1, fontWeight: "700", color: C.navy }}>{t("{n} answers waiting for you to mark", { n: data.stats.pendingMarking })}</Text>
                            <Text style={{ color: C.navy, fontSize: 18 }}>›</Text>
                        </Card>
                    )}
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        <Stat index={0} emoji="🏫" value={data.stats.totalClasses} label={t("Classes")} />
                        <Stat index={1} emoji="🎒" value={data.stats.totalStudents} label={t("Students")} />
                        <Stat index={2} emoji="📝" value={data.stats.totalQuizzes} label={t("Quizzes")} />
                        <Stat index={3} emoji="✍️" value={data.stats.pendingMarking} label={t("To mark")} />
                    </View>

                    <Section title={t("Quick actions")} />
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Animated.View entering={FadeInDown.delay(120).springify()} style={{ flex: 1 }}>
                            <Pressable onPress={() => router.push("/teacher/quizzes/generate")} style={({ pressed }) => ({ backgroundColor: C.navy, borderRadius: 16, padding: 16, alignItems: "center", gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                                <Text style={{ fontSize: 24 }}>✨</Text>
                                <Text style={{ fontSize: 13, fontWeight: "600", color: "#fff" }}>{t("AI quiz")}</Text>
                            </Pressable>
                        </Animated.View>
                        <Animated.View entering={FadeInDown.delay(170).springify()} style={{ flex: 1 }}>
                            <Pressable onPress={() => router.push("/teacher/leaderboard")} style={({ pressed }) => ({ backgroundColor: C.amberSoft, borderRadius: 16, padding: 16, alignItems: "center", gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                                <Text style={{ fontSize: 24 }}>🏆</Text>
                                <Text style={{ fontSize: 13, fontWeight: "600", color: C.navy }}>{t("Leaderboard")}</Text>
                            </Pressable>
                        </Animated.View>
                    </View>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        {more.map((a, i) => (
                            <Animated.View key={a.label} entering={FadeInDown.delay(220 + i * 40).springify()} style={{ width: "30%", flexGrow: 1 }}>
                                <Pressable onPress={a.go} style={({ pressed }) => [st.card, { alignItems: "center", paddingVertical: 12, gap: 4 }, pressed && { transform: [{ scale: 0.96 }] }]}>
                                    <Text style={{ fontSize: 20 }}>{a.emoji}</Text>
                                    <Text style={{ fontSize: 11, fontWeight: "600", color: C.navy, textAlign: "center" }} numberOfLines={2}>{a.label}</Text>
                                </Pressable>
                            </Animated.View>
                        ))}
                    </View>

                    <Section title={t("My classes")} action={data.classes.length ? t("See all") : undefined} onAction={() => router.navigate("/(teacher)/classes")} />
                    {data.classes.length === 0 ? (
                        <Empty emoji="🏫" title={t("No classes yet")} text={t("Create a class and share its code with your students.")} action={t("Create a class →")} onAction={() => router.navigate("/(teacher)/classes")} />
                    ) : data.classes.slice(0, 4).map((c, i) => (
                        <Card key={c.id} index={i} onPress={() => router.push(`/teacher/classes/${c.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{c.name}</Text>
                                <Text style={st.small}>{t("{n} students", { n: c.studentCount })} · {t("{n} assignments", { n: c.assignmentCount })}</Text>
                            </View>
                            <View style={{ backgroundColor: C.indigoSoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                                <Text style={{ fontFamily: F.heading, color: C.indigo, letterSpacing: 1 }}>{c.code}</Text>
                            </View>
                        </Card>
                    ))}

                    <Section title={t("Recent activity")} />
                    {data.recentAttempts.length === 0 ? (
                        <Empty emoji="📭" title={t("No results yet")} text={t("When your students finish your quizzes, their scores show here.")} />
                    ) : data.recentAttempts.map((a, i) => (
                        <Card key={a.id} index={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name} numberOfLines={1}>{a.quizTitle}</Text>
                                <Text style={st.small}>{a.studentName} · {new Date(a.completedAt).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" })}</Text>
                            </View>
                            <ScoreBadge score={a.score} />
                        </Card>
                    ))}
                </>
            )}
        </Screen>
    );
}
