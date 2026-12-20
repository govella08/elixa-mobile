import { Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { NotesContent } from "@/components/NotesContent";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Note = {
    title: string; content: string; wordCount: number; subject: { name: string; icon: string | null }; gradeLevel: { name: string } | null; educationLevel: { name: string } | null;
    topic: { name: string } | null; createdBy: { name: string | null } | null; quizzes: { id: string; title: string; slug: string; _count: { questions: number } }[];
};

/** One set of notes, then the quizzes made from them. */
export default function ReadNote() {
    const t = useT();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const { data, isLoading } = useQuery<{ summary: Note }>({ queryKey: ["note", slug], queryFn: async () => (await api.get(`/api/mobile/reading/${slug}`)).data });

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const n = data.summary;
    return (
        <Screen>
            <Text style={st.small}>{subjectEmoji(n.subject.name, n.subject.icon)} {[n.subject.name, n.gradeLevel?.name ?? n.educationLevel?.name, n.topic?.name].filter(Boolean).join(" · ")}</Text>
            <Text style={st.title}>{n.title}</Text>
            <Text style={st.small}>{t("{n} min read", { n: Math.max(1, Math.round(n.wordCount / 200)) })}{n.createdBy?.name ? ` · ${n.createdBy.name}` : ""}</Text>
            <Card><NotesContent html={n.content} /></Card>
            {n.quizzes.length > 0 && <Text style={st.section}>{t("Test what you read")}</Text>}
            {n.quizzes.map((q, i) => (
                <Card key={q.id} index={i} onPress={() => router.push(`/quiz/${q.slug}`)} style={{ backgroundColor: C.amberSoft, borderColor: "transparent" }}>
                    <Text style={st.name}>📝 {q.title}</Text>
                    <Text style={st.small}>{t("{n} questions", { n: q._count.questions })}</Text>
                </Card>
            ))}
        </Screen>
    );
}
