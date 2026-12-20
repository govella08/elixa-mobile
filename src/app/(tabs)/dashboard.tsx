import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Dashboard = {
    user: { name: string | null; educationLevel: { name: string; slug: string } | null; gradeLevel: { name: string } | null };
    recentAttempts: { id: string; score: number | null; completedAt: string; quiz: { title: string; slug: string; subject: string; level: string } }[];
    favoriteSubjects: { id: string; subject: { id: string; name: string; icon: string | null; slug: string; quizCount: number; levelSlug: string } }[];
    stats: { totalAttempts: number; xp: number; streak: number };
};

export const scoreColor = (v: number) => (v >= 70 ? C.good : v >= 50 ? C.warn : C.bad);

/** The student's home: streak, XP, quick actions, recent quizzes and favourite subjects. */
export default function StudentDashboard() {
    const t = useT();
    const user = useAuthStore((s) => s.user);
    const higherEd = !!user?.educationLevel?.isHigherEd;
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Dashboard>({ queryKey: ["student-dashboard"], queryFn: async () => (await api.get("/api/mobile/dashboard")).data });

    const first = (data?.user.name ?? user?.name ?? "").split(" ")[0];
    const actions = [
        higherEd
            ? { emoji: "✨", label: t("Self-test"), bg: C.amberSoft, go: () => router.navigate("/(tabs)/self-test") }
            : { emoji: "📚", label: t("Browse quizzes"), bg: C.amberSoft, go: () => router.navigate("/(tabs)/browse") },
        { emoji: "📈", label: t("My report"), bg: C.indigoSoft, go: () => router.push("/student/report") },
        { emoji: "📋", label: t("Assignments"), bg: C.indigoSoft, go: () => router.push("/student/assignments") },
        { emoji: "🏫", label: t("Join a class"), bg: C.goodSoft, go: () => router.push("/student/join-class") },
        { emoji: "📦", label: t("Quiz packs"), bg: C.amberSoft, go: () => router.push("/packs") },
        { emoji: "👨‍👩‍👧", label: t("Parent requests"), bg: C.goodSoft, go: () => router.push("/student/parent-requests") },
    ];

    return (
        <Screen back={false} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={[st.row, { justifyContent: "space-between" }]}>
                <View style={{ flex: 1 }}>
                    <Text style={st.title}>{t("Hi {name}!", { name: first })}</Text>
                    <Text style={st.small}>{[data?.user.educationLevel?.name, data?.user.gradeLevel?.name].filter(Boolean).join(" · ")}</Text>
                </View>
                <Pressable onPress={() => router.push("/notifications")} hitSlop={10} style={{ padding: 8 }}>
                    <Text style={{ fontSize: 22 }}>🔔</Text>
                </Pressable>
            </View>
            {planLabel && (
                <Pressable onPress={() => router.push("/plans")} style={{ alignSelf: "flex-start", backgroundColor: user?.plan?.tier === "FREE" ? C.indigoSoft : C.amberSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: C.navy }}>⭐ {planLabel}</Text>
                </Pressable>
            )}

            {isLoading || !data ? <Loading /> : (
                <>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        {[
                            { label: t("Day streak"), value: `🔥 ${data.stats.streak}` },
                            { label: t("XP"), value: `⚡ ${data.stats.xp}` },
                            { label: t("Quizzes"), value: `✅ ${data.stats.totalAttempts}` },
                        ].map((s, i) => (
                            <Animated.View key={s.label} entering={FadeInDown.delay(i * 70).springify()} style={[st.card, { flex: 1, alignItems: "center", paddingVertical: 14 }]}>
                                <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy }}>{s.value}</Text>
                                <Text style={st.small}>{s.label}</Text>
                            </Animated.View>
                        ))}
                    </View>

                    <Text style={st.section}>{t("Quick actions")}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        {actions.map((a, i) => (
                            <Animated.View key={a.label} entering={FadeInDown.delay(100 + i * 50).springify()} style={{ width: "48%", flexGrow: 1 }}>
                                <Pressable onPress={a.go} style={({ pressed }) => ({ backgroundColor: a.bg, borderRadius: 18, padding: 16, gap: 6, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                                    <Text style={{ fontSize: 24 }}>{a.emoji}</Text>
                                    <Text style={{ fontWeight: "800", color: C.navy }}>{a.label}</Text>
                                </Pressable>
                            </Animated.View>
                        ))}
                    </View>

                    {data.favoriteSubjects.length > 0 && (
                        <>
                            <Text style={st.section}>{t("Favourite subjects")}</Text>
                            {data.favoriteSubjects.map((f, i) => (
                                <Card key={f.id} index={i} onPress={() => router.push(`/levels/${f.subject.levelSlug}/${f.subject.slug}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                                    <Text style={{ fontSize: 24 }}>{subjectEmoji(f.subject.name, f.subject.icon)}</Text>
                                    <View style={{ flex: 1 }}>
                                        <Text style={st.name}>{f.subject.name}</Text>
                                        <Text style={st.small}>{t("{n} quizzes", { n: f.subject.quizCount })}</Text>
                                    </View>
                                    <Text style={{ color: C.faint, fontSize: 20 }}>›</Text>
                                </Card>
                            ))}
                        </>
                    )}

                    <Text style={st.section}>{t("Recent quizzes")}</Text>
                    {data.recentAttempts.length === 0 ? (
                        <Card>
                            <Text style={st.small}>{t("No quizzes yet. Pick one and start your streak!")}</Text>
                        </Card>
                    ) : data.recentAttempts.map((a, i) => (
                        <Card key={a.id} index={i} onPress={() => router.push(`/quiz/results/${a.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name} numberOfLines={1}>{a.quiz.title}</Text>
                                <Text style={st.small}>{a.quiz.subject} · {a.quiz.level}</Text>
                            </View>
                            <Text style={{ fontSize: 18, fontWeight: "900", color: scoreColor(a.score ?? 0) }}>{a.score ?? 0}%</Text>
                        </Card>
                    ))}
                </>
            )}
        </Screen>
    );
}
