import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocaleStore, useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C, F } from "@/lib/theme";

type Row = { id: string; dueDate: string | null; className: string; quiz: { id: string; slug: string; title: string; subject: string; icon: string | null }; score: number | null; attemptId: string | null };
type Data = { overdue: Row[]; active: Row[]; completed: Row[]; dueSoonBefore: string };

/** Quizzes the student's teachers set: overdue, to do, done. */
export default function Assignments() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const { data, isLoading, refetch, isRefetching } = useQuery<Data>({ queryKey: ["assignments"], queryFn: async () => (await api.get("/api/mobile/student/assignments")).data });
    const date = (d: string) => new Date(d).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" });

    const row = (a: Row, i: number, kind: "overdue" | "active" | "completed") => {
        const soon = kind === "active" && a.dueDate && data && new Date(a.dueDate) <= new Date(data.dueSoonBefore);
        return (
            <Card key={a.id} index={Math.min(i, 8)} onPress={() => (kind === "completed" && a.attemptId ? router.push(`/quiz/results/${a.attemptId}`) : router.push(`/quiz/${a.quiz.slug}`))} style={kind === "overdue" ? { borderColor: C.bad } : undefined}>
                <Text style={st.small}>{subjectEmoji(a.quiz.subject, a.quiz.icon)} {a.quiz.subject} · {a.className}</Text>
                <View style={[st.row, { justifyContent: "space-between" }]}>
                    <Text style={[st.name, { flex: 1 }]}>{a.quiz.title}</Text>
                    {a.score !== null && <Text style={{ fontFamily: F.heading, color: a.score >= 50 ? C.good : C.bad }}>{a.score}%</Text>}
                </View>
                {a.dueDate && kind !== "completed" && (
                    <Text style={{ fontSize: 12, fontWeight: "700", color: kind === "overdue" ? C.bad : soon ? C.warn : C.muted }}>
                        {kind === "overdue" ? t("Was due {date}", { date: date(a.dueDate) }) : t("Due {date}", { date: date(a.dueDate) })}
                    </Text>
                )}
            </Card>
        );
    };

    return (
        <Screen title={t("Assignments")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {isLoading || !data ? <Loading /> : !data.overdue.length && !data.active.length && !data.completed.length ? (
                <Text style={st.empty}>{t("No assignments yet. When your teacher sets a quiz, it shows here.")}</Text>
            ) : (
                <>
                    {data.overdue.length > 0 && <Text style={[st.section, { color: C.bad }]}>{t("Overdue")}</Text>}
                    {data.overdue.map((a, i) => row(a, i, "overdue"))}
                    {data.active.length > 0 && <Text style={st.section}>{t("To do")}</Text>}
                    {data.active.map((a, i) => row(a, i, "active"))}
                    {data.completed.length > 0 && <Text style={st.section}>{t("Done")}</Text>}
                    {data.completed.map((a, i) => row(a, i, "completed"))}
                </>
            )}
        </Screen>
    );
}
