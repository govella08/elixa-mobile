import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Pill, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Entry = { rank: number; userId: string; name: string; xp: number; score: number; isCurrentUser: boolean };
type Board = { global: Entry[]; weekly: Entry[]; subjects: { id: string; name: string; icon: string | null; entries: Entry[] }[] };

const MEDAL = ["🥇", "🥈", "🥉"];

/** This week, all time, or one subject. Only quizzes at the student's own level count. */
export default function Leaderboard() {
    const t = useT();
    const [tab, setTab] = useState<string>("weekly");
    const { data, isLoading, refetch, isRefetching } = useQuery<Board>({ queryKey: ["leaderboard"], queryFn: async () => (await api.get("/api/mobile/leaderboard")).data });

    const entries = !data ? [] : tab === "weekly" ? data.weekly : tab === "global" ? data.global : data.subjects.find((s) => s.id === tab)?.entries ?? [];
    const me = entries.find((e) => e.isCurrentUser);

    return (
        <Screen back={false} title={t("Leaderboard")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("This week")} active={tab === "weekly"} onPress={() => setTab("weekly")} />
                <Pill label={t("All time")} active={tab === "global"} onPress={() => setTab("global")} />
                {data?.subjects.map((s) => <Pill key={s.id} label={`${subjectEmoji(s.name, s.icon)} ${s.name}`} active={tab === s.id} onPress={() => setTab(s.id)} />)}
            </ScrollView>
            {me && <Text style={{ fontWeight: "800", color: C.navy }}>{t("You are #{rank}", { rank: me.rank })}</Text>}
            {isLoading ? <Loading /> : entries.length === 0 ? <Text style={st.empty}>{t("No scores yet. Finish a quiz to get on the board!")}</Text> : entries.map((e, i) => (
                <Card key={e.userId} index={Math.min(i, 10)} style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, e.isCurrentUser ? { borderColor: C.amber, borderWidth: 2, backgroundColor: C.amberSoft } : {}]}>
                    <Text style={{ width: 34, fontSize: e.rank <= 3 ? 24 : 16, fontWeight: "900", color: C.muted, textAlign: "center" }}>{MEDAL[e.rank - 1] ?? e.rank}</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{e.name}{e.isCurrentUser ? ` (${t("you")})` : ""}</Text>
                        <Text style={st.small}>⚡ {e.xp} XP</Text>
                    </View>
                    <Text style={{ fontSize: 17, fontWeight: "900", color: C.navy }}>{e.score}</Text>
                </Card>
            ))}
            <Text style={st.small}>{t("Only quizzes at your own level count.")}</Text>
        </Screen>
    );
}
