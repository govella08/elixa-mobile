import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { Card, Empty, Loading, Screen, ScoreBadge, Section, st } from "@/components/ui";
import { BellButton } from "@/components/BellButton";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { usePlanLabel } from "@/lib/plan";
import { subjectEmoji } from "@/lib/subjectIcon";
import { useCountUp } from "@/lib/useCountUp";
import { C, F, shadow } from "@/lib/theme";

type Dashboard = {
    user: { name: string | null; educationLevel: { name: string; slug: string } | null; gradeLevel: { name: string } | null };
    recentAttempts: { id: string; score: number | null; completedAt: string; quiz: { title: string; slug: string; subject: string; level: string } }[];
    favoriteSubjects: { id: string; subject: { id: string; name: string; icon: string | null; slug: string; quizCount: number; levelSlug: string } }[];
    stats: { totalAttempts: number; xp: number; streak: number };
};

function Stat({ emoji, value, label, index }: { emoji: string; value: number; label: string; index: number }) {
    const n = useCountUp(value);
    return (
        <Animated.View entering={FadeInDown.delay(index * 70).springify()} style={[st.card, { flex: 1, alignItems: "center", paddingVertical: 14, gap: 2 }]}>
            <Text style={{ fontSize: 18, fontFamily: F.heading, color: C.navy }}>{emoji} {n}</Text>
            <Text style={{ fontSize: 11, color: C.faint }}>{label}</Text>
        </Animated.View>
    );
}

/** The student's home, as in the original app: greeting, counting stats, two big actions, favourites, recent activity. */
export default function StudentDashboard() {
    const t = useT();
    const user = useAuthStore((s) => s.user);
    const higherEd = !!user?.educationLevel?.isHigherEd;
    const planLabel = usePlanLabel();
    const { data, isLoading, refetch, isRefetching } = useQuery<Dashboard>({ queryKey: ["student-dashboard"], queryFn: async () => (await api.get("/api/mobile/dashboard")).data });

    const first = (data?.user.name ?? user?.name ?? "").split(" ")[0] || t("Student");
    const more = [
        { emoji: "📈", label: t("My report"), go: () => router.push("/student/report") },
        { emoji: "📋", label: t("Assignments"), go: () => router.push("/student/assignments") },
        { emoji: "🏫", label: t("Join a class"), go: () => router.push("/student/join-class") },
        { emoji: "📦", label: t("Quiz packs"), go: () => router.push("/packs") },
        { emoji: "👨‍👩‍👧", label: t("Parent requests"), go: () => router.push("/student/parent-requests") },
        { emoji: "📚", label: t("Reading"), go: () => router.navigate("/(tabs)/reading") },
    ];

    return (
        <Screen back={false} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={[st.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, color: C.muted }}>{t("Welcome back,")}</Text>
                    <Text style={st.title}>{t("{name}! 👋", { name: first })}</Text>
                    {data?.user.educationLevel && <Text style={st.small}>{[data.user.educationLevel.name, data.user.gradeLevel?.name].filter(Boolean).join(" · ")}</Text>}
                </View>
                <BellButton />
            </View>
            {planLabel && (
                <Pressable onPress={() => router.push("/plans")} style={{ alignSelf: "flex-start", backgroundColor: user?.plan?.tier === "FREE" ? C.indigoSoft : C.amberSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: C.navy }}>⭐ {planLabel}</Text>
                </Pressable>
            )}

            {isLoading || !data ? <Loading color={C.amber} /> : (
                <>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Stat index={0} emoji="⚡" value={data.stats.xp} label={t("XP")} />
                        <Stat index={1} emoji="🔥" value={data.stats.streak} label={t("Streak")} />
                        <Stat index={2} emoji="📝" value={data.stats.totalAttempts} label={t("Quizzes")} />
                    </View>

                    <Section title={t("Quick actions")} />
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Animated.View entering={FadeInDown.delay(120).springify()} style={{ flex: 1 }}>
                            <Pressable
                                onPress={() => (higherEd ? router.navigate("/(tabs)/self-test") : router.navigate("/(tabs)/browse"))}
                                style={({ pressed }) => ({ backgroundColor: C.navy, borderRadius: 16, padding: 16, alignItems: "center", gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}
                            >
                                <Text style={{ fontSize: 24 }}>{higherEd ? "✨" : "📚"}</Text>
                                <Text style={{ fontSize: 13, fontWeight: "600", color: "#fff" }}>{higherEd ? t("Self-test") : t("Browse quizzes")}</Text>
                            </Pressable>
                        </Animated.View>
                        <Animated.View entering={FadeInDown.delay(170).springify()} style={{ flex: 1 }}>
                            <Pressable
                                onPress={() => router.navigate("/(tabs)/leaderboard")}
                                style={({ pressed }) => ({ backgroundColor: C.amberSoft, borderRadius: 16, padding: 16, alignItems: "center", gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}
                            >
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

                    {data.favoriteSubjects.length > 0 && (
                        <>
                            <Section title={`⭐ ${t("Favourite subjects")}`} />
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingBottom: 6 }} style={{ marginHorizontal: -20 }}>
                                {data.favoriteSubjects.map((f, i) => (
                                    <Animated.View key={f.id} entering={FadeInRight.delay(i * 60).springify()}>
                                        <Pressable
                                            onPress={() => router.push(`/levels/${f.subject.levelSlug}/${f.subject.slug}`)}
                                            style={({ pressed }) => ({ width: 120, backgroundColor: "#fff", borderRadius: 16, padding: 14, alignItems: "center", gap: 6, borderWidth: 1, borderColor: C.amberLine, ...shadow, transform: [{ scale: pressed ? 0.96 : 1 }] })}
                                        >
                                            <Text style={{ fontSize: 28 }}>{subjectEmoji(f.subject.name, f.subject.icon)}</Text>
                                            <Text style={{ fontSize: 12, fontWeight: "600", color: C.navy, textAlign: "center" }} numberOfLines={2}>{f.subject.name}</Text>
                                            <Text style={{ fontSize: 10, color: C.faint }}>{t("{n} quizzes", { n: f.subject.quizCount })}</Text>
                                        </Pressable>
                                    </Animated.View>
                                ))}
                            </ScrollView>
                        </>
                    )}

                    <Section title={t("Recent activity")} />
                    {data.recentAttempts.length === 0 ? (
                        <Empty emoji="🚀" title={t("No quizzes taken yet. Start learning!")} action={t("Browse quizzes →")} onAction={() => router.navigate("/(tabs)/browse")} />
                    ) : data.recentAttempts.map((a, i) => (
                        <Card key={a.id} index={i} onPress={() => router.push(`/quiz/results/${a.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name} numberOfLines={1}>{a.quiz.title}</Text>
                                <Text style={st.small}>{a.quiz.subject} · {a.quiz.level}</Text>
                            </View>
                            <ScoreBadge score={a.score} />
                        </Card>
                    ))}
                </>
            )}
        </Screen>
    );
}
