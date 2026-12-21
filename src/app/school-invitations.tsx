import { useState } from "react";
import { Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Empty, ErrorText, Loading, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";

type Invitation = { id: string; school: string; address: string | null; forChild: string | null };

/** Schools that invited this person (or their child) to join; accept or decline. */
export default function SchoolInvitations() {
    const t = useT();
    const qc = useQueryClient();
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const { data, isLoading, refetch, isRefetching } = useQuery<{ invitations: Invitation[] }>({ queryKey: ["school-invitations"], queryFn: async () => (await api.get("/api/mobile/school-invitations")).data });

    async function answer(id: string, accept: boolean) {
        setBusy(id + accept);
        setError(null);
        try {
            await api.post("/api/mobile/school-invitations", { id, accept });
            void qc.invalidateQueries({ queryKey: ["school-invitations"] });
            void useAuthStore.getState().loadUser();
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(null);
        }
    }

    return (
        <Screen title={t("School invitations")} onRefresh={() => void refetch()} refreshing={isRefetching}>
            {error && <ErrorText>{error}</ErrorText>}
            {isLoading ? <Loading /> : !data?.invitations.length ? <Empty emoji="🏫" title={t("No invitations")} text={t("When a school invites you, it shows here.")} /> : data.invitations.map((inv, i) => (
                <Card key={inv.id} index={i}>
                    <Text style={st.name}>🏫 {inv.school}</Text>
                    {inv.address ? <Text style={st.small}>{inv.address}</Text> : null}
                    {inv.forChild ? <Text style={st.small}>{t("For {name}", { name: inv.forChild })}</Text> : null}
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button label={t("Accept")} busy={busy === inv.id + "true"} onPress={() => answer(inv.id, true)} style={{ flex: 1 }} />
                        <Button label={t("Decline")} variant="quiet" busy={busy === inv.id + "false"} onPress={() => answer(inv.id, false)} style={{ flex: 1 }} />
                    </View>
                </Card>
            ))}
        </Screen>
    );
}
