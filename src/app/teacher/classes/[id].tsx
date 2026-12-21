import { Share, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Empty, Loading, Screen, Section, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { api } from "@/lib/api";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Detail = {
    class: { id: string; name: string; code: string; description: string | null };
    students: { id: string; name: string | null; xp: number; image: string | null; joinedAt: string }[];
    assignments: { id: string; quizTitle: string; quizSlug: string; questionCount: number; dueDate: string | null; completedCount: number; totalCount: number }[];
};

/** One class: its join code (share it), assignments with how many finished, and the students. */
export default function ClassDetail() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, isLoading, refetch, isRefetching } = useQuery<Detail>({ queryKey: ["teacher-class", id], queryFn: async () => (await api.get(`/api/mobile/teacher/classes/${id}`)).data });

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const c = data.class;
    const share = () => void Share.share({ message: t("Join my class \"{name}\" on Elixa: open the app, tap Join a class and enter the code {code}.", { name: c.name, code: c.code }) });

    return (
        <Screen title={c.name} subtitle={c.description ?? undefined} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <Card style={{ backgroundColor: C.navy, alignItems: "center", gap: 6, paddingVertical: 20 }}>
                <Text style={{ color: C.faint, fontSize: 12 }}>{t("Class code")}</Text>
                <Text style={{ color: C.amber, fontFamily: F.heading, fontSize: 36, letterSpacing: 6 }}>{c.code}</Text>
                <Text style={{ color: "#C7D2FE", fontSize: 12, textAlign: "center" }}>{t("Students join with this code under Join a class.")}</Text>
                <Button label={t("Share code")} variant="amber" onPress={share} style={{ alignSelf: "stretch", marginTop: 6 }} />
            </Card>

            <Section title={t("Assignments")} action={t("Assign a quiz")} onAction={() => router.push({ pathname: "/teacher/assign", params: { classId: c.id, className: c.name } })} />
            {data.assignments.length === 0 ? (
                <Empty emoji="📋" title={t("No assignments yet")} text={t("Assign one of your published quizzes to this class.")} action={t("Assign a quiz →")} onAction={() => router.push({ pathname: "/teacher/assign", params: { classId: c.id, className: c.name } })} />
            ) : data.assignments.map((a, i) => {
                const pct = a.totalCount ? Math.round((a.completedCount / a.totalCount) * 100) : 0;
                return (
                    <Card key={a.id} index={i}>
                        <Text style={st.name}>{a.quizTitle}</Text>
                        <Text style={st.small}>
                            {t("{n} questions", { n: a.questionCount })}
                            {a.dueDate ? ` · ${t("Due {date}", { date: new Date(a.dueDate).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" }) })}` : ""}
                        </Text>
                        <View style={{ height: 8, backgroundColor: C.lineSoft, borderRadius: 999 }}>
                            <View style={{ width: `${pct}%`, height: 8, backgroundColor: C.good, borderRadius: 999 }} />
                        </View>
                        <Text style={[st.small, { color: C.muted }]}>{t("{done} of {total} finished", { done: a.completedCount, total: a.totalCount })}</Text>
                    </Card>
                );
            })}

            <Section title={t("Students ({n})", { n: data.students.length })} />
            {data.students.length === 0 ? (
                <Empty emoji="🎒" title={t("No students yet")} text={t("Share the class code so students can join.")} />
            ) : data.students.map((s, i) => (
                <Card key={s.id} index={Math.min(i, 10)} onPress={() => router.push(`/teacher/students/${s.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <ChildAvatar name={s.name} image={s.image} size={40} />
                    <Text style={[st.name, { flex: 1 }]}>{s.name}</Text>
                    <Text style={st.small}>⚡ {s.xp}</Text>
                </Card>
            ))}
        </Screen>
    );
}
