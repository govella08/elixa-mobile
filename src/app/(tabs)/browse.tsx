import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Empty, Field, Loading, Screen, Section, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C, LEVEL_COLOURS, shadow } from "@/lib/theme";

type Level = { id: string; name: string; slug: string; description: string | null; _count: { subjects: number } };
type LevelDetail = { level: { name: string; subjects: { id: string; name: string; slug: string; icon: string | null; _count: { quizzes: number } }[] } };

/** As in the original app: a student with a level sees its subjects straight away; everyone sees colour-coded level cards. */
export default function Browse() {
    const t = useT();
    const myLevel = useAuthStore((s) => s.user?.educationLevel);
    const [q, setQ] = useState("");
    const levels = useQuery<{ levels: Level[] }>({ queryKey: ["levels-list"], queryFn: async () => (await api.get("/api/mobile/levels")).data });
    const mine = useQuery<LevelDetail>({ queryKey: ["level", myLevel?.slug], queryFn: async () => (await api.get(`/api/mobile/levels/${myLevel!.slug}`)).data, enabled: !!myLevel?.slug });
    const others = (levels.data?.levels ?? []).filter((l) => l.id !== myLevel?.id);

    return (
        <Screen
            back={false}
            title={t("Browse Quizzes")}
            subtitle={myLevel ? t("Subjects for {level}", { level: myLevel.name }) : t("Choose your education level to get started")}
            onRefresh={() => { void levels.refetch(); void mine.refetch(); }}
            refreshing={levels.isRefetching || mine.isRefetching}
        >
            <Field value={q} onChangeText={setQ} placeholder={`🔍  ${t("Search quizzes and subjects")}`} returnKeyType="search" onSubmitEditing={() => q.trim().length >= 2 && router.push(`/search?q=${encodeURIComponent(q.trim())}`)} />

            {myLevel && (
                mine.isLoading ? <Loading /> : !mine.data?.level.subjects.length ? (
                    <Empty emoji="📚" title={t("No subjects yet")} text={t("There are no subjects available for {level} yet. Check back soon!", { level: myLevel.name })} />
                ) : (
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        {mine.data.level.subjects.map((s, i) => (
                            <Animated.View key={s.id} entering={FadeInDown.delay(i * 40).springify()} style={{ width: "47%", flexGrow: 1 }}>
                                <Pressable onPress={() => router.push(`/levels/${myLevel.slug}/${s.slug}`)} style={({ pressed }) => [st.card, { alignItems: "center", paddingVertical: 18 }, pressed && { transform: [{ scale: 0.97 }] }]}>
                                    <Text style={{ fontSize: 32 }}>{subjectEmoji(s.name, s.icon)}</Text>
                                    <Text style={[st.name, { textAlign: "center" }]}>{s.name}</Text>
                                    <Text style={st.small}>{t("{n} quizzes", { n: s._count.quizzes })}</Text>
                                </Pressable>
                            </Animated.View>
                        ))}
                    </View>
                )
            )}

            {myLevel && others.length > 0 && <Section title={t("Other levels")} />}
            {myLevel && others.length > 0 && <Text style={[st.small, { marginTop: -6 }]}>{t("These won't count toward your leaderboard ranking.")}</Text>}
            {levels.isLoading ? <Loading /> : others.map((l, i) => {
                const c = LEVEL_COLOURS[i % LEVEL_COLOURS.length];
                return (
                    <Animated.View key={l.id} entering={FadeInDown.delay(80 + i * 60).springify().damping(18)}>
                        <Pressable
                            onPress={() => router.push(`/levels/${l.slug}`)}
                            style={({ pressed }) => ({ backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 16, padding: 18, flexDirection: "row", alignItems: "center", gap: 12, ...shadow, transform: [{ scale: pressed ? 0.98 : 1 }] })}
                        >
                            <View style={{ flex: 1, gap: 4 }}>
                                <Text style={{ fontSize: 17, fontWeight: "700", color: c.text }}>{l.name}</Text>
                                {l.description ? <Text style={{ fontSize: 13, color: C.muted }} numberOfLines={2}>{l.description}</Text> : null}
                                <Text style={{ fontSize: 12, fontWeight: "600", color: c.text }}>{t("{n} subjects", { n: l._count.subjects })}</Text>
                            </View>
                            <Text style={{ fontSize: 22, color: c.text }}>›</Text>
                        </Pressable>
                    </Animated.View>
                );
            })}
        </Screen>
    );
}
