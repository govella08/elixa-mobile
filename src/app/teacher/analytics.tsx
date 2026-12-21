import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, Loading, Screen, Section, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F, scoreTone } from "@/lib/theme";

type Analytics = {
    overview: { totalClasses: number; totalStudents: number; activeStudents: number; totalAttempts: number; avgScore: number; passRate: number };
    quizStats: { id: string; title: string; subject: string; attemptCount: number; avgScore: number; passRate: number; questionStats: { id: string; text: string; totalAnswers: number; correctRate: number | null; isFlagged: boolean }[] }[];
    subjectStats: { name: string; avgScore: number; attemptCount: number }[];
    classStats: { classId: string; className: string; studentCount: number; activeStudents: number; attemptCount: number; avgScore: number; passRate: number; students: { id: string; name: string | null; attemptCount: number; avgScore: number | null }[] }[];
};

function Bar({ value }: { value: number }) {
    const tone = scoreTone(value);
    return (
        <View style={{ height: 8, backgroundColor: C.lineSoft, borderRadius: 999 }}>
            <View style={{ width: `${Math.max(2, value)}%`, height: 8, backgroundColor: tone.fg, borderRadius: 999 }} />
        </View>
    );
}

/** How the teacher's classes are doing: overview, each class, subjects, and questions most students get wrong. */
export default function TeacherAnalytics() {
    const t = useT();
    const [openQuiz, setOpenQuiz] = useState<string | null>(null);
    const { data, isLoading, refetch, isRefetching } = useQuery<Analytics>({ queryKey: ["teacher-analytics"], queryFn: async () => (await api.get("/api/mobile/teacher/analytics")).data });

    if (isLoading || !data) return <Screen title={t("Analytics")}><Loading /></Screen>;
    const o = data.overview;
    return (
        <Screen title={t("Analytics")} subtitle={t("Results on your quizzes from students in your classes.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {[
                    { label: t("Students"), value: String(o.totalStudents) },
                    { label: t("Active this week"), value: String(o.activeStudents) },
                    { label: t("Quizzes taken"), value: String(o.totalAttempts) },
                    { label: t("Average"), value: `${o.avgScore}%` },
                    { label: t("Pass rate"), value: `${o.passRate}%` },
                    { label: t("Classes"), value: String(o.totalClasses) },
                ].map((x, i) => (
                    <Card key={x.label} index={i} style={{ width: "30%", flexGrow: 1, alignItems: "center", paddingVertical: 12 }}>
                        <Text style={{ fontSize: 18, fontFamily: F.heading, color: C.navy }}>{x.value}</Text>
                        <Text style={[st.small, { textAlign: "center" }]}>{x.label}</Text>
                    </Card>
                ))}
            </View>

            <Section title={t("Classes")} />
            {data.classStats.length === 0 ? <Empty emoji="🏫" title={t("No classes yet")} /> : data.classStats.map((c, i) => (
                <Card key={c.classId} index={i} onPress={() => router.push(`/teacher/classes/${c.classId}`)}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={[st.name, { flex: 1 }]}>{c.className}</Text>
                        <Text style={{ fontFamily: F.heading, color: scoreTone(c.avgScore).fg }}>{c.avgScore}%</Text>
                    </View>
                    <Bar value={c.avgScore} />
                    <Text style={st.small}>{t("{active} of {total} active this week", { active: c.activeStudents, total: c.studentCount })} · {t("Pass rate")} {c.passRate}%</Text>
                    {c.students.filter((s) => s.avgScore !== null && s.avgScore < 50).length > 0 && (
                        <Text style={[st.small, { color: C.bad }]}>
                            {t("Needs help: {names}", { names: c.students.filter((s) => s.avgScore !== null && s.avgScore < 50).slice(0, 4).map((s) => s.name ?? "—").join(", ") })}
                        </Text>
                    )}
                </Card>
            ))}

            {data.subjectStats.length > 0 && <Section title={t("By subject")} />}
            {data.subjectStats.map((s, i) => (
                <Card key={s.name} index={i}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={st.name}>{s.name}</Text>
                        <Text style={st.small}>{s.avgScore}% · {t("{n} quizzes", { n: s.attemptCount })}</Text>
                    </View>
                    <Bar value={s.avgScore} />
                </Card>
            ))}

            {data.quizStats.length > 0 && <Section title={t("Your most-taken quizzes")} />}
            {data.quizStats.map((q, i) => {
                const flagged = q.questionStats.filter((x) => x.isFlagged);
                return (
                    <Card key={q.id} index={i}>
                        <Pressable onPress={() => setOpenQuiz(openQuiz === q.id ? null : q.id)}>
                            <View style={[st.row, { justifyContent: "space-between" }]}>
                                <Text style={[st.name, { flex: 1 }]}>{q.title}</Text>
                                <Text style={{ fontFamily: F.heading, color: scoreTone(q.avgScore).fg }}>{q.avgScore}%</Text>
                            </View>
                            <Text style={st.small}>{q.subject} · {t("taken {n} times", { n: q.attemptCount })} · {t("Pass rate")} {q.passRate}%</Text>
                            {flagged.length > 0 && <Text style={[st.small, { color: C.bad, marginTop: 2 }]}>⚠️ {t("{n} questions most students get wrong", { n: flagged.length })} {openQuiz === q.id ? "▲" : "▼"}</Text>}
                        </Pressable>
                        {openQuiz === q.id && flagged.map((x) => (
                            <View key={x.id} style={{ backgroundColor: C.badSoft, borderRadius: 10, padding: 10, gap: 2 }}>
                                <Text style={{ color: C.badText }}>{x.text}</Text>
                                <Text style={[st.small, { color: C.badText }]}>{t("{n}% right", { n: x.correctRate ?? 0 })}</Text>
                            </View>
                        ))}
                    </Card>
                );
            })}
        </Screen>
    );
}
