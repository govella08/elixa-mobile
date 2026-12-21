import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, Loading, Pill, Screen, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { Podium } from "@/components/Podium";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Pupil = { rank: number; id: string; name: string; xp: number; image: string | null; attemptCount: number; avgScore: number; className: string };
type Board = { global: Pupil[]; byClass: { classId: string; className: string; students: Pupil[] }[] };

/** The teacher's pupils ranked by their average on this teacher's quizzes — all classes or one class. */
export default function TeacherLeaderboard() {
    const t = useT();
    const [tab, setTab] = useState<string>("all");
    const { data, isLoading, refetch, isRefetching } = useQuery<Board>({ queryKey: ["teacher-leaderboard"], queryFn: async () => (await api.get("/api/mobile/teacher/leaderboard")).data });
    const list = !data ? [] : tab === "all" ? data.global : data.byClass.find((c) => c.classId === tab)?.students ?? [];

    return (
        <Screen title={t("Leaderboard")} subtitle={t("Ranked by average score on your quizzes.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("All classes")} active={tab === "all"} onPress={() => setTab("all")} />
                {data?.byClass.map((c) => <Pill key={c.classId} label={c.className} active={tab === c.classId} onPress={() => setTab(c.classId)} />)}
            </ScrollView>
            {isLoading ? <Loading /> : list.length === 0 ? <Empty emoji="🏆" title={t("No scores yet")} text={t("When students finish your quizzes, they're ranked here.")} /> : (
                <View key={tab} style={{ gap: 12 }}>
                    <Podium top={list.slice(0, 3).map((p) => ({ rank: p.rank, userId: p.id, name: p.name, score: `${p.avgScore}%` }))} />
                    {list.slice(3).map((p, i) => (
                        <Card key={p.id} index={Math.min(i, 10)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                            <Text style={{ width: 26, fontFamily: F.heading, color: C.faint, textAlign: "center" }}>{p.rank}</Text>
                            <ChildAvatar name={p.name} image={p.image} size={36} />
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{p.name}</Text>
                                <Text style={st.small}>{tab === "all" ? `${p.className} · ` : ""}{t("{n} quizzes", { n: p.attemptCount })}</Text>
                            </View>
                            <Text style={{ fontFamily: F.heading, color: C.navy, fontSize: 16 }}>{p.avgScore}%</Text>
                        </Card>
                    ))}
                </View>
            )}
        </Screen>
    );
}
