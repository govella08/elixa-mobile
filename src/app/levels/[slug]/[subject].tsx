import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C, F } from "@/lib/theme";
import { DifficultyBadge } from "@/components/DifficultyBadge";

type Quiz = {
    id: string; title: string; slug: string; difficulty: "EASY" | "MEDIUM" | "HARD"; questionCount: number; bestScore: number | null;
    inProgress: boolean; comingSoon: boolean; subscribed: boolean; gradeName: string | null; otherGrade: boolean;
};
type Data = { subject: { id: string; name: string; icon: string | null; description: string | null; levelName: string; isFavorited: boolean }; quizzes: Quiz[] };

/** A subject's quizzes: your grade's first, then other grades (they don't count on leaderboards). Favourite the subject; ask to be told when a "coming soon" quiz opens. */
export default function SubjectScreen() {
    const t = useT();
    const { slug, subject } = useLocalSearchParams<{ slug: string; subject: string }>();
    const qc = useQueryClient();
    const key = ["subject", slug, subject];
    const { data, isLoading, refetch, isRefetching } = useQuery<Data>({ queryKey: key, queryFn: async () => (await api.get(`/api/mobile/levels/${slug}/subjects/${subject}`)).data });

    async function toggleFavourite() {
        if (!data) return;
        const res = await api.post("/api/mobile/student/favorite", { subjectId: data.subject.id });
        qc.setQueryData<Data>(key, { ...data, subject: { ...data.subject, isFavorited: !!res.data.favorited } });
        void qc.invalidateQueries({ queryKey: ["student-dashboard"] });
    }
    async function toggleNotify(quiz: Quiz) {
        if (!data) return;
        const res = await api.post("/api/mobile/student/notify", { quizId: quiz.id });
        qc.setQueryData<Data>(key, { ...data, quizzes: data.quizzes.map((q) => (q.id === quiz.id ? { ...q, subscribed: !!res.data.subscribed } : q)) });
    }

    const mine = data?.quizzes.filter((q) => !q.otherGrade) ?? [];
    const others = data?.quizzes.filter((q) => q.otherGrade) ?? [];

    const row = (q: Quiz, i: number) => (
        <Card key={q.id} index={i} onPress={q.comingSoon ? undefined : () => router.push(`/quiz/${q.slug}`)} style={q.comingSoon ? { opacity: 0.85 } : undefined}>
            <View style={[st.row, { justifyContent: "space-between" }]}>
                <Text style={[st.name, { flex: 1 }]}>{q.title}</Text>
                {q.bestScore !== null && <Text style={{ fontFamily: F.heading, color: q.bestScore >= 50 ? C.good : C.bad }}>{q.bestScore}%</Text>}
            </View>
            <View style={[st.row, { flexWrap: "wrap" }]}>
                <DifficultyBadge level={q.difficulty} />
                <Text style={st.small}>{t("{n} questions", { n: q.questionCount })}{q.gradeName ? ` · ${q.gradeName}` : ""}</Text>
                {q.inProgress && <Text style={{ fontSize: 12, fontWeight: "700", color: C.indigo }}>{t("In progress")}</Text>}
            </View>
            {q.comingSoon && (
                <Pressable onPress={() => toggleNotify(q)} style={{ alignSelf: "flex-start", marginTop: 4, backgroundColor: q.subscribed ? C.goodSoft : C.lineSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: q.subscribed ? C.good : C.navy }}>{q.subscribed ? t("✓ We'll tell you when it opens") : t("🔔 Coming soon · Tell me when it opens")}</Text>
                </Pressable>
            )}
        </Card>
    );

    return (
        <Screen onRefresh={() => void refetch()} refreshing={isRefetching}>
            {isLoading || !data ? <Loading /> : (
                <>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <View style={{ flex: 1 }}>
                            <Text style={st.title}>{subjectEmoji(data.subject.name, data.subject.icon)} {data.subject.name}</Text>
                            <Text style={st.small}>{data.subject.levelName}</Text>
                        </View>
                        <Pressable onPress={toggleFavourite} hitSlop={10} accessibilityLabel={t("Favourite")}>
                            <Text style={{ fontSize: 28 }}>{data.subject.isFavorited ? "★" : "☆"}</Text>
                        </Pressable>
                    </View>
                    {data.quizzes.length === 0 && <Text style={st.empty}>{t("No quizzes here yet.")}</Text>}
                    {mine.map(row)}
                    {others.length > 0 && (
                        <>
                            <Text style={st.section}>{t("Other classes")}</Text>
                            <Text style={st.small}>{t("These won't count toward your leaderboard ranking.")}</Text>
                            {others.map((q, i) => row(q, i + mine.length))}
                        </>
                    )}
                </>
            )}
        </Screen>
    );
}
