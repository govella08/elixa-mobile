import { useState } from "react";
import { Modal, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, ErrorText, Loading, Pill, Screen, st } from "@/components/ui";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { NotesContent } from "@/components/NotesContent";
import { useAiAllowance } from "@/components/AiAllowanceBox";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";
import { C } from "@/lib/theme";

type Note = {
    note: { id: string; title: string; content: string; wordCount: number; isPublished: boolean; subjectName: string; subjectIcon: string | null; gradeName: string | null; levelName: string | null; topicName: string | null; createdByName: string | null; canEdit: boolean };
    quizzes: { id: string; title: string; slug: string; difficulty: "EASY" | "MEDIUM" | "HARD"; isPublished: boolean; questionCount: number }[];
};

const COUNTS = [5, 10, 15, 20];
const DIFFICULTY = [
    { value: "EASY", label: "Easy" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HARD", label: "Hard" },
] as const;

/** One note: read it, publish it, and make a quiz from it with AI (the old app's "Generate quiz" sheet). */
export default function NoteDetail() {
    const t = useT();
    const qc = useQueryClient();
    const { id } = useLocalSearchParams<{ id: string }>();
    const role = useAuthStore((s) => s.user?.role);
    const { data: allowance } = useAiAllowance();
    const { data, isLoading } = useQuery<Note>({ queryKey: ["note-detail", id], queryFn: async () => (await api.get(`/api/mobile/notes/${id}`)).data });
    const [busy, setBusy] = useState<"publish" | "quiz" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [sheet, setSheet] = useState(false);
    const [count, setCount] = useState(10);
    const [difficulty, setDifficulty] = useState<string>("MEDIUM");
    const [deep, setDeep] = useState(false);

    async function setPublished(isPublished: boolean) {
        setBusy("publish");
        setError(null);
        try {
            await api.patch(`/api/mobile/notes/${id}`, { isPublished });
            void qc.invalidateQueries({ queryKey: ["note-detail", id] });
            void qc.invalidateQueries({ queryKey: ["my-notes"] });
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(null);
        }
    }

    async function makeQuiz() {
        setBusy("quiz");
        setError(null);
        try {
            const res = await api.post(`/api/mobile/notes/${id}/generate-quiz`, { questionCount: count, difficulty, deep }, { timeout: 120_000 });
            setSheet(false);
            void qc.invalidateQueries({ queryKey: ["note-detail", id] });
            void qc.invalidateQueries({ queryKey: ["ai-allowance"] });
            const area = role === "PARENT" ? "parent" : role === "TEACHER" ? "teacher" : null;
            if (area) router.push(`/${area}/quizzes/${res.data.quizId}`);
        } catch (e) {
            setError(t(errorMessage(e, "AI generation failed. Please try again.")));
        } finally {
            setBusy(null);
        }
    }

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const n = data.note;
    const quizzesLeft = deep ? allowance?.deepQuizzes.left : allowance?.quizzes.left;

    return (
        <Screen>
            <Text style={st.small}>{subjectEmoji(n.subjectName, n.subjectIcon)} {[n.subjectName, n.gradeName ?? n.levelName, n.topicName].filter(Boolean).join(" · ")}</Text>
            <Text style={st.title}>{n.title}</Text>
            <Text style={st.small}>{t("{n} min read", { n: Math.max(1, Math.round(n.wordCount / 200)) })}{n.createdByName ? ` · ${n.createdByName}` : ""}</Text>

            {n.canEdit && (
                <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: n.isPublished ? C.goodSoft : C.amberSoft }}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{n.isPublished ? t("Published") : t("Draft")}</Text>
                        <Text style={[st.small, { color: C.muted }]}>{n.isPublished ? t("Learners can read it under Reading.") : t("Only you can see it until you publish.")}</Text>
                    </View>
                    <Switch value={n.isPublished} disabled={busy === "publish"} onValueChange={setPublished} trackColor={{ true: C.good }} />
                </Card>
            )}
            {n.canEdit && <Button label={t("✨ Make a quiz from these notes")} onPress={() => { setError(null); setSheet(true); }} />}
            {error && !sheet && <ErrorText>{error}</ErrorText>}

            <Card><NotesContent html={n.content} /></Card>

            {data.quizzes.length > 0 && <Text style={st.section}>{t("Quizzes from these notes")}</Text>}
            {data.quizzes.map((q, i) => (
                <Card key={q.id} index={i} onPress={() => (role === "TEACHER" || role === "PARENT" ? router.push(`/${role === "TEACHER" ? "teacher" : "parent"}/quizzes/${q.id}`) : router.push(`/quiz/${q.slug}`))}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={[st.name, { flex: 1 }]}>📝 {q.title}</Text>
                        <Text style={{ fontSize: 11, fontWeight: "800", color: q.isPublished ? C.good : C.warn }}>{q.isPublished ? t("Published") : t("Draft")}</Text>
                    </View>
                    <View style={st.row}><DifficultyBadge level={q.difficulty} /><Text style={st.small}>{t("{n} questions", { n: q.questionCount })}</Text></View>
                </Card>
            ))}

            <Modal visible={sheet} animationType="slide" transparent onRequestClose={() => setSheet(false)}>
                <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }} onPress={() => setSheet(false)} />
                <SafeAreaView edges={["bottom"]} style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 }}>
                    <Text style={st.section}>{t("Make a quiz from these notes")}</Text>
                    <Text style={st.label}>{t("Number of questions")}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {COUNTS.filter((c) => c <= (allowance?.maxQuestions ?? 50)).map((c) => <Pill key={c} label={String(c)} active={count === c} onPress={() => setCount(c)} />)}
                    </ScrollView>
                    <Text style={st.label}>{t("Difficulty")}</Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                        {DIFFICULTY.map((d) => <Pill key={d.value} label={t(d.label)} active={difficulty === d.value} onPress={() => setDifficulty(d.value)} />)}
                    </View>
                    {!!allowance?.deepQuizzes.perWeek && (
                        <View style={[st.row, { justifyContent: "space-between" }]}>
                            <Text style={[st.name, { flex: 1 }]}>{t("Deep model")}</Text>
                            <Switch value={deep} onValueChange={setDeep} trackColor={{ true: C.navy }} />
                        </View>
                    )}
                    {quizzesLeft !== undefined && <Text style={st.small}>{t("{n} AI quizzes left this week.", { n: quizzesLeft })}</Text>}
                    {error && <ErrorText>{error}</ErrorText>}
                    <Button label={busy === "quiz" ? t("Writing your quiz… this can take a minute") : t("✨ Generate quiz")} busy={busy === "quiz"} disabled={quizzesLeft === 0} onPress={makeQuiz} />
                </SafeAreaView>
            </Modal>
        </Screen>
    );
}
