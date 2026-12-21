import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { HistoryNote } from "@/components/HistoryNote";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C, F } from "@/lib/theme";

type Report = {
    historyDays: number | null; totalQuizzes: number; avgScore: number; passRate: number;
    subjects: { name: string; level: string; icon: string | null; avg: number; best: number; worst: number; trend: number; total: number; recent: { score: number; date: string; quizTitle: string }[] }[];
    scoreOverTime: { index: number; score: number; subject: string; quiz: string }[];
};

const color = (v: number) => (v >= 70 ? C.good : v >= 50 ? C.warn : C.bad);

/** Progress report: overall numbers, a bar per recent quiz, and each subject's average, best and trend. */
export default function StudentReport() {
    const t = useT();
    const { data, isLoading, refetch, isRefetching } = useQuery<Report>({ queryKey: ["student-report"], queryFn: async () => (await api.get("/api/mobile/student/report")).data });

    return (
        <Screen title={t("My report")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {isLoading || !data ? <Loading /> : (
                <>
                    <HistoryNote days={data.historyDays} />
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        {[
                            { label: t("Quizzes"), value: String(data.totalQuizzes) },
                            { label: t("Average"), value: `${data.avgScore}%` },
                            { label: t("Pass rate"), value: `${data.passRate}%` },
                        ].map((s, i) => (
                            <Card key={s.label} index={i} style={{ flex: 1, alignItems: "center" }}>
                                <Text style={{ fontSize: 20, fontFamily: F.heading, color: C.navy }}>{s.value}</Text>
                                <Text style={st.small}>{s.label}</Text>
                            </Card>
                        ))}
                    </View>
                    {data.totalQuizzes === 0 ? <Text style={st.empty}>{t("Finish a few quizzes to see your progress here.")}</Text> : (
                        <>
                            <Text style={st.section}>{t("Recent scores")}</Text>
                            <Card>
                                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, height: 120 }}>
                                    {data.scoreOverTime.map((p) => (
                                        <View key={p.index} style={{ flex: 1, height: `${Math.max(4, p.score)}%`, backgroundColor: color(p.score), borderRadius: 4 }} />
                                    ))}
                                </View>
                                <Text style={st.small}>{t("Each bar is one quiz, oldest on the left.")}</Text>
                            </Card>
                            <Text style={st.section}>{t("By subject")}</Text>
                            {data.subjects.map((s, i) => (
                                <Card key={s.name} index={i}>
                                    <View style={[st.row, { justifyContent: "space-between" }]}>
                                        <Text style={[st.name, { flex: 1 }]}>{subjectEmoji(s.name, s.icon)} {s.name}</Text>
                                        <Text style={{ fontSize: 18, fontFamily: F.heading, color: color(s.avg) }}>{s.avg}%</Text>
                                    </View>
                                    <View style={{ height: 8, backgroundColor: C.lineSoft, borderRadius: 999 }}>
                                        <View style={{ width: `${s.avg}%`, height: 8, backgroundColor: color(s.avg), borderRadius: 999 }} />
                                    </View>
                                    <Text style={st.small}>
                                        {t("{n} quizzes", { n: s.total })} · {t("Best {n}%", { n: s.best })} · {s.trend > 0 ? t("▲ up {n}", { n: s.trend }) : s.trend < 0 ? t("▼ down {n}", { n: -s.trend }) : t("steady")}
                                    </Text>
                                </Card>
                            ))}
                        </>
                    )}
                </>
            )}
        </Screen>
    );
}
