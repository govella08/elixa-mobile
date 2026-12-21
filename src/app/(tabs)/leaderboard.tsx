import { useState } from "react";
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

const PODIUM = [
    { medal: "🥇", ring: "#F59E0B", height: 96 },
    { medal: "🥈", ring: "#CBD5E1", height: 72 },
    { medal: "🥉", ring: "#D97706", height: 56 },
];

/** Top three on a navy podium, your rank, then everyone else sliding in. */
function Podium({ top, youLabel }: { top: Entry[]; youLabel: string }) {
    // Second, first, third — first in the middle and tallest.
    const order = [top[1], top[0], top[2]].map((e, i) => ({ e, p: PODIUM[[1, 0, 2][i]] }));
    return (
        <Animated.View entering={FadeInUp.springify().damping(16)} style={{ backgroundColor: C.navy, borderRadius: 24, paddingTop: 20, paddingHorizontal: 12, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 8 }}>
            {order.map(({ e, p }, i) =>
                e ? (
                    <Animated.View key={e.userId} entering={ZoomIn.delay(150 + i * 120).springify()} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                        <Text style={{ fontSize: 26 }}>{p.medal}</Text>
                        <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: p.ring, backgroundColor: C.navySoft, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ color: "#fff", fontFamily: F.heading, fontSize: 20 }}>{e.name.charAt(0).toUpperCase()}</Text>
                        </View>
                        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12, textAlign: "center" }} numberOfLines={1}>{e.name}{e.isCurrentUser ? ` (${youLabel})` : ""}</Text>
                        <Text style={{ color: C.amber, fontFamily: F.heading, fontSize: 15 }}>{e.score}</Text>
                        <View style={{ width: "100%", height: p.height, backgroundColor: C.navySoft, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderWidth: 1, borderColor: C.navyLine, borderBottomWidth: 0, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ color: p.ring, fontFamily: F.heading, fontSize: 26 }}>{e.rank}</Text>
                        </View>
                    </Animated.View>
                ) : <View key={`empty-${i}`} style={{ flex: 1 }} />,
            )}
        </Animated.View>
    );
}

/** This week, all time, or one subject (hidden when no subject has scores). Only quizzes at your own level count. */
export default function Leaderboard() {
    const t = useT();
    const [tab, setTab] = useState<string>("weekly");
    const { data, isLoading, refetch, isRefetching } = useQuery<Board>({ queryKey: ["leaderboard"], queryFn: async () => (await api.get("/api/mobile/leaderboard")).data });

    const entries = !data ? [] : tab === "weekly" ? data.weekly : tab === "global" ? data.global : data.subjects.find((s) => s.id === tab)?.entries ?? [];
    const me = entries.find((e) => e.isCurrentUser);
    const rest = entries.slice(3);

    return (
        <Screen back={false} title={t("Leaderboard")} subtitle={t("Only quizzes at your own level count.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("This week")} active={tab === "weekly"} onPress={() => setTab("weekly")} />
                <Pill label={t("All time")} active={tab === "global"} onPress={() => setTab("global")} />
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
