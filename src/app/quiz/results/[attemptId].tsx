import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { Button, Card, ErrorText, Loading, Screen, st } from "@/components/ui";
import { Confetti } from "@/components/Confetti";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";
import { useCountUp } from "@/lib/useCountUp";

type Result = {
    quizId: string; quizSlug: string; subjectSlug: string; levelSlug: string; score: number; passed: boolean; earnedPoints: number; totalPoints: number;
    timeTaken: number; passingScore: number; quizTitle: string; xpEarned: number;
    questions: { id: string; text: string; type: string; isCorrect: boolean; textAnswer: string | null; acceptedAnswers: string[]; options: { id: string; text: string; isCorrect: boolean; wasSelected: boolean }[] }[];
};

/** A cheer that fits the score: everyone gets encouragement, higher scores get a bigger party. */
function cheer(score: number, passed: boolean) {
    if (score === 100) return { emoji: "🏆", title: "Perfect score!", line: "Every answer right. You're a star!" };
    if (score >= 85) return { emoji: "🌟", title: "Brilliant!", line: "You really know this. Keep it up!" };
    if (passed) return { emoji: "🎉", title: "You passed!", line: "Great work. Every quiz makes you stronger." };
    if (score >= 30) return { emoji: "💪", title: "Nice effort!", line: "You're getting there. Review the answers and try again." };
    return { emoji: "🚀", title: "Every expert started here!", line: "Read the answers, then have another go. You can do it!" };
}

/** The score with a bouncing emoji and a glow ring that pulses. */
function ScoreHero({ data }: { data: Result }) {
    const t = useT();
    const c = cheer(data.score, data.passed);
    const shown = useCountUp(data.score);
    const accent = data.passed ? C.amber : "#F87171";

    const bounce = useSharedValue(0);
    const glow = useSharedValue(1);
    useEffect(() => {
        bounce.value = withDelay(500, withRepeat(withSequence(withTiming(-10, { duration: 450 }), withSpring(0, { damping: 6 })), -1));
        glow.value = withRepeat(withSequence(withTiming(1.12, { duration: 1100 }), withTiming(1, { duration: 1100 })), -1);
    }, [bounce, glow]);
    const emojiStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bounce.value }] }));
    const glowStyle = useAnimatedStyle(() => ({ transform: [{ scale: glow.value }], opacity: 2.2 - glow.value * 1.6 }));

    return (
        <Animated.View entering={ZoomIn.springify().damping(14)} style={{ backgroundColor: data.passed ? C.navy : C.failHeader, borderRadius: 28, paddingVertical: 28, paddingHorizontal: 20, alignItems: "center", gap: 6, overflow: "hidden" }}>
            <Animated.Text style={[{ fontSize: 56 }, emojiStyle]}>{c.emoji}</Animated.Text>
            <View style={{ width: 150, height: 150, alignItems: "center", justifyContent: "center", marginVertical: 6 }}>
                <Animated.View style={[{ position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: accent }, glowStyle]} />
                <View style={{ width: 130, height: 130, borderRadius: 65, backgroundColor: "#fff", borderWidth: 6, borderColor: accent, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 42, lineHeight: 50, fontFamily: F.heading, color: C.navy }}>{shown}%</Text>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: data.passed ? C.good : C.bad }}>{data.passed ? t("Passed ✓") : t("Failed ✗")}</Text>
                </View>
            </View>
            <Animated.Text entering={FadeInUp.delay(350)} style={{ fontSize: 24, fontFamily: F.heading, color: "#fff", textAlign: "center" }}>{t(c.title)}</Animated.Text>
            <Animated.Text entering={FadeInUp.delay(500)} style={{ color: "#C7D2FE", textAlign: "center", lineHeight: 21 }}>{t(c.line)}</Animated.Text>
            <Animated.Text entering={FadeIn.delay(650)} style={{ color: data.passed ? "#FCD34D" : "#FCA5A5", fontSize: 12, fontWeight: "600" }}>
                {data.passed ? t("✓ Passed — pass mark was {n}%", { n: data.passingScore }) : t("✗ Failed — pass mark was {n}%", { n: data.passingScore })}
            </Animated.Text>
            {data.xpEarned > 0 && (
                <Animated.View entering={ZoomIn.delay(900).springify()} style={{ marginTop: 6, backgroundColor: C.amber, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 }}>
                    <Text style={{ fontFamily: F.heading, color: C.navy }}>⚡ +{data.xpEarned} XP</Text>
                </Animated.View>
            )}
            <Text style={{ color: "#C7D2FE", fontSize: 12, marginTop: 4 }} numberOfLines={1}>{data.quizTitle}</Text>
        </Animated.View>
    );
}

