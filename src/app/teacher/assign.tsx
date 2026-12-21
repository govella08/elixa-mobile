import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Empty, ErrorText, Loading, Pill, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Quiz = { id: string; title: string; isPublished: boolean; subject: string; grade: string | null; level: string; questionCount: number };
type ClassRow = { id: string; name: string; grade: string | null };

const DUE = [
    { days: 0, label: "No due date" },
    { days: 1, label: "Tomorrow" },
    { days: 3, label: "In 3 days" },
    { days: 7, label: "In a week" },
    { days: 14, label: "In 2 weeks" },
] as const;

/**
 * Assign a quiz to a class with a due date. Opened from a class (pick the quiz) or from a quiz (pick the class).
 * Only the teacher's own published quizzes are listed here.
 */
export default function Assign() {
    const t = useT();
    const qc = useQueryClient();
    const params = useLocalSearchParams<{ classId?: string; className?: string; quizId?: string; title?: string }>();
    const [quizId, setQuizId] = useState<string | null>(params.quizId ?? null);
    const [classId, setClassId] = useState<string | null>(params.classId ?? null);
    const [due, setDue] = useState(7);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const quizzes = useQuery<{ quizzes: Quiz[] }>({ queryKey: ["teacher-quizzes"], queryFn: async () => (await api.get("/api/mobile/teacher/quizzes")).data, enabled: !params.quizId });
    const classes = useQuery<{ classes: ClassRow[] }>({ queryKey: ["teacher-classes"], queryFn: async () => (await api.get("/api/mobile/teacher/classes")).data, enabled: !params.classId });
    const published = quizzes.data?.quizzes.filter((q) => q.isPublished) ?? [];

    async function assign() {
        if (!quizId || !classId) return;
        setBusy(true);
        setError(null);
        try {
            const dueDate = due ? new Date(Date.now() + due * 86_400_000).toISOString() : null;
            await api.post(`/api/mobile/teacher/classes/${classId}/assignments`, { quizId, dueDate });
            void qc.invalidateQueries({ queryKey: ["teacher-class", classId] });
            void qc.invalidateQueries({ queryKey: ["teacher-dashboard"] });
            router.replace(`/teacher/classes/${classId}`);
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen title={t("Assign a quiz")} subtitle={params.className ? t("To {name}", { name: params.className }) : params.title ? `📝 ${params.title}` : undefined}>
            {!params.quizId && (
                <>
                    <Text style={st.section}>{t("Choose a quiz")}</Text>
                    {quizzes.isLoading ? <Loading /> : published.length === 0 ? (
                        <Empty emoji="📝" title={t("No published quizzes yet")} text={t("Make a quiz with AI, check it and publish it, then assign it here.")} action={t("Make a quiz →")} onAction={() => router.push("/teacher/quizzes/generate")} />
                    ) : published.map((q, i) => (
                        <Card key={q.id} index={Math.min(i, 8)} onPress={() => setQuizId(q.id)} style={quizId === q.id ? { borderColor: C.navy, borderWidth: 2, backgroundColor: C.indigoSoft } : undefined}>
                            <Text style={st.name}>{quizId === q.id ? "✓ " : ""}{q.title}</Text>
                            <Text style={st.small}>{[q.subject, q.grade ?? q.level].join(" · ")} · {t("{n} questions", { n: q.questionCount })}</Text>
                        </Card>
                    ))}
                </>
            )}
            {!params.classId && (
                <>
                    <Text style={st.section}>{t("Choose a class")}</Text>
                    {classes.isLoading ? <Loading /> : !classes.data?.classes.length ? (
                        <Empty emoji="🏫" title={t("No classes yet")} text={t("Create a class and share its code with your students.")} />
                    ) : classes.data.classes.map((c, i) => (
                        <Card key={c.id} index={Math.min(i, 8)} onPress={() => setClassId(c.id)} style={classId === c.id ? { borderColor: C.navy, borderWidth: 2, backgroundColor: C.indigoSoft } : undefined}>
                            <Text style={st.name}>{classId === c.id ? "✓ " : ""}{c.name}</Text>
                            {c.grade ? <Text style={st.small}>{c.grade}</Text> : null}
                        </Card>
                    ))}
                </>
            )}
            <Text style={st.section}>{t("Due")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {DUE.map((d) => <Pill key={d.days} label={t(d.label)} active={due === d.days} onPress={() => setDue(d.days)} />)}
            </ScrollView>
            {error && <ErrorText>{error}</ErrorText>}
            <View style={{ marginTop: 4 }}>
                <Button label={t("Assign")} busy={busy} disabled={!quizId || !classId} onPress={assign} />
            </View>
        </Screen>
    );
}
