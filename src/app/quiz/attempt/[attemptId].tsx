import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { cancelAnimation, FadeInRight, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { Button, ErrorText, Loading, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Question = { id: string; text: string; type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FILL_BLANK" | "IMAGE_CHOICE" | "SHORT_ANSWER"; imageUrl: string | null; options: { id: string; text: string }[] };
type Attempt = { questions: Question[]; existingAnswers: Record<string, string>; timeLimitSeconds: number | null };

/** Time left; pulses red in the last minute, as in the original app. */
function TimerBadge({ text, warning }: { text: string; warning: boolean }) {
    const pulse = useSharedValue(1);
    useEffect(() => {
        if (warning) pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 500 }), withTiming(1, { duration: 500 })), -1);
        else { cancelAnimation(pulse); pulse.value = 1; }
    }, [warning, pulse]);
    const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
    return (
        <Animated.View style={[{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, backgroundColor: warning ? "#FEF2F2" : C.lineSoft }, style]}>
            <Text style={{ fontFamily: F.heading, fontSize: 16, color: warning ? C.bad : C.muted }}>⏱ {text}</Text>
        </Animated.View>
    );
}

const typed = (q: Question) => q.type === "FILL_BLANK" || q.type === "SHORT_ANSWER";

/** Taking a quiz: one question at a time, a countdown when the quiz has a time limit, then submit. */
export default function TakeQuiz() {
    const t = useT();
    const qc = useQueryClient();
    const { attemptId, title } = useLocalSearchParams<{ attemptId: string; title?: string }>();
    const { data, isLoading } = useQuery<Attempt>({ queryKey: ["attempt", attemptId], queryFn: async () => (await api.get(`/api/mobile/attempt/${attemptId}`)).data, gcTime: 0 });

    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [index, setIndex] = useState(0);
    const [left, setLeft] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const submitted = useRef(false);

    useEffect(() => {
        if (!data) return;
        setAnswers(data.existingAnswers ?? {});
        if (data.timeLimitSeconds) setLeft(data.timeLimitSeconds);
    }, [data]);

    useEffect(() => {
        if (left === null) return;
        if (left <= 0) {
            void submit(true);
            return;
        }
        const id = setTimeout(() => setLeft((s) => (s === null ? s : s - 1)), 1000);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [left]);

    const questions = data?.questions ?? [];
    const q = questions[index];
    const answered = useMemo(() => questions.filter((x) => (answers[x.id] ?? "").trim()).length, [questions, answers]);
    const progress = useAnimatedStyle(() => ({ width: withTiming(`${questions.length ? ((index + 1) / questions.length) * 100 : 0}%`) }));

    async function submit(timeUp = false) {
        if (submitted.current) return;
        submitted.current = true;
        setBusy(true);
        setError(null);
        try {
            await api.post(`/api/mobile/attempt/${attemptId}/submit`, { answers });
            void qc.invalidateQueries({ queryKey: ["student-dashboard"] });
            void qc.invalidateQueries({ queryKey: ["subject"] });
            void useAuthStore.getState().loadUser();
            router.replace({ pathname: "/quiz/results/[attemptId]", params: { attemptId, timeUp: timeUp ? "1" : "" } });
        } catch (e) {
            submitted.current = false;
            setError(t(errorMessage(e, "Could not submit. Check your connection and try again.")));
        } finally {
            setBusy(false);
        }
    }

    function confirmSubmit() {
        const missing = questions.length - answered;
        if (missing === 0) return void submit();
        Alert.alert(t("Submit quiz?"), t("You have {n} unanswered questions.", { n: missing }), [
            { text: t("Keep going"), style: "cancel" },
            { text: t("Submit"), style: "destructive", onPress: () => void submit() },
        ]);
    }

    function leave() {
        Alert.alert(t("Leave the quiz?"), t("Your answers are kept. You can continue later."), [
            { text: t("Stay"), style: "cancel" },
            { text: t("Leave"), onPress: () => (router.canGoBack() ? router.back() : router.replace("/")) },
        ]);
    }

    if (isLoading || !q) return <SafeAreaView style={st.container}><Loading /></SafeAreaView>;
    const mm = left !== null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : null;
    const last = index === questions.length - 1;
    const pick = (value: string) => setAnswers((a) => ({ ...a, [q.id]: value }));

    return (
        <SafeAreaView style={st.container} edges={["top", "left", "right", "bottom"]}>
            <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 10 }}>
                <View style={[st.row, { justifyContent: "space-between" }]}>
                    <Pressable onPress={leave} hitSlop={10}><Text style={st.back}>✕ {t("Leave")}</Text></Pressable>
                    {mm && <TimerBadge text={mm} warning={left! < 60} />}
                </View>
                {title ? <Text style={st.small} numberOfLines={1}>{title}</Text> : null}
                <View style={{ height: 8, backgroundColor: C.lineSoft, borderRadius: 999, overflow: "hidden" }}>
                    <Animated.View style={[{ height: 8, backgroundColor: C.amber, borderRadius: 999 }, progress]} />
                </View>
                <Text style={st.small}>{t("Question {n} of {total}", { n: index + 1, total: questions.length })}</Text>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">
                <Animated.View key={q.id} entering={FadeInRight.springify().damping(18)} style={{ gap: 12 }}>
                    <Text style={{ fontSize: 19, fontWeight: "800", color: C.text, lineHeight: 27 }}>{q.text}</Text>
                    {q.imageUrl ? <Image source={{ uri: q.imageUrl }} style={{ width: "100%", height: 200, borderRadius: 14 }} contentFit="contain" /> : null}
                    {typed(q) ? (
                        <TextInput
                            value={answers[q.id] ?? ""}
                            onChangeText={pick}
                            placeholder={t("Type your answer")}
                            placeholderTextColor={C.faint}
                            style={[st.input, { fontSize: 17 }]}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    ) : q.options.map((o, i) => {
                        const on = answers[q.id] === o.id;
                        return (
                            <Pressable key={o.id} onPress={() => pick(o.id)} style={({ pressed }) => [st.card, { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 2, borderColor: on ? C.navy : C.line, backgroundColor: on ? C.indigoSoft : C.card }, pressed && { transform: [{ scale: 0.99 }] }]}>
                                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.navy : C.lineSoft }}>
                                    <Text style={{ fontWeight: "800", color: on ? "#fff" : C.muted }}>{String.fromCharCode(65 + i)}</Text>
                                </View>
                                <Text style={{ flex: 1, fontSize: 16, color: C.text }}>{q.type === "TRUE_FALSE" ? t(o.text) : o.text}</Text>
                            </Pressable>
                        );
                    })}
                </Animated.View>
                {error && <ErrorText>{error}</ErrorText>}
            </ScrollView>

            <View style={{ flexDirection: "row", gap: 10, padding: 20, paddingTop: 8 }}>
                <Button label={t("← Previous")} variant="quiet" disabled={index === 0} onPress={() => setIndex((i) => i - 1)} style={{ flex: 1 }} />
                {last
                    ? <Button label={t("Submit")} variant="amber" busy={busy} onPress={confirmSubmit} style={{ flex: 1 }} />
                    : <Button label={t("Next →")} onPress={() => setIndex((i) => i + 1)} style={{ flex: 1 }} />}
            </View>
        </SafeAreaView>
    );
}
