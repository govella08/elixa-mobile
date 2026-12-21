import { useState } from "react";
import { Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Role } from "@/components/content/role";
import { C } from "@/lib/theme";

type Answer = { id: string; questionText: string; modelAnswer: string | null; studentAnswer: string | null; studentName: string | null; quizTitle: string };

/** Short answers on this parent's or teacher's quizzes, waiting to be marked right or wrong (the score updates). */
export function Marking({ role }: { role: Role }) {
    const t = useT();
    const qc = useQueryClient();
    const [busy, setBusy] = useState<string | null>(null);
    const { data, isLoading, refetch, isRefetching } = useQuery<{ answers: Answer[] }>({ queryKey: [`${role}-marking`], queryFn: async () => (await api.get(`/api/mobile/${role}/marking`)).data });

    async function mark(id: string, isCorrect: boolean) {
        setBusy(id + isCorrect);
        try {
            await api.post(`/api/mobile/${role}/marking`, { answerId: id, isCorrect });
            qc.setQueryData<{ answers: Answer[] }>([`${role}-marking`], (d) => (d ? { answers: d.answers.filter((a) => a.id !== id) } : d));
        } finally {
            setBusy(null);
        }
    }

    return (
        <Screen title={t("Mark answers")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {isLoading ? <Loading /> : !data?.answers.length ? <Text style={st.empty}>{t("Nothing to mark. 🎉")}</Text> : data.answers.map((a, i) => (
                <Card key={a.id} index={Math.min(i, 8)}>
                    <Text style={st.small}>{a.studentName} · {a.quizTitle}</Text>
                    <Text style={st.name}>{a.questionText}</Text>
                    <View style={{ backgroundColor: C.lineSoft, borderRadius: 12, padding: 12 }}>
                        <Text style={{ color: C.text }}>{a.studentAnswer || "—"}</Text>
                    </View>
                    {a.modelAnswer ? <Text style={{ color: C.good }}>{t("Model answer")}: {a.modelAnswer}</Text> : null}
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button label={t("✓ Correct")} busy={busy === a.id + "true"} onPress={() => mark(a.id, true)} style={{ flex: 1 }} />
                        <Button label={t("✗ Wrong")} variant="danger" busy={busy === a.id + "false"} onPress={() => mark(a.id, false)} style={{ flex: 1 }} />
                    </View>
                </Card>
            ))}
        </Screen>
    );
}
