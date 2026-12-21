import { Text, View } from "react-native";
import Animated, { FadeInUp, ZoomIn } from "react-native-reanimated";
import { C, F } from "@/lib/theme";

export type PodiumEntry = { rank: number; userId: string; name: string; score: number | string; isCurrentUser?: boolean };

const PODIUM = [
    { medal: "🥇", ring: "#F59E0B", height: 96 },
    { medal: "🥈", ring: "#CBD5E1", height: 72 },
    { medal: "🥉", ring: "#D97706", height: 56 },
];

/** Top three on a navy podium, your rank, then everyone else sliding in. */
export function Podium({ top, youLabel = "you" }: { top: PodiumEntry[]; youLabel?: string }) {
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