/** Results: a celebration, then Retry / Browse more, and Review answers (which shows the answers and hides Retry). */
export default function Results() {
    const t = useT();
    const { attemptId, timeUp } = useLocalSearchParams<{ attemptId: string; timeUp?: string }>();
    const { data, isLoading } = useQuery<Result>({ queryKey: ["results", attemptId], queryFn: async () => (await api.get(`/api/mobile/results/${attemptId}`)).data });
    const [reviewing, setReviewing] = useState(false);
    // Retry or review — not both: once the answers have been seen, Retry stays hidden.
    const [reviewed, setReviewed] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [explained, setExplained] = useState<Record<string, string>>({});
    const [asking, setAsking] = useState<string | null>(null);

    async function retry() {
        if (!data) return;
        setRetrying(true);
        setError(null);
        try {
            const res = await api.post(`/api/mobile/quiz/${data.quizSlug}/start`);
            router.replace({ pathname: "/quiz/attempt/[attemptId]", params: { attemptId: res.data.attemptId, title: data.quizTitle } });
        } catch (e) {
            setError(t(errorMessage(e, "Could not start the quiz. Try again.")));
            setRetrying(false);
        }
    }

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
    const right = data.questions.filter((q) => q.isCorrect).length;
    const mins = Math.floor(data.timeTaken / 60);
    const secs = data.timeTaken % 60;
    const party = data.score === 100 ? 140 : data.passed ? 90 : 35;

    return (
        <View style={{ flex: 1 }}>
            <Screen>
                {timeUp ? <Text style={{ color: C.warn, fontWeight: "700" }}>⏱ {t("Time's up! Your answers were submitted.")}</Text> : null}
                <ScoreHero data={data} />

                <View style={{ flexDirection: "row", gap: 10 }}>
                    {[
                        { label: t("Correct"), value: `${right}/${data.questions.length}` },
                        { label: t("Points"), value: `${data.earnedPoints}/${data.totalPoints}` },
                        { label: t("Time"), value: `${mins}:${String(secs).padStart(2, "0")}` },
                    ].map((f, i) => (
                        <Card key={f.label} index={i + 3} style={{ flex: 1, alignItems: "center" }}>
                            <Text style={{ fontSize: 18, fontFamily: F.heading, color: C.navy }}>{f.value}</Text>
                            <Text style={st.small}>{f.label}</Text>
                        </Card>
                    ))}
                </View>

                {error && <ErrorText>{error}</ErrorText>}
                <Animated.View entering={FadeInDown.delay(700).springify()} style={{ gap: 10 }}>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        {!reviewed && <Button label={t("Retry")} variant="amber" busy={retrying} onPress={retry} style={{ flex: 1 }} />}
                        <Button label={t("Browse more")} onPress={() => router.push(`/levels/${data.levelSlug}/${data.subjectSlug}`)} style={{ flex: 1 }} />
                    </View>
                    <Button label={reviewing ? t("Hide answers") : t("Review answers")} variant="quiet" onPress={() => { setReviewed(true); setReviewing((r) => !r); }} />
                </Animated.View>

                {reviewing && data.questions.map((q, i) => {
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
            <Confetti count={party} />
        </View>
    );
}
