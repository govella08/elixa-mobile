import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { Button, ErrorText, Field, Pill, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

const CATEGORIES = [
    { value: "BUG", label: "Something is broken" },
    { value: "SUGGESTION", label: "Idea" },
    { value: "CONTENT", label: "Quiz or notes content" },
    { value: "OTHER", label: "Other" },
] as const;

export default function Feedback() {
    const t = useT();
    const [category, setCategory] = useState<string>("SUGGESTION");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    async function send() {
        setBusy(true);
        setError(null);
        try {
            await api.post("/api/mobile/feedback", { category, message, page: "mobile" });
            setDone(true);
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    if (done) return (
        <Screen title={t("Thank you!")}>
            <Text style={{ color: C.muted }}>{t("We read every message. It helps us make Elixa better.")}</Text>
            <Button label={t("Done")} onPress={() => router.back()} />
        </Screen>
    );
    return (
        <Screen title={t("Send feedback")}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {CATEGORIES.map((c) => <Pill key={c.value} label={t(c.label)} active={category === c.value} onPress={() => setCategory(c.value)} />)}
            </ScrollView>
            <Field label={t("Your message")} value={message} onChangeText={setMessage} multiline maxLength={2000} style={{ minHeight: 140, textAlignVertical: "top" }} placeholder={t("Tell us what happened or what you would like")} />
            {error && <ErrorText>{error}</ErrorText>}
            <Text style={st.small}>{t("Signed in messages include your name so we can reply.")}</Text>
            <Button label={t("Send")} busy={busy} disabled={message.trim().length < 5} onPress={send} />
        </Screen>
    );
}
