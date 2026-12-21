import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { Button, ErrorText, Field, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { AuthHeader } from "@/components/AuthHeader";
import { C } from "@/lib/theme";

/** Email and password sign-in (students with an email account, and older accounts). */
export default function SignIn() {
    const t = useT();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const signInWithToken = useAuthStore((s) => s.signInWithToken);

    async function submit() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/sign-in", { email: email.trim(), password });
            await signInWithToken(res.data.token);
            router.replace("/");
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong. Please try again.")));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen dark>
            <AuthHeader compact />
            <Text style={[st.title, { color: "#fff", textAlign: "center" }]}>{t("Welcome back")}</Text>
            <Text style={st.small}>{t("Sign in to continue learning.")}</Text>
            <Field label={t("Email address")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
            <Field label={t("Password")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" />
            <ErrorText>{error}</ErrorText>
            <Button label={t("Sign in")} busy={busy} disabled={!email.trim() || !password} onPress={submit} />
            <Text onPress={() => router.push("/auth/forgot-password")} style={{ color: C.amber, fontWeight: "700", textAlign: "center", marginTop: 6 }}>{t("Forgot password?")}</Text>
            <Text onPress={() => router.push("/auth/sign-up")} style={{ color: C.amber, fontWeight: "700", textAlign: "center" }}>{t("Create a student account")}</Text>
        </Screen>
    );
}
