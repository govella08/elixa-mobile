import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Field, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Level = { id: string; name: string; slug: string; description: string | null; _count: { subjects: number } };

/** Pick a level (your own first), then a subject and a quiz. Search finds quizzes and subjects by name. */
export default function Browse() {
    const t = useT();
    const myLevel = useAuthStore((s) => s.user?.educationLevel?.id);
    const [q, setQ] = useState("");
    const { data, isLoading, refetch, isRefetching } = useQuery<{ levels: Level[] }>({ queryKey: ["levels-list"], queryFn: async () => (await api.get("/api/mobile/levels")).data });
    const levels = [...(data?.levels ?? [])].sort((a, b) => Number(b.id === myLevel) - Number(a.id === myLevel));

    return (
        <Screen back={false} title={t("Pick a quiz and test yourself")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <Field value={q} onChangeText={setQ} placeholder={t("Search quizzes and subjects")} returnKeyType="search" onSubmitEditing={() => q.trim().length >= 2 && router.push(`/search?q=${encodeURIComponent(q.trim())}`)} />
            {isLoading ? <Loading /> : levels.map((l, i) => (
                <Card key={l.id} index={i} onPress={() => router.push(`/levels/${l.slug}`)} style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, l.id === myLevel ? { borderColor: C.amber, borderWidth: 2 } : {}]}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{l.name}</Text>
                        <Text style={st.small}>{l.id === myLevel ? `${t("Your level")} · ` : ""}{t("{n} subjects", { n: l._count.subjects })}</Text>
                    </View>
                    <Text style={{ color: C.faint, fontSize: 20 }}>›</Text>
                </Card>
            ))}
        </Screen>
    );
}
