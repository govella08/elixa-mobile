import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Card, Empty, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Level = { id: string; name: string; description: string | null; subjects: { id: string; name: string; slug: string; icon: string | null; _count: { quizzes: number } }[] };

/** A level's subjects. A banner says when it isn't the student's own level (those quizzes don't count on leaderboards). */
export default function LevelScreen() {
    const t = useT();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const myLevel = useAuthStore((s) => s.user?.educationLevel?.slug);
    const { data, isLoading } = useQuery<{ level: Level }>({ queryKey: ["level", slug], queryFn: async () => (await api.get(`/api/mobile/levels/${slug}`)).data });

    return (
        <Screen title={data?.level.name}>
            {myLevel && myLevel !== slug && (
                <Card style={{ backgroundColor: C.indigoSoft, borderColor: "#C7D2FE" }}>
                    <Text style={{ color: C.navy }}>{t("📖 You are browsing {level} — this is not your registered level. Quizzes here won't count toward your leaderboard ranking.", { level: data?.level.name ?? "" })}</Text>
                </Card>
            )}
            {isLoading || !data ? <Loading /> : data.level.subjects.length === 0 ? (
                <Empty emoji="📚" title={t("No subjects yet")} text={t("There are no subjects available for {level} yet. Check back soon!", { level: data.level.name })} />
            ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                    {data.level.subjects.map((s, i) => (
                        <Animated.View key={s.id} entering={FadeInDown.delay(i * 40).springify()} style={{ width: "48%", flexGrow: 1 }}>
                            <Pressable onPress={() => router.push(`/levels/${slug}/${s.slug}`)} style={({ pressed }) => [st.card, { alignItems: "center", paddingVertical: 20 }, pressed && { backgroundColor: C.indigoSoft }]}>
                                <Text style={{ fontSize: 34 }}>{subjectEmoji(s.name, s.icon)}</Text>
                                <Text style={[st.name, { textAlign: "center" }]}>{s.name}</Text>
                                <Text style={st.small}>{t("{n} quizzes", { n: s._count.quizzes })}</Text>
                            </Pressable>
                        </Animated.View>
                    ))}
                </View>
            )}
        </Screen>
    );
}
