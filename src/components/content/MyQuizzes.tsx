import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Loading, Screen, st } from "@/components/ui";
import { AiAllowanceBox } from "@/components/AiAllowanceBox";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Role } from "@/components/content/role";
import { C } from "@/lib/theme";

type Quiz = { id: string; title: string; difficulty: "EASY" | "MEDIUM" | "HARD"; isPublished: boolean; subject: string; level: string; grade: string | null; questionCount: number; attemptCount: number };

/** Quizzes this parent or teacher made, the AI allowance, and short answers waiting to be marked. */
export function MyQuizzes({ role }: { role: Role }) {
    const t = useT();
    const { data, isLoading, refetch, isRefetching } = useQuery<{ quizzes: Quiz[] }>({ queryKey: [`${role}-quizzes`], queryFn: async () => (await api.get(`/api/mobile/${role}/quizzes`)).data });
    const marking = useQuery<{ answers: unknown[] }>({ queryKey: [`${role}-marking`], queryFn: async () => (await api.get(`/api/mobile/${role}/marking`)).data });
    const toMark = marking.data?.answers.length ?? 0;

    return (
        <Screen back={false} title={t("My quizzes")} onRefresh={() => { void refetch(); void marking.refetch(); }} refreshing={isRefetching}>
            <AiAllowanceBox />
            <Button label={t("✨ Make a quiz with AI")} onPress={() => router.push(`/${role}/quizzes/generate`)} />
            {toMark > 0 && (
                <Card onPress={() => router.push(`/${role}/marking`)} style={{ backgroundColor: C.indigoSoft, borderColor: "#C7D2FE" }}>
                    <Text style={{ fontWeight: "800", color: C.navy }}>✍️ {t("{n} answers waiting for you to mark", { n: toMark })} ›</Text>
                </Card>
            )}
            {isLoading ? <Loading /> : !data?.quizzes.length ? (
                <Text style={st.empty}>{role === "parent" ? t("You haven't made a quiz yet. Tell the AI what to cover and it writes one for your children.") : t("You haven't made a quiz yet. Tell the AI what to cover and it writes one for your class.")}</Text>
            ) : data.quizzes.map((q, i) => (
                <Card key={q.id} index={Math.min(i, 8)} onPress={() => router.push(`/${role}/quizzes/${q.id}`)}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={[st.name, { flex: 1 }]}>{q.title}</Text>
                        <Text style={{ fontSize: 11, fontWeight: "800", color: q.isPublished ? C.good : C.warn }}>{q.isPublished ? t("Published") : t("Draft")}</Text>
                    </View>
                    <Text style={st.small}>{[q.subject, q.grade ?? q.level].join(" · ")}</Text>
                    <View style={[st.row, { flexWrap: "wrap" }]}>
                        <DifficultyBadge level={q.difficulty} />
                        <Text style={st.small}>{t("{n} questions", { n: q.questionCount })} · {t("taken {n} times", { n: q.attemptCount })}</Text>
                    </View>
                </Card>
            ))}
        </Screen>
    );
}
