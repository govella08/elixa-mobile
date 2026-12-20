import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { ZoomIn } from "react-native-reanimated";
import { Button, Card, Loading, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Result = {
    quizId: string; score: number; passed: boolean; earnedPoints: number; totalPoints: number; timeTaken: number; passingScore: number; quizTitle: string; xpEarned: number;
    questions: { id: string; text: string; type: string; isCorrect: boolean; textAnswer: string | null; acceptedAnswers: string[]; options: { id: string; text: string; isCorrect: boolean; wasSelected: boolean }[] }[];
};

/** Score, XP earned, and every question with the right answer. "Explain this answer" asks the AI (Pro and Max have a daily allowance). */
export default function Results() {
    const t = useT();
    const { attemptId, timeUp } = useLocalSearchParams<{ attemptId: string; timeUp?: string }>();
    const { data, isLoading } = useQuery<Result>({ queryKey: ["results", attemptId], queryFn: async () => (await api.get(`/api/mobile/results/${attemptId}`)).data });
    const [explained, setExplained] = useState<Record<string, string>>({});
    const [asking, setAsking] = useState<string | null>(null);

    async function explain(questionId: string, selectedOptionId: string | null) {
        setAsking(questionId);
        try {
            const res = await api.post("/api/mobile/student/explain", { questionId, selectedOptionId });
            setExplained((e) => ({ ...e, [questionId]: t(res.data.explanation) }));
        } catch (e) {
            setExplained((x) => ({ ...x, [questionId]: t(errorMessage(e, "Could not generate explanation at this time.")) }));
        } finally {
            setAsking(null);
        }
    }

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const mins = Math.floor(data.timeTaken / 60);
    const secs = data.timeTaken % 60;
    const right = data.questions.filter((q) => q.isCorrect).length;

    return (
        <Screen>
            {timeUp ? <Text style={{ color: C.warn, fontWeight: "700" }}>⏱ {t("Time's up! Your answers were submitted.")}</Text> : null}
            <Animated.View entering={ZoomIn.springify()} style={[st.card, { alignItems: "center", paddingVertical: 24, backgroundColor: data.passed ? C.goodSoft : C.badSoft, borderColor: "transparent" }]}>
                <Text style={{ fontSize: 44 }}>{data.passed ? "🎉" : "💪"}</Text>
                <Text style={{ fontSize: 44, fontWeight: "900", color: data.passed ? C.good : C.bad }}>{data.score}%</Text>
                <Text style={{ fontWeight: "800", color: C.navy }}>{data.passed ? t("You passed!") : t("Keep practising — pass mark is {n}%", { n: data.passingScore })}</Text>
                <Text style={st.small}>{data.quizTitle}</Text>
            </Animated.View>
            <View style={{ flexDirection: "row", gap: 10 }}>
                {[
                    { label: t("Correct"), value: `${right}/${data.questions.length}` },
                    { label: t("XP earned"), value: `+${data.xpEarned}` },
                    { label: t("Time"), value: `${mins}:${String(secs).padStart(2, "0")}` },
                ].map((f, i) => (
                    <Card key={f.label} index={i} style={{ flex: 1, alignItems: "center" }}>
                        <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy }}>{f.value}</Text>
                        <Text style={st.small}>{f.label}</Text>
                    </Card>
                ))}
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
                <Button label={t("Back to dashboard")} variant="quiet" onPress={() => router.replace("/")} style={{ flex: 1 }} />
                <Button label={t("Leaderboard")} onPress={() => router.navigate("/(tabs)/leaderboard")} style={{ flex: 1 }} />
            </View>

            <Text style={st.section}>{t("Review answers")}</Text>
            {data.questions.map((q, i) => {
                const selected = q.options.find((o) => o.wasSelected);
                const typed = q.options.length === 0;
                return (
                    <Card key={q.id} index={Math.min(i, 8)} style={{ borderLeftWidth: 4, borderLeftColor: q.isCorrect ? C.good : C.bad }}>
                        <Text style={st.name}>{i + 1}. {q.text}</Text>
                        {typed ? (
                            <>
                                <Text style={{ color: q.isCorrect ? C.good : C.bad }}>{t("Your answer")}: {q.textAnswer || "—"}</Text>
                                {!q.isCorrect && q.acceptedAnswers.length > 0 && <Text style={{ color: C.good }}>{t("Accepted")}: {q.acceptedAnswers.join(", ")}</Text>}
                            </>
                        ) : q.options.map((o) => (
                            <Text key={o.id} style={{ color: o.isCorrect ? C.good : o.wasSelected ? C.bad : C.muted, fontWeight: o.isCorrect || o.wasSelected ? "700" : "400" }}>
                                {o.isCorrect ? "✓ " : o.wasSelected ? "✗ " : "• "}{q.type === "TRUE_FALSE" ? t(o.text) : o.text}
                            </Text>
                        ))}
                        {explained[q.id] ? (
                            <View style={{ backgroundColor: C.indigoSoft, borderRadius: 12, padding: 12 }}>
                                <Text style={{ color: C.navy, lineHeight: 20 }}>💡 {explained[q.id]}</Text>
                            </View>
                        ) : (
                            <Pressable onPress={() => explain(q.id, selected?.id ?? null)} disabled={asking === q.id} style={{ alignSelf: "flex-start" }}>
                                {asking === q.id ? <ActivityIndicator color={C.indigo} /> : <Text style={{ color: C.indigo, fontWeight: "700" }}>💡 {t("Explain this answer")}</Text>}
                            </Pressable>
                        )}
                    </Card>
                );
            })}
        </Screen>
    );
}
