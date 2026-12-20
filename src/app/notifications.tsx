import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Item = { id: string; title: string; message: string; read: boolean; link: string | null; createdAt: string };

/** Links in notifications are website paths; these are the ones the app has its own screen for. */
function appRoute(link: string | null): string | null {
    if (!link) return null;
    const m = link.match(/^\/(quiz\/[^/?#]+|reading\/[^/?#]+)$/);
    if (m) return `/${m[1]}`;
    const r = link.match(/^\/quiz\/attempt\/([^/?#]+)\/results$/);
    if (r) return `/quiz/results/${r[1]}`;
    if (link.startsWith("/dashboard/assignments")) return "/student/assignments";
    if (link.startsWith("/dashboard/report")) return "/student/report";
    if (link.startsWith("/leaderboard")) return "/(tabs)/leaderboard";
    return null;
}

export default function Notifications() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const qc = useQueryClient();
    const { data, isLoading, refetch, isRefetching } = useQuery<{ notifications: Item[]; unreadCount: number }>({ queryKey: ["notifications"], queryFn: async () => (await api.get("/api/mobile/notifications")).data });

    async function markRead(id: string) {
        await api.post("/api/mobile/notifications/read", { id }).catch(() => undefined);
        void qc.invalidateQueries({ queryKey: ["notifications"] });
    }
    async function open(n: Item) {
        if (!n.read) void markRead(n.id);
        const to = appRoute(n.link);
        if (to) router.push(to as never);
    }

    return (
        <Screen title={t("Notifications")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {!!data?.unreadCount && (
                <Pressable onPress={() => markRead("all")} style={{ alignSelf: "flex-end" }}>
                    <Text style={{ color: C.indigo, fontWeight: "700" }}>{t("Mark all as read")}</Text>
                </Pressable>
            )}
            {isLoading ? <Loading /> : !data?.notifications.length ? <Text style={st.empty}>{t("No notifications yet.")}</Text> : data.notifications.map((n, i) => (
                <Card key={n.id} index={Math.min(i, 8)} onPress={() => open(n)} style={n.read ? undefined : { borderColor: C.indigo, backgroundColor: C.indigoSoft }}>
                    <View style={[st.row, { justifyContent: "space-between" }]}>
                        <Text style={[st.name, { flex: 1 }]}>{n.title}</Text>
                        {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.indigo }} />}
                    </View>
                    <Text style={{ color: C.muted }}>{n.message}</Text>
                    <Text style={st.small}>{new Date(n.createdAt).toLocaleString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</Text>
                </Card>
            ))}
        </Screen>
    );
}
