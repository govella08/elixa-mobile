import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Card, ErrorText, Field, Pill, Screen, st } from "@/components/ui";
import { emptyChoice, LevelPicker, useLevelReady, type LevelChoice } from "@/components/LevelPicker";
import { api, errorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

const ERRORS: Record<string, string> = {
    notAllowed: "Only parent accounts can do this.",
    badName: "Enter the child's name (at least 2 letters).",
    limited: "Too many tries. Please wait a while.",
    notFound: "That code and PIN don't match a student. Check the card and try again.",
};

/** Three ways to add a child: make them an account, use their login card, or ask by email. */
export default function AddChild() {
    const t = useT();
    const qc = useQueryClient();
    const [way, setWay] = useState<"create" | "card" | "email">("create");
    const [name, setName] = useState("");
    const [level, setLevel] = useState<LevelChoice>(emptyChoice);
    const levelReady = useLevelReady(level);
    const [code, setCode] = useState("");
    const [pin, setPin] = useState("");
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);

    const refresh = () => {
        void qc.invalidateQueries({ queryKey: ["parent-dashboard"] });
        void qc.invalidateQueries({ queryKey: ["parent-children"] });
    };

    async function submit() {
        setBusy(true);
        setError(null);
        try {
            if (way === "create") {
                const res = await api.post("/api/mobile/parent/children/create", { name: name.trim(), educationLevelId: level.levelId, gradeLevelId: level.gradeId }, { validateStatus: () => true });
                if (!res.data.ok) return setError(t(ERRORS[res.data.error] ?? "Something went wrong"));
                refresh();
                router.replace(`/parent/card/${res.data.childId}`);
            } else if (way === "card") {
                const res = await api.post("/api/mobile/parent/children/link-card", { studentCode: code.trim().toUpperCase(), pin: pin.trim() }, { validateStatus: () => true });
                if (!res.data.ok) return setError(t(ERRORS[res.data.error] ?? "Something went wrong"));
                refresh();
                setDone(t("{name} is now linked to your account.", { name: res.data.childName }));
            } else {
                const res = await api.post("/api/mobile/parent/children/add", { email: email.trim() });
                refresh();
                setDone(t(res.data.message));
            }
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    if (done) return (
        <Screen title={t("Done!")}>
            <Text style={{ color: C.muted, lineHeight: 21 }}>{done}</Text>
            <Button label={t("Back to my children")} onPress={() => router.back()} />
        </Screen>
    );

    const ready = way === "create" ? name.trim().length >= 2 && levelReady : way === "card" ? code.trim().length >= 4 && pin.trim().length === 4 : email.includes("@");
    return (
        <Screen title={t("Add a child")}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pill label={t("New account")} active={way === "create"} onPress={() => { setWay("create"); setError(null); }} />
                <Pill label={t("Login card")} active={way === "card"} onPress={() => { setWay("card"); setError(null); }} />
                <Pill label={t("By email")} active={way === "email"} onPress={() => { setWay("email"); setError(null); }} />
            </ScrollView>

            {way === "create" && (
                <>
                    <Card style={{ backgroundColor: C.indigoSoft, borderColor: "transparent" }}>
                        <Text style={{ color: C.navy, lineHeight: 20 }}>{t("For a child without an account. They get a login card (code + PIN) — no email or phone needed.")}</Text>
                    </Card>
                    <Field label={t("Child's name")} value={name} onChangeText={setName} autoCapitalize="words" />
                    <LevelPicker value={level} onChange={setLevel} />
                </>
            )}
            {way === "card" && (
                <>
                    <Card style={{ backgroundColor: C.indigoSoft, borderColor: "transparent" }}>
                        <Text style={{ color: C.navy, lineHeight: 20 }}>{t("Your child already has an Elixa login card (from you or their school). Type the code and PIN on it.")}</Text>
                    </Card>
                    <Field label={t("Student code")} value={code} onChangeText={(v) => setCode(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} />
                    <Field label={t("PIN")} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} />
                </>
            )}
            {way === "email" && (
                <>
                    <Card style={{ backgroundColor: C.indigoSoft, borderColor: "transparent" }}>
                        <Text style={{ color: C.navy, lineHeight: 20 }}>{t("Your child signs in with an email. We'll send them a request; you're linked once they approve it in their app.")}</Text>
                    </Card>
                    <Field label={t("Child's email")} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
                </>
            )}
            {error && <ErrorText>{error}</ErrorText>}
            <Button label={way === "create" ? t("Create account") : way === "card" ? t("Link child") : t("Send request")} busy={busy} disabled={!ready} onPress={submit} />
            <Text style={st.small}>{t("Only add children you are the parent or guardian of.")}</Text>
        </Screen>
    );
}
