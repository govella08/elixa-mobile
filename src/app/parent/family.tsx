import { useState } from "react";
import { Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, ErrorText, Field, Loading, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

/** Share the children with the other parent: invite them by SMS, or join with the code you got. */
export default function Family() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const qc = useQueryClient();
    const { data, isLoading } = useQuery<{ coParents: string[] }>({ queryKey: ["family"], queryFn: async () => (await api.get("/api/mobile/parent/family")).data });
    const [phone, setPhone] = useState("");
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState<"invite" | "join" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);

    async function send(action: "invite" | "join") {
        setBusy(action);
        setError(null);
        setNote(null);
        try {
            await api.post("/api/mobile/parent/family", action === "invite" ? { action, phone: `+255${phone.replace(/\D/g, "").replace(/^0/, "")}`, locale } : { action, code: code.trim() });
            if (action === "invite") { setNote(t("Invitation sent by SMS.")); setPhone(""); }
            else { setNote(t("You've joined the family. Your children are now shared.")); setCode(""); }
            void qc.invalidateQueries({ queryKey: ["family"] });
            void qc.invalidateQueries({ queryKey: ["parent-dashboard"] });
            void qc.invalidateQueries({ queryKey: ["parent-children"] });
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(null);
        }
    }

    return (
        <Screen title={t("Family")}>
            <Text style={{ color: C.muted, lineHeight: 21 }}>{t("Both parents can follow the same children. Each signs in with their own phone.")}</Text>
            {isLoading ? <Loading /> : !!data?.coParents.length && (
                <Card>
                    <Text style={st.label}>{t("Shared with")}</Text>
                    {data.coParents.map((n) => <Text key={n} style={st.name}>👤 {n}</Text>)}
                </Card>
            )}
            <Text style={st.section}>{t("Invite the other parent")}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={[st.input, { justifyContent: "center" }]}><Text style={{ fontWeight: "700", color: C.navy }}>🇹🇿 +255</Text></View>
                <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="7XX XXX XXX" containerStyle={{ flex: 1 }} />
            </View>
            <Button label={t("Send invitation")} busy={busy === "invite"} disabled={phone.replace(/\D/g, "").length < 9} onPress={() => send("invite")} />
            <Text style={st.section}>{t("Got an invitation code?")}</Text>
            <Field value={code} onChangeText={setCode} placeholder={t("Invitation code")} autoCapitalize="characters" autoCorrect={false} />
            <Button label={t("Join family")} variant="quiet" busy={busy === "join"} disabled={code.trim().length < 4} onPress={() => send("join")} />
            {error && <ErrorText>{error}</ErrorText>}
            {note && <Text style={{ color: C.good, fontWeight: "700" }}>✓ {note}</Text>}
        </Screen>
    );
}
