import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Empty, Loading, Screen, st } from "@/components/ui";
import { AiAllowanceBox } from "@/components/AiAllowanceBox";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

export type NoteRow = { id: string; title: string; slug: string; wordCount: number; isPublished: boolean; subjectName: string; subjectIcon: string | null; gradeName: string | null; levelName: string | null; quizCount: number; preview: string };

/** Notes this teacher, parent or admin wrote or had the AI write; drafts and published. */
export function MyNotes({ back = false }: { back?: boolean }) {
    const t = useT();
    const { data, isLoading, refetch, isRefetching } = useQuery<{ notes: NoteRow[] }>({ queryKey: ["my-notes"], queryFn: async () => (await api.get("/api/mobile/notes", { params: { mine: "true" } })).data });

    return (
        <Screen back={back} title={t("My notes")} subtitle={t("Study notes for your learners. Make quizzes from them in one tap.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <AiAllowanceBox kind="notes" />
            <Button label={t("✨ Write notes with AI")} onPress={() => router.push("/notes/generate")} />
            {isLoading ? <Loading /> : !data?.notes.length ? (
                <Empty emoji="📝" title={t("No notes yet")} text={t("Pick a subject and the AI writes study notes. You check them, then publish.")} />
            ) : data.notes.map((n, i) => (
                <Card key={n.id} index={Math.min(i, 8)} onPress={() => router.push(`/notes/${n.id}`)}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={st.small}>{subjectEmoji(n.subjectName, n.subjectIcon)} {[n.subjectName, n.gradeName ?? n.levelName].filter(Boolean).join(" · ")}</Text>
                        <Text style={{ fontSize: 11, fontWeight: "800", color: n.isPublished ? C.good : C.warn }}>{n.isPublished ? t("Published") : t("Draft")}</Text>
                    </View>
                    <Text style={st.name}>{n.title}</Text>
                    <Text style={[st.small, { color: C.muted }]} numberOfLines={2}>{n.preview}</Text>
                    <Text style={[st.small, { color: C.indigo }]}>{t("{n} min read", { n: Math.max(1, Math.round(n.wordCount / 200)) })} · {t("{n} quizzes", { n: n.quizCount })}</Text>
                </Card>
            ))}
            <Text style={st.small}>{t("To write notes by hand, use the website.")}</Text>
        </Screen>
    );
}
