import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Field, Loading, Pill, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Note = { id: string; title: string; slug: string; wordCount: number; subjectName: string; subjectIcon: string | null; gradeName: string | null; levelName: string | null; topicName: string | null; quizCount: number; preview: string };

/** Published notes. Opens on the student's own level; "All levels" shows everything. */
export default function Reading() {
    const t = useT();
    const user = useAuthStore((s) => s.user);
    const levelId = user?.educationLevel?.id;
    const [mine, setMine] = useState(true);
    const [q, setQ] = useState("");
    const [query, setQuery] = useState("");
    const filterLevel = mine && levelId ? levelId : undefined;
    const { data, isLoading, refetch, isRefetching } = useQuery<{ notes: Note[] }>({
        queryKey: ["reading", filterLevel ?? "all", query],
        queryFn: async () => (await api.get("/api/mobile/reading", { params: { educationLevelId: filterLevel, q: query || undefined } })).data,
    });

    return (
        <Screen back={false} title={t("Reading")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {user?.educationLevel?.isHigherEd && (
                <Card onPress={() => router.navigate("/(tabs)/self-test")} style={{ backgroundColor: C.amberSoft, borderColor: "transparent" }}>
                    <Text style={{ fontWeight: "800", color: C.navy }}>✨ {t("Studying your own notes? Test yourself on them with a self-test.")}</Text>
                </Card>
            )}
            <Field value={q} onChangeText={setQ} placeholder={t("Search notes")} returnKeyType="search" onSubmitEditing={() => setQuery(q.trim())} />
            {levelId && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    <Pill label={user?.educationLevel?.name ?? t("My level")} active={mine} onPress={() => setMine(true)} />
                    <Pill label={t("All levels")} active={!mine} onPress={() => setMine(false)} />
                </ScrollView>
            )}
            {isLoading ? <Loading /> : !data?.notes.length ? (
                <View style={{ gap: 12 }}>
                    <Text style={st.empty}>{t("No notes here yet.")}</Text>
                    {mine && levelId && <Button label={t("See all levels")} variant="quiet" onPress={() => setMine(false)} />}
                </View>
            ) : data.notes.map((n, i) => (
                <Card key={n.id} index={Math.min(i, 8)} onPress={() => router.push(`/reading/${n.slug}`)}>
                    <Text style={st.small}>{subjectEmoji(n.subjectName, n.subjectIcon)} {[n.subjectName, n.gradeName ?? n.levelName].filter(Boolean).join(" · ")}</Text>
                    <Text style={st.name}>{n.title}</Text>
                    <Text style={st.small} numberOfLines={2}>{n.preview}</Text>
                    <Text style={[st.small, { color: C.indigo }]}>{t("{n} min read", { n: Math.max(1, Math.round(n.wordCount / 200)) })}{n.quizCount ? ` · ${t("{n} quizzes", { n: n.quizCount })}` : ""}</Text>
                </Card>
            ))}
        </Screen>
    );
}
