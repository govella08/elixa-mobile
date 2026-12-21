import { useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, ErrorText, Loading, Screen, st } from "@/components/ui";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Lobby = {
    quiz: {
        id: string; title: string; slug: string; description: string | null; difficulty: "EASY" | "MEDIUM" | "HARD"; timeLimitSeconds: number | null;
        passingScore: number; questionCount: number; subject: string; level: string; notes: { slug: string; title: string } | null;
    };
    bestScore: number | null;
    attemptCount: number;
    existingAttemptId: string | null;
};

/** Before a quiz: what it covers, time limit, pass mark, your best score; start or continue. */
export default function QuizLobby() {
    const t = useT();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { data, isLoading } = useQuery<Lobby>({ queryKey: ["quiz", slug], queryFn: async () => (await api.get(`/api/mobile/quiz/${slug}`)).data });

    async function start() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post(`/api/mobile/quiz/${slug}/start`);
            router.replace({ pathname: "/quiz/attempt/[attemptId]", params: { attemptId: res.data.attemptId, title: data?.quiz.title ?? "" } });
        } catch (e) {
            setError(t(errorMessage(e, "Could not start the quiz. Try again.")));
        } finally {
            setBusy(false);
        }
    }

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const q = data.quiz;
    const minutes = q.timeLimitSeconds ? Math.round(q.timeLimitSeconds / 60) : null;
    const facts = [
        { label: t("Questions"), value: String(q.questionCount) },
        { label: t("Time"), value: minutes ? t("{n} min", { n: minutes }) : t("No limit") },
        { label: t("Pass mark"), value: `${q.passingScore}%` },
        { label: t("Your best"), value: data.bestScore !== null ? `${data.bestScore}%` : "—" },
    ];

    return (
        <Screen>
            <Text style={st.small}>{q.subject} · {q.level}</Text>
            <Text style={st.title}>{q.title}</Text>
            <DifficultyBadge level={q.difficulty} />
            {q.description ? <Text style={{ color: C.muted, lineHeight: 21 }}>{q.description}</Text> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {facts.map((f, i) => (
                    <Card key={f.label} index={i} style={{ width: "47%", flexGrow: 1, alignItems: "center" }}>
                        <Text style={{ fontSize: 20, fontFamily: F.heading, color: C.navy }}>{f.value}</Text>
                        <Text style={st.small}>{f.label}</Text>
                    </Card>
                ))}
            </View>
            {data.attemptCount > 0 && <Text style={st.small}>{t("You have finished this quiz {n} times.", { n: data.attemptCount })}</Text>}
            {q.notes && (
                <Card onPress={() => router.push(`/reading/${q.notes!.slug}`)} style={{ backgroundColor: C.indigoSoft, borderColor: "#C7D2FE" }}>
                    <Text style={{ fontWeight: "700", color: C.navy }}>📖 {t("Read the notes first: {title}", { title: q.notes.title })}</Text>
                </Card>
            )}
            {error && <ErrorText>{error}</ErrorText>}
            <Button label={data.existingAttemptId ? t("Continue quiz") : data.attemptCount > 0 ? t("Try again") : t("Start quiz")} variant={!data.existingAttemptId && data.attemptCount > 0 ? "amber" : "primary"} busy={busy} onPress={start} />
        </Screen>
    );
}
