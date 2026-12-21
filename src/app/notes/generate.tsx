import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ErrorText, Pill, Screen, st } from "@/components/ui";
import { AiAllowanceBox, useAiAllowance } from "@/components/AiAllowanceBox";
import { emptyChoice, LevelPicker, type LevelChoice } from "@/components/LevelPicker";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

const LENGTHS = [
    { words: 300, label: "Short" },
    { words: 600, label: "Medium" },
    { words: 1000, label: "Long" },
] as const;

/** The AI writes study notes for a level, class and subject; saved as a draft to check and publish. */
export default function GenerateNotes() {
    const t = useT();
    const qc = useQueryClient();
    const { data: allowance } = useAiAllowance();
    const [choice, setChoice] = useState<LevelChoice>(emptyChoice);
    const [words, setWords] = useState(600);
    const [deep, setDeep] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const out = deep ? (allowance?.deepNotes.left ?? 1) <= 0 : (allowance?.notes.left ?? 1) <= 0;

    async function generate() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/notes/generate", { subjectId: choice.subjectId, educationLevelId: choice.levelId, gradeLevelId: choice.gradeId, wordCount: words, deep }, { timeout: 120_000 });
            void qc.invalidateQueries({ queryKey: ["my-notes"] });
            void qc.invalidateQueries({ queryKey: ["ai-allowance"] });
            router.replace(`/notes/${res.data.noteId}`);
        } catch (e) {
            setError(t(errorMessage(e, "AI generation failed. Please try again.")));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen title={t("Write notes with AI")}>
            <AiAllowanceBox kind="notes" />
            <LevelPicker value={choice} onChange={setChoice} withSubject />
            <Text style={st.label}>{t("Length")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {LENGTHS.map((l) => <Pill key={l.words} label={`${t(l.label)} · ${t("{n} words", { n: l.words })}`} active={words === l.words} onPress={() => setWords(l.words)} />)}
            </ScrollView>
            {!!allowance?.deepNotes.perWeek && (
                <View style={[st.row, { justifyContent: "space-between" }]}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{t("Deep model")}</Text>
                        <Text style={st.small}>{t("Better notes, slower. {n} left this week.", { n: allowance.deepNotes.left })}</Text>
                    </View>
                    <Switch value={deep} onValueChange={setDeep} trackColor={{ true: C.navy }} />
                </View>
            )}
            {error && <ErrorText>{error}</ErrorText>}
            <Button label={busy ? t("Writing your notes… this can take a minute") : t("✨ Write notes")} busy={busy} disabled={!choice.subjectId || out} onPress={generate} />
            <Text style={st.small}>{t("Notes are saved as a draft. Read them, then publish so learners can find them under Reading.")}</Text>
        </Screen>
    );
}
