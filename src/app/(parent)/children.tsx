import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Loading, Pill, Screen, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Child = { linkId: string; verified: boolean; id: string; name: string | null; email: string | null; image: string | null; xp: number; streak: number; attemptCount: number; educationLevel: string | null; gradeLevel: string | null };
type Progress = { child: { id: string; name: string | null; gradeLevel: string | null }; total: number; avg: number; passRate: number; thisWeek: number; lastWeek: number; trend: number | null; avgMinutes: number; subjects: { name: string; attempts: number; avg: number }[] };
type Rank = { id: string; name: string | null; gradeLevel: string | null; xp: number; streak: number; attempts: number; avg: number; globalRank: number; totalStudents: number; gradeRank: number | null };

const color = (v: number) => (v >= 70 ? C.good : v >= 50 ? C.warn : C.bad);

/** The parent's children, how they're progressing, and where they rank. */
export default function ParentChildren() {
    const t = useT();
    const [view, setView] = useState<"list" | "progress" | "ranks">("list");
    const list = useQuery<{ children: Child[] }>({ queryKey: ["parent-children"], queryFn: async () => (await api.get("/api/mobile/parent/children")).data });
    const progress = useQuery<{ children: Progress[] }>({ queryKey: ["parent-analytics"], queryFn: async () => (await api.get("/api/mobile/parent/analytics")).data, enabled: view === "progress" });
    const ranks = useQuery<{ children: Rank[] }>({ queryKey: ["parent-leaderboard"], queryFn: async () => (await api.get("/api/mobile/parent/leaderboard")).data, enabled: view === "ranks" });
    const current = view === "list" ? list : view === "progress" ? progress : ranks;

    return (
        <Screen back={false} title={t("Children")} onRefresh={() => void current.refetch()} refreshing={current.isRefetching}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("My children")} active={view === "list"} onPress={() => setView("list")} />
                <Pill label={t("Progress")} active={view === "progress"} onPress={() => setView("progress")} />
                <Pill label={t("Rankings")} active={view === "ranks"} onPress={() => setView("ranks")} />
            </ScrollView>

            {current.isLoading ? <Loading /> : view === "list" ? (
                <>
                    {list.data?.children.map((c, i) => (
                        <Card key={c.linkId} index={i} onPress={c.verified ? () => router.push(`/parent/children/${c.id}`) : undefined} style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, !c.verified ? { opacity: 0.75 } : {}]}>
                            <ChildAvatar name={c.name ?? c.email} image={c.image} />
                            <View style={{ flex: 1 }}>
                                <Text style={st.name}>{c.name ?? c.email}</Text>
                                <Text style={st.small}>{c.verified ? [c.gradeLevel ?? c.educationLevel, `⚡ ${c.xp}`, `🔥 ${c.streak}`].filter(Boolean).join(" · ") : t("Waiting for the child to approve")}</Text>
                            </View>
                            {c.verified && <Text style={{ color: C.faint, fontSize: 20 }}>›</Text>}
                        </Card>
                    ))}
                    {!list.data?.children.length && <Text style={st.empty}>{t("No children yet.")}</Text>}
                    <Button label={t("Add a child")} onPress={() => router.push("/parent/add-child")} />
                </>
            ) : view === "progress" ? (
                !progress.data?.children.length ? <Text style={st.empty}>{t("No progress to show yet.")}</Text> : progress.data.children.map((p, i) => (
                    <Card key={p.child.id} index={i}>
                        <View style={[st.row, { justifyContent: "space-between" }]}>
                            <Text style={[st.name, { flex: 1 }]}>{p.child.name}</Text>
                            <Text style={{ fontSize: 18, fontFamily: F.heading, color: color(p.avg) }}>{p.avg}%</Text>
                        </View>
                        <Text style={st.small}>
                            {t("{n} this week", { n: p.thisWeek })} · {t("{n} last week", { n: p.lastWeek })} · {t("Pass rate")} {p.passRate}% · {t("about {n} min a quiz", { n: p.avgMinutes })}
                        </Text>
                        {p.trend !== null && <Text style={{ fontWeight: "700", color: p.trend >= 0 ? C.good : C.bad }}>{p.trend >= 0 ? t("▲ up {n}", { n: p.trend }) : t("▼ down {n}", { n: -p.trend })}</Text>}
                        {p.subjects.map((s) => (
                            <View key={s.name} style={{ gap: 4 }}>
                                <View style={[st.row, { justifyContent: "space-between" }]}>
                                    <Text style={{ color: C.text }}>{s.name}</Text>
                                    <Text style={st.small}>{s.avg}% · {t("{n} quizzes", { n: s.attempts })}</Text>
                                </View>
                                <View style={{ height: 6, backgroundColor: C.lineSoft, borderRadius: 999 }}>
                                    <View style={{ width: `${s.avg}%`, height: 6, backgroundColor: color(s.avg), borderRadius: 999 }} />
                                </View>
                            </View>
                        ))}
                    </Card>
                ))
            ) : (
                !ranks.data?.children.length ? <Text style={st.empty}>{t("No rankings yet.")}</Text> : ranks.data.children.map((r, i) => (
                    <Card key={r.id} index={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <ChildAvatar name={r.name} />
                        <View style={{ flex: 1 }}>
                            <Text style={st.name}>{r.name}</Text>
                            <Text style={st.small}>{t("#{rank} of {total} students", { rank: r.globalRank, total: r.totalStudents })}{r.gradeRank && r.gradeLevel ? ` · ${t("#{rank} in {grade}", { rank: r.gradeRank, grade: r.gradeLevel })}` : ""}</Text>
                        </View>
                        <Text style={{ fontFamily: F.heading, color: C.navy }}>⚡ {r.xp}</Text>
                    </Card>
                ))
            )}
        </Screen>
    );
}
