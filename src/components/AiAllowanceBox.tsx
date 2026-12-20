import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Counter = { used: number; perWeek: number; left: number };
export type AiAllowance = { tier: string; quizzes: Counter; deepQuizzes: Counter; notes: Counter; deepNotes: Counter; maxQuestions: number };

export function useAiAllowance() {
    return useQuery<AiAllowance>({ queryKey: ["ai-allowance"], queryFn: async () => (await api.get("/api/ai/allowance")).data });
}

/** "3 of 5 AI quizzes left this week · up to 20 questions" with a link to plans when it runs out. */
export function AiAllowanceBox({ kind = "quizzes" }: { kind?: "quizzes" | "notes" }) {
    const t = useT();
    const { data } = useAiAllowance();
    if (!data) return null;
    const c = data[kind];
    const out = c.left <= 0;
    return (
        <View style={{ backgroundColor: out ? C.badSoft : C.indigoSoft, borderRadius: 14, padding: 12, gap: 4 }}>
            <Text style={{ fontWeight: "800", color: C.navy }}>
                ✨ {kind === "quizzes" ? t("{left} of {total} AI quizzes left this week", { left: c.left, total: c.perWeek }) : t("{left} of {total} AI notes left this week", { left: c.left, total: c.perWeek })}
            </Text>
            {kind === "quizzes" && <Text style={{ color: C.muted, fontSize: 12 }}>{t("Up to {n} questions per quiz on your plan.", { n: data.maxQuestions })}</Text>}
            {(out || data.tier === "FREE") && (
                <Text onPress={() => router.push("/plans")} style={{ color: C.indigo, fontWeight: "700", fontSize: 13 }}>{t("Get more with Pro or Max ›")}</Text>
            )}
        </View>
    );
}
