import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ErrorText, Field, Pill, Screen, st } from "@/components/ui";
import { AiAllowanceBox, useAiAllowance } from "@/components/AiAllowanceBox";
import { emptyChoice, LevelPicker, type LevelChoice } from "@/components/LevelPicker";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Role } from "@/components/content/role";
import { C } from "@/lib/theme";

const COUNTS = [5, 10, 15, 20, 30];
const DIFFICULTY = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
] as const;

/** Tell the AI what to cover; it writes a multiple-choice quiz for the chosen level and subject (saved as a draft). */
export function GenerateQuiz({ role }: { role: Role }) {
    const t = useT();
    const qc = useQueryClient();
    const { data: allowance } = useAiAllowance();
    const [choice, setChoice] = useState<LevelChoice>(emptyChoice);
    const [topic, setTopic] = useState("");
    const [count, setCount] = useState(10);
    const [difficulty, setDifficulty] = useState<string>("MEDIUM");
    const [deep, setDeep] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const max = allowance?.maxQuestions ?? 50;
    const out = deep ? (allowance?.deepQuizzes.left ?? 1) <= 0 : (allowance?.quizzes.left ?? 1) <= 0;
    const ready = !!choice.subjectId && topic.trim().length >= 3 && !out;

    async function generate() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post(`/api/mobile/${role}/quizzes/generate`, {
                subjectId: choice.subjectId, gradeLevelId: choice.gradeId, prompt: topic.trim(), questionCount: Math.min(count, max), difficulty, deep, ...(role === "parent" ? { visibility: "PRIVATE" } : {}),
            }, { timeout: 120_000 });
            void qc.invalidateQueries({ queryKey: [`${role}-quizzes`] });
            void qc.invalidateQueries({ queryKey: ["ai-allowance"] });
            router.replace(`/${role}/quizzes/${res.data.quizId}`);
        } catch (e) {
            setError(t(errorMessage(e, "AI generation failed. Please try again.")));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen title={t("Make a quiz with AI")}>
            <AiAllowanceBox />
            <LevelPicker value={choice} onChange={setChoice} withSubject />
            <Field
                label={t("What should the quiz cover?")}
                value={topic}
                onChangeText={setTopic}
                multiline
                maxLength={2000}
                style={{ minHeight: 110, textAlignVertical: "top" }}
                placeholder={t("e.g. Fractions: adding and subtracting with different denominators")}
            />
            <Text style={st.label}>{t("Number of questions")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {COUNTS.filter((n) => n <= max).map((n) => <Pill key={n} label={String(n)} active={count === n} onPress={() => setCount(n)} />)}
            </ScrollView>
            <Text style={st.label}>{t("Difficulty")}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
                {DIFFICULTY.map((d) => <Pill key={d.value} label={t(d.label)} active={difficulty === d.value} onPress={() => setDifficulty(d.value)} />)}
            </View>
            {!!allowance?.deepQuizzes.perWeek && (
                <View style={[st.row, { justifyContent: "space-between" }]}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{t("Deep model")}</Text>
                        <Text style={st.small}>{t("Better questions, slower. {n} left this week.", { n: allowance.deepQuizzes.left })}</Text>
                    </View>
                    <Switch value={deep} onValueChange={setDeep} trackColor={{ true: C.navy }} />
                </View>
            )}
            {error && <ErrorText>{error}</ErrorText>}
            <Button label={busy ? t("Writing your quiz… this can take a minute") : t("✨ Generate quiz")} busy={busy} disabled={!ready} onPress={generate} />
            <Text style={st.small}>{role === "parent" ? t("The quiz is saved as a draft. Check the questions, then publish it so your children can take it.") : t("The quiz is saved as a draft. Check the questions, then publish it and assign it to a class.")}</Text>
        </Screen>
    );
}
