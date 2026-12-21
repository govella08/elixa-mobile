import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Button, Card, Empty, ErrorText, Field, Loading, Pill, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type ClassRow = { id: string; name: string; code: string; description: string | null; studentCount: number; assignmentCount: number; grade: string | null; stream: string | null; isPrivate: boolean };
type Data = { classes: ClassRow[]; options: { inSchool: boolean; canPrivate: boolean; classLimit: number | null; classCount: number }; grades: { id: string; name: string }[] };

/** The teacher's classes and a form for a new one (name, class, stream; private when the plan allows). */
export default function TeacherClasses() {
    const t = useT();
    const qc = useQueryClient();
    const { data, isLoading, refetch, isRefetching } = useQuery<Data>({ queryKey: ["teacher-classes"], queryFn: async () => (await api.get("/api/mobile/teacher/classes")).data });
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [gradeId, setGradeId] = useState<string | null>(null);
    const [stream, setStream] = useState("");
    const [isPrivate, setPrivate] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const atLimit = !!data && data.options.classLimit !== null && data.options.classCount >= data.options.classLimit;

    async function create() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/teacher/classes", { name: name.trim(), gradeLevelId: gradeId, stream: stream.trim() || null, isPrivate });
            void qc.invalidateQueries({ queryKey: ["teacher-classes"] });
            void qc.invalidateQueries({ queryKey: ["teacher-dashboard"] });
            setOpen(false); setName(""); setGradeId(null); setStream(""); setPrivate(false);
            router.push(`/teacher/classes/${res.data.class.id}`);
        } catch (e) {
            const code = (e as { response?: { data?: { code?: string } } })?.response?.data?.code;
            setError(code === "limit" ? t("Your plan's class limit is reached. See Plans for more.") : t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen back={false} title={t("My classes")} subtitle={t("Share a class code; students join with it in their app.")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {!open ? (
                <Button label={t("➕ New class")} disabled={atLimit} onPress={() => setOpen(true)} />
            ) : (
                <Animated.View entering={FadeInDown.springify().damping(18)} style={[st.card, { gap: 10 }]}>
                    <Text style={st.section}>{t("New class")}</Text>
                    <Field label={t("Class name")} value={name} onChangeText={setName} placeholder={t("e.g. Form 2 Mathematics")} />
                    <Text style={st.label}>{t("Class")}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {data?.grades.map((g) => <Pill key={g.id} label={g.name} active={gradeId === g.id} onPress={() => setGradeId(gradeId === g.id ? null : g.id)} />)}
                    </ScrollView>
                    <Field label={`${t("Stream")} (${t("optional")})`} value={stream} onChangeText={setStream} placeholder={t("e.g. A or Blue")} maxLength={20} />
                    {data?.options.canPrivate && data.options.inSchool && (
                        <View style={[st.row, { justifyContent: "space-between" }]}>
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{t("Private class")}</Text>
                                <Text style={st.small}>{t("Your own class, outside your school.")}</Text>
                            </View>
                            <Switch value={isPrivate} onValueChange={setPrivate} trackColor={{ true: C.navy }} />
                        </View>
                    )}
                    {error && <ErrorText>{error}</ErrorText>}
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button label={t("Cancel")} variant="quiet" onPress={() => { setOpen(false); setError(null); }} style={{ flex: 1 }} />
                        <Button label={t("Create class")} busy={busy} disabled={!name.trim()} onPress={create} style={{ flex: 1 }} />
                    </View>
                </Animated.View>
            )}
            {atLimit && <Text style={[st.small, { color: C.warn }]} onPress={() => router.push("/plans")}>{t("Your plan's class limit is reached. See Plans for more.")}</Text>}

            {isLoading ? <Loading /> : !data?.classes.length ? (
                <Empty emoji="🏫" title={t("No classes yet")} text={t("Create a class and share its code with your students.")} />
            ) : data.classes.map((c, i) => (
                <Card key={c.id} index={Math.min(i, 8)} onPress={() => router.push(`/teacher/classes/${c.id}`)}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={[st.name, { flex: 1, fontSize: 15 }]}>{c.name}</Text>
                        <View style={{ backgroundColor: C.indigoSoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                            <Text style={{ fontFamily: F.heading, color: C.indigo, letterSpacing: 1 }}>{c.code}</Text>
                        </View>
                    </View>
                    <Text style={st.small}>{[c.grade, c.stream, c.isPrivate ? t("Private") : null].filter(Boolean).join(" · ")}</Text>
                    <Text style={[st.small, { color: C.muted }]}>🎒 {t("{n} students", { n: c.studentCount })} · 📋 {t("{n} assignments", { n: c.assignmentCount })}</Text>
                </Card>
            ))}
        </Screen>
    );
}
