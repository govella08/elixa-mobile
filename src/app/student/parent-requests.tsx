import { useState } from "react";
import { Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type Request = { id: string; createdAt: string; parent: { name: string | null; email: string | null } };

/** Parents who asked to follow this student's progress. Approve only people you know. */
export default function ParentRequests() {
    const t = useT();
    const qc = useQueryClient();
    const [busy, setBusy] = useState<string | null>(null);
    const { data, isLoading, refetch, isRefetching } = useQuery<Request[]>({ queryKey: ["parent-requests"], queryFn: async () => (await api.get("/api/mobile/student/parent-requests")).data });

    async function respond(id: string, action: "APPROVE" | "REJECT") {
        setBusy(id + action);
        try {
            await api.post("/api/mobile/student/parent-requests", { parentChildId: id, action });
            void qc.invalidateQueries({ queryKey: ["parent-requests"] });
        } finally {
            setBusy(null);
        }
    }

    return (
        <Screen title={t("Parent requests")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            <Text style={{ color: C.muted }}>{t("A parent or guardian who is linked can see your scores and progress. Only approve people you know.")}</Text>
            {isLoading ? <Loading /> : !data?.length ? <Text style={st.empty}>{t("No requests right now.")}</Text> : data.map((r, i) => (
                <Card key={r.id} index={i}>
                    <Text style={st.name}>{r.parent.name ?? t("A parent")}</Text>
                    {r.parent.email ? <Text style={st.small}>{r.parent.email}</Text> : null}
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button label={t("Approve")} busy={busy === r.id + "APPROVE"} onPress={() => respond(r.id, "APPROVE")} style={{ flex: 1 }} />
                        <Button label={t("Decline")} variant="quiet" busy={busy === r.id + "REJECT"} onPress={() => respond(r.id, "REJECT")} style={{ flex: 1 }} />
                    </View>
                </Card>
            ))}
        </Screen>
    );
}
