import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, Loading, Screen, ScoreBadge, Section, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { api } from "@/lib/api";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Student = {
    student: { id: string; name: string | null; xp: number; streak: number; image: string | null; educationLevel: { name: string } | null; gradeLevel: { name: string } | null };
    stats: { totalAttempts: number; avgScore: number; passRate: number; passedCount: number };
    attempts: { id: string; quizTitle: string; score: number | null; completedAt: string; passed: boolean }[];
};

/** One student in the teacher's classes: their results on this teacher's quizzes. */
export default function StudentDetail() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, isLoading } = useQuery<Student>({ queryKey: ["teacher-student", id], queryFn: async () => (await api.get(`/api/mobile/teacher/students/${id}`)).data });

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const s = data.student;
    return (
        <Screen>
            <View style={{ alignItems: "center", gap: 6 }}>
                <ChildAvatar name={s.name} image={s.image} size={76} />
                <Text style={st.title}>{s.name}</Text>
                <Text style={st.small}>{[s.educationLevel?.name, s.gradeLevel?.name].filter(Boolean).join(" · ")}</Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {[
                    { label: t("XP"), value: `⚡ ${s.xp}` },
                    { label: t("Streak"), value: `🔥 ${s.streak}` },
                    { label: t("Quizzes"), value: String(data.stats.totalAttempts) },
                    { label: t("Average"), value: `${data.stats.avgScore}%` },
                    { label: t("Pass rate"), value: `${data.stats.passRate}%` },
                    { label: t("Passed"), value: String(data.stats.passedCount) },
                ].map((x, i) => (
                    <Card key={x.label} index={i} style={{ width: "30%", flexGrow: 1, alignItems: "center", paddingVertical: 12 }}>
                        <Text style={{ fontSize: 17, fontFamily: F.heading, color: C.navy }}>{x.value}</Text>
                        <Text style={st.small}>{x.label}</Text>
                    </Card>
                ))}
            </View>
            <Section title={t("Results on your quizzes")} />
            {data.attempts.length === 0 ? <Empty emoji="📭" title={t("No results yet")} text={t("This student hasn't finished any of your quizzes.")} /> : data.attempts.map((a, i) => (
                <Card key={a.id} index={Math.min(i, 10)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name} numberOfLines={1}>{a.quizTitle}</Text>
                        <Text style={st.small}>{new Date(a.completedAt).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" })}</Text>
                    </View>
                    <ScoreBadge score={a.score} />
                </Card>
            ))}
        </Screen>
    );
}
