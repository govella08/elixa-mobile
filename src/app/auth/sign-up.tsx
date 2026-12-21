import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn } from "react-native-reanimated";
import { Button, ErrorText, Field, Loading, Pill, Screen, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { AuthHeader } from "@/components/AuthHeader";
import { C } from "@/lib/theme";

type Levels = { levels: { id: string; name: string }[]; grades: { id: string; name: string; educationLevelId: string }[] };

/** A student creates an email account and chooses their level and class. */
export default function SignUp() {
    const t = useT();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [levelId, setLevelId] = useState<string | null>(null);
    const [gradeId, setGradeId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const signInWithToken = useAuthStore((s) => s.signInWithToken);
    const { data, isLoading } = useQuery<Levels>({ queryKey: ["levels-list"], queryFn: async () => (await api.get("/api/mobile/levels")).data });

    const grades = data?.grades.filter((g) => g.educationLevelId === levelId) ?? [];
    const ready = name.trim().length >= 2 && email.includes("@") && password.length >= 6 && !!levelId && (grades.length === 0 || !!gradeId);

    async function submit() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/register", { name: name.trim(), email: email.trim(), password, educationLevelId: levelId, gradeLevelId: gradeId });
            await signInWithToken(res.data.token);
            router.replace("/");
        } catch (e) {
            setError(t(errorMessage(e)));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen dark>
            <AuthHeader compact />
            <Text style={[st.title, { color: "#fff", textAlign: "center" }]}>{t("Create a student account")}</Text>
            <Field label={t("Full name")} value={name} onChangeText={setName} autoComplete="name" />
            <Field label={t("Email address")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            <Field label={t("Password (at least 6 characters)")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />

            <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("Your level")}</Text>
            {isLoading ? <Loading /> : (
                <View style={[st.row, { flexWrap: "wrap" }]}>
                    {data?.levels.map((l) => <Pill key={l.id} label={l.name} active={levelId === l.id} onPress={() => { setLevelId(l.id); setGradeId(null); }} />)}
                </View>
            )}
            {grades.length > 0 && (
                <Animated.View entering={FadeIn} style={{ gap: 8 }}>
                    <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("Your class")}</Text>
                    <View style={[st.row, { flexWrap: "wrap" }]}>
                        {grades.map((g) => <Pill key={g.id} label={g.name} active={gradeId === g.id} onPress={() => setGradeId(g.id)} />)}
                    </View>
                </Animated.View>
            )}

            <ErrorText>{error}</ErrorText>
            <Button label={t("Create my account")} busy={busy} disabled={!ready} onPress={submit} />
        </Screen>
    );
}
