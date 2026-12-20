import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, ErrorText, Loading, Screen, st } from "@/components/ui";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Quiz = {
    id: string; title: string; description: string | null; difficulty: "EASY" | "MEDIUM" | "HARD"; isPublished: boolean; timeLimitSeconds: number | null; passingScore: number;
    subject: string; level: string; grade: string | null; attemptCount: number;
    questions: { id: string; text: string; type: string; points: number; options: { id: string; text: string; isCorrect: boolean }[] }[];
};

/** A quiz the parent made: its questions with the right answers, and Publish. */
export default function ParentQuiz() {
    const t = useT();
    const qc = useQueryClient();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, isLoading } = useQuery<{ quiz: Quiz }>({ queryKey: ["parent-quiz", id], queryFn: async () => (await api.get(`/api/mobile/parent/quizzes/${id}`)).data });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function publish() {
        setBusy(true);
        setError(null);
        try {
            await api.patch(`/api/mobile/parent/quizzes/${id}`, { isPublished: true });
            void qc.invalidateQueries({ queryKey: ["parent-quiz", id] });
            void qc.invalidateQueries({ queryKey: ["parent-quizzes"] });
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const q = data.quiz;
    return (
        <Screen>
            <Text style={st.small}>{[q.subject, q.grade ?? q.level].join(" · ")}</Text>
            <Text style={st.title}>{q.title}</Text>
            <View style={[st.row, { flexWrap: "wrap" }]}>
                <DifficultyBadge level={q.difficulty} />
                <Text style={st.small}>{t("{n} questions", { n: q.questions.length })} · {t("Pass mark")} {q.passingScore}% · {t("taken {n} times", { n: q.attemptCount })}</Text>
            </View>
            {q.isPublished ? (
                <Card style={{ backgroundColor: C.goodSoft, borderColor: "transparent" }}>
                    <Text style={{ color: C.good, fontWeight: "800" }}>✓ {t("Published — your children can find it under its subject.")}</Text>
                </Card>
            ) : (
                <>
                    <Card style={{ backgroundColor: C.amberSoft, borderColor: "transparent" }}>
                        <Text style={{ color: C.navy }}>{t("Draft: only you can see it. Check the questions below, then publish.")}</Text>
                    </Card>
                    <Button label={t("Publish for my children")} busy={busy} onPress={publish} />
                </>
            )}
            {error && <ErrorText>{error}</ErrorText>}
            <Text style={st.section}>{t("Questions")}</Text>
            {q.questions.map((x, i) => (
                <Card key={x.id} index={Math.min(i, 8)}>
                    <Text style={st.name}>{i + 1}. {x.text}</Text>
                    {x.options.map((o) => (
                        <Text key={o.id} style={{ color: o.isCorrect ? C.good : C.muted, fontWeight: o.isCorrect ? "800" : "400" }}>{o.isCorrect ? "✓ " : "• "}{o.text}</Text>
                    ))}
                </Card>
            ))}
            <Text style={st.small}>{t("To edit questions, open this quiz on the website.")}</Text>
        </Screen>
    );
}
