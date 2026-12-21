import { useState } from "react";
import { Podium } from "@/components/Podium";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown, FadeInUp, ZoomIn } from "react-native-reanimated";
import { Card, Empty, Loading, Pill, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C, F } from "@/lib/theme";

type Entry = { rank: number; userId: string; name: string; xp: number; score: number; isCurrentUser: boolean };
type Board = { global: Entry[]; weekly: Entry[]; subjects: { id: string; name: string; icon: string | null; entries: Entry[] }[] };

/** This week, all time, or one subject (hidden when no subject has scores). Only quizzes at your own level count. */
export default function Leaderboard() {
    const t = useT();
    const [tab, setTab] = useState<string>("global");
    const { data, isLoading, refetch, isRefetching } = useQuery<Board>({ queryKey: ["leaderboard"], queryFn: async () => (await api.get("/api/mobile/leaderboard")).data });

    const entries = !data ? [] : tab === "weekly" ? data.weekly : tab === "global" ? data.global : data.subjects.find((s) => s.id === tab)?.entries ?? [];
    const me = entries.find((e) => e.isCurrentUser);
    const rest = entries.slice(3);

    return (
        <Screen back={false} title={t("Leaderboard")} subtitle={t("Only quizzes at your own level count.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("All time")} active={tab === "global"} onPress={() => setTab("global")} />
                <Pill label={t("This week")} active={tab === "weekly"} onPress={() => setTab("weekly")} />
                {data?.subjects.map((s) => <Pill key={s.id} label={`${subjectEmoji(s.name, s.icon)} ${s.name}`} active={tab === s.id} onPress={() => setTab(s.id)} />)}
            </ScrollView>

            {isLoading ? <Loading /> : entries.length === 0 ? (
                <Empty emoji="🏆" title={t("No scores yet")} text={t("No scores yet. Finish a quiz to get on the board!")} />
            ) : (
                // key={tab}: switching tabs replays the slide-in, as in the original app.
                <View key={tab} style={{ gap: 12 }}>
                    <Podium top={entries.slice(0, 3)} youLabel={t("you")} />
                    {me && (
                        <Animated.View entering={FadeInDown.delay(300)} style={{ backgroundColor: C.amberSoft, borderColor: C.amberLine, borderWidth: 1, borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                            <Text style={{ color: C.navy, fontWeight: "700" }}>{t("You are #{rank}", { rank: me.rank })}</Text>
                            <Text style={{ color: C.navy, fontFamily: F.heading }}>⚡ {me.xp} XP</Text>
                        </Animated.View>
                    )}
                    {rest.map((e, i) => (
                        <Card key={e.userId} index={Math.min(i, 10)} style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, e.isCurrentUser ? { borderColor: C.amber, backgroundColor: C.amberSoft } : {}]}>
                            <Text style={{ width: 30, fontSize: 16, fontFamily: F.heading, color: C.faint, textAlign: "center" }}>{e.rank}</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{e.name}{e.isCurrentUser ? `  (${t("You")})` : ""}</Text>
                                <Text style={st.small}>⚡ {e.xp} XP</Text>
                            </View>
                            <Text style={{ fontSize: 17, fontFamily: F.heading, color: C.navy }}>{e.score}</Text>
                        </Card>
                    ))}
                </View>
            )}
        </Screen>
    );
}
