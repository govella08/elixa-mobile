import { useState } from "react";
import { Text } from "react-native";
import { Button, Card, ErrorText, Field, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { AuthHeader } from "@/components/AuthHeader";
import { C } from "@/lib/theme";

/** Sends a password reset link by email. */
export default function ForgotPassword() {
    const t = useT();
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit() {
        setBusy(true);
        setError(null);
        try {
            await api.post("/api/mobile/auth/forgot-password", { email: email.trim() });
            setSent(true);
        } catch (e) {
            setError(t(errorMessage(e)));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen dark>
            <AuthHeader compact />
            <Text style={[st.title, { color: "#fff", textAlign: "center" }]}>{t("Forgot password?")}</Text>
            {sent ? (
                <Card style={{ backgroundColor: C.goodSoft }}>
                    <Text style={{ color: C.good, fontWeight: "700" }}>{t("If an account exists, a reset link has been sent.")}</Text>
                </Card>
            ) : (
                <>
                    <Text style={st.small}>{t("Enter your email and we'll send you a link to set a new password.")}</Text>
                    <Field label={t("Email address")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    <ErrorText>{error}</ErrorText>
                    <Button label={t("Send link")} busy={busy} disabled={!email.includes("@")} onPress={submit} />
                </>
            )}
        </Screen>
    );
}
