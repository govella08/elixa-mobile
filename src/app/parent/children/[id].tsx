import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, ErrorText, Loading, Screen, st } from "@/components/ui";
import { ChildAvatar } from "@/components/ChildAvatar";
import { HistoryNote } from "@/components/HistoryNote";
import PinPad from "@/components/PinPad";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { phoneLast4, useChildMode } from "@/lib/childMode";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Detail = {
    child: { id: string; name: string | null; image: string | null; xp: number; streak: number; educationLevel: { name: string } | null; gradeLevel: { name: string } | null };
    historyDays: number | null;
    stats: { totalAttempts: number; avgScore: number; passRate: number; passedCount: number; activeThisWeek: boolean };
    attempts: { id: string; quizTitle: string; subject: string; score: number | null; passed: boolean; completedAt: string }[];
    badges: { id: string; icon: string | null; name: string }[];
};

/** One child: numbers, recent quizzes, badges; their login card; and handing the phone over (child mode). */
export default function ChildDetail() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const { id } = useLocalSearchParams<{ id: string }>();
    const parent = useAuthStore((s) => s.user);
    const enter = useChildMode((s) => s.enter);
    const [pinFor, setPinFor] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { data, isLoading, refetch, isRefetching } = useQuery<Detail>({ queryKey: ["parent-child", id], queryFn: async () => (await api.get(`/api/mobile/parent/children/${id}`)).data });

    async function handOver(code?: string) {
        if (!data) return;
        setBusy(true);
        setError(null);
        try {
            await enter(data.child.id, data.child.name ?? "", code);
            setPinFor(false);
            router.replace("/");
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    const c = data.child;
    const hasPhone = !!phoneLast4(parent?.phone);

    return (
        <Screen onRefresh={() => void refetch()} refreshing={isRefetching}>
            <View style={{ alignItems: "center", gap: 6 }}>
                <ChildAvatar name={c.name} image={c.image} size={80} />
                <Text style={st.title}>{c.name}</Text>
                <Text style={st.small}>{[c.educationLevel?.name, c.gradeLevel?.name].filter(Boolean).join(" · ")}</Text>
                <Text style={{ fontSize: 12, fontWeight: "700", color: data.stats.activeThisWeek ? C.good : C.warn }}>
                    {data.stats.activeThisWeek ? t("● Active this week") : t("● No quizzes this week")}
                </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {[
                    { label: t("XP"), value: `⚡ ${c.xp}` },
                    { label: t("Day streak"), value: `🔥 ${c.streak}` },
                    { label: t("Quizzes"), value: String(data.stats.totalAttempts) },
                    { label: t("Average"), value: `${data.stats.avgScore}%` },
                    { label: t("Pass rate"), value: `${data.stats.passRate}%` },
                    { label: t("Passed"), value: String(data.stats.passedCount) },
                ].map((s, i) => (
                    <Card key={s.label} index={i} style={{ width: "30%", flexGrow: 1, alignItems: "center", paddingVertical: 12 }}>
                        <Text style={{ fontSize: 17, fontFamily: F.heading, color: C.navy }}>{s.value}</Text>
                        <Text style={st.small}>{s.label}</Text>
                    </Card>
                ))}
            </View>
            <HistoryNote days={data.historyDays} />

            <View style={{ flexDirection: "row", gap: 10 }}>
                <Button label={t("🪪 Login card")} variant="quiet" onPress={() => router.push(`/parent/card/${c.id}`)} style={{ flex: 1 }} />
                <Button label={t("📱 Hand over")} variant="amber" busy={busy && !pinFor} onPress={() => (hasPhone ? handOver() : setPinFor(true))} style={{ flex: 1 }} />
            </View>
            <Text style={st.small}>{t("\"Hand over\" opens the app as {name} on this phone. To come back, you'll need {code}.", { name: c.name ?? "", code: hasPhone ? t("the last 4 digits of your phone number") : t("a 4-digit PIN you choose now") })}</Text>
            {error && !pinFor && <ErrorText>{error}</ErrorText>}

            {data.badges.length > 0 && (
                <>
                    <Text style={st.section}>{t("Badges")}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {data.badges.map((b) => (
                            <View key={b.id} style={{ backgroundColor: C.amberSoft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 }}>
                                <Text style={{ fontWeight: "700", color: C.navy }}>{b.icon ?? "🏅"} {b.name}</Text>
                            </View>
                        ))}
                    </View>
                </>
            )}

            <Text style={st.section}>{t("Recent quizzes")}</Text>
            {data.attempts.length === 0 ? <Text style={st.empty}>{t("No quizzes yet.")}</Text> : data.attempts.map((a, i) => (
                <Card key={a.id} index={Math.min(i, 8)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name} numberOfLines={1}>{a.quizTitle}</Text>
                        <Text style={st.small}>{a.subject} · {new Date(a.completedAt).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" })}</Text>
                    </View>
                    <Text style={{ fontSize: 17, fontFamily: F.heading, color: a.passed ? C.good : C.bad }}>{a.score ?? 0}%</Text>
                </Card>
            ))}

            <Modal visible={pinFor} animationType="slide" onRequestClose={() => setPinFor(false)}>
                <SafeAreaView style={{ flex: 1, backgroundColor: C.navy, padding: 24, gap: 16 }}>
                    <Pressable onPress={() => setPinFor(false)} hitSlop={10}><Text style={{ color: "#C7D2FE", fontWeight: "700" }}>✕ {t("Cancel")}</Text></Pressable>
                    <View style={{ gap: 6, marginTop: 20 }}>
                        <Text style={{ color: "#fff", fontSize: 22, fontFamily: F.heading }}>{t("Choose a parent PIN")}</Text>
                        <Text style={{ color: "#C7D2FE" }}>{t("Pick 4 digits your child doesn't know. You'll need them to switch back.")}</Text>
                    </View>
                    <PinPad onDone={(pin) => handOver(pin)} busy={busy} error={error} />
                </SafeAreaView>
            </Modal>
        </Screen>
    );
}
