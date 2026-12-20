import { useState } from "react";
import { Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Field, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";

type Results = {
    quizzes: { id: string; slug: string; title: string; subject: string; level: string; questions: number }[];
    subjects: { id: string; slug: string; name: string; icon: string | null; level: string; levelSlug: string; quizzes: number }[];
    levels: { id: string; slug: string; name: string; subjects: number }[];
};

/** Search quizzes, subjects and levels by name. */
export default function Search() {
    const t = useT();
    const params = useLocalSearchParams<{ q?: string }>();
    const [q, setQ] = useState(params.q ?? "");
    const [query, setQuery] = useState(params.q ?? "");
    const { data, isFetching } = useQuery<Results>({ queryKey: ["search", query], queryFn: async () => (await api.get("/api/mobile/search", { params: { q: query } })).data, enabled: query.length >= 2 });
    const none = data && !data.quizzes.length && !data.subjects.length && !data.levels.length;

    return (
        <Screen title={t("Search")}>
            <Field value={q} onChangeText={setQ} placeholder={t("Search quizzes and subjects")} autoFocus returnKeyType="search" onSubmitEditing={() => setQuery(q.trim())} />
            {isFetching ? <Loading /> : none ? <Text style={st.empty}>{t("Nothing found for \"{q}\".", { q: query })}</Text> : null}
            {data?.levels.map((l, i) => (
                <Card key={l.id} index={i} onPress={() => router.push(`/levels/${l.slug}`)}><Text style={st.name}>🎓 {l.name}</Text><Text style={st.small}>{t("{n} subjects", { n: l.subjects })}</Text></Card>
            ))}
            {data?.subjects.map((s, i) => (
                <Card key={s.id} index={i} onPress={() => router.push(`/levels/${s.levelSlug}/${s.slug}`)}><Text style={st.name}>{subjectEmoji(s.name, s.icon)} {s.name}</Text><Text style={st.small}>{s.level} · {t("{n} quizzes", { n: s.quizzes })}</Text></Card>
            ))}
            {data?.quizzes.map((x, i) => (
                <Card key={x.id} index={i} onPress={() => router.push(`/quiz/${x.slug}`)}><Text style={st.name}>{x.title}</Text><Text style={st.small}>{x.subject} · {x.level} · {t("{n} questions", { n: x.questions })}</Text></Card>
            ))}
        </Screen>
    );
}
