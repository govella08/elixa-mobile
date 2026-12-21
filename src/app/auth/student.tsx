import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { Button, Card, ErrorText, Field, Loading, Screen, st } from "@/components/ui";
import PinPad from "@/components/PinPad";
import { api, errorCode } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { AuthHeader } from "@/components/AuthHeader";
import { C } from "@/lib/theme";

type Step =
    | { kind: "choose" }
    | { kind: "classCode" }
    | { kind: "pickName"; code: string }
    | { kind: "pin"; code: string; userId: string; label: string }
    | { kind: "myCode" };

/** Students choose how to enter: class code (then tap name and PIN), the code and PIN on their card, or email. */
export default function StudentEntry() {
    const t = useT();
    const [step, setStep] = useState<Step>({ kind: "choose" });
    const [code, setCode] = useState("");
    const [studentCode, setStudentCode] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const signInWithToken = useAuthStore((s) => s.signInWithToken);

    async function signIn(body: Record<string, string>) {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/student", body);
            await signInWithToken(res.data.token);
            router.replace("/");
        } catch (e) {
            setError(errorCode(e) === "wrongPin" ? t("The code or PIN isn't right. Check your card and try again.") : t("Something went wrong. Please try again."));
        } finally {
            setBusy(false);
        }
    }

    if (step.kind === "pickName") return <PickName code={step.code} onBack={() => setStep({ kind: "classCode" })} onPick={(p) => setStep({ kind: "pin", code: step.code, userId: p.id, label: p.label })} />;

    if (step.kind === "pin") {
        return (
            <Screen dark title={t("Hi {name}!", { name: step.label })}>
                <Text style={st.small}>{t("Enter your 4-digit PIN")}</Text>
                <PinPad busy={busy} error={error} onDone={(pin) => signIn({ classCode: step.code, userId: step.userId, pin })} />
                <Button variant="quiet" label={t("That's not me")} onPress={() => { setError(null); setStep({ kind: "pickName", code: step.code }); }} />
            </Screen>
        );
    }

    if (step.kind === "classCode") {
        return (
            <Screen dark title={t("Enter class code")}>
                <Text style={st.small}>{t("Type the code your teacher gave your class")}</Text>
                <Field value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder={t("e.g. AB12CD")} autoCapitalize="characters" autoCorrect={false} maxLength={12} style={{ fontSize: 22, letterSpacing: 4, textAlign: "center", fontWeight: "800" }} />
                <Button label={t("Continue")} disabled={code.trim().length < 4} onPress={() => setStep({ kind: "pickName", code: code.trim() })} />
            </Screen>
        );
    }

    if (step.kind === "myCode") {
        return (
            <Screen dark title={t("My Elixa code")}>
                <Text style={st.small}>{t("The code and PIN on your login card")}</Text>
                <Field value={studentCode} onChangeText={(v) => setStudentCode(v.toUpperCase())} placeholder={t("Elixa code")} autoCapitalize="characters" autoCorrect={false} maxLength={16} style={{ fontSize: 20, letterSpacing: 3, textAlign: "center", fontWeight: "800" }} />
                {studentCode.trim().length >= 4 && (
                    <Animated.View entering={FadeIn}>
                        <Text style={[st.small, { textAlign: "center", marginTop: 8 }]}>{t("Enter your 4-digit PIN")}</Text>
                        <PinPad busy={busy} error={error} onDone={(pin) => signIn({ studentCode: studentCode.trim(), pin })} />
                    </Animated.View>
                )}
            </Screen>
        );
    }

    const options = [
        { emoji: "🔢", title: t("Enter class code"), hint: t("Type the code your teacher gave your class"), go: () => setStep({ kind: "classCode" }) },
        { emoji: "🪪", title: t("My Elixa code"), hint: t("The code and PIN on your login card"), go: () => setStep({ kind: "myCode" }) },
        { emoji: "✉️", title: t("Sign in with email"), hint: t("Have an account with email?"), go: () => router.push("/auth/sign-in") },
        { emoji: "✨", title: t("Create a student account"), hint: t("Secondary or college student without a card?"), go: () => router.push("/auth/sign-up") },
    ];
    return (
        <Screen dark>
            <AuthHeader compact />
            <Text style={[st.title, { color: "#fff", textAlign: "center" }]}>{t("Choose how to enter Elixa")}</Text>
            {options.map((o, i) => (
                <Card key={o.title} index={i} onPress={o.go} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                    <Text style={{ fontSize: 28 }}>{o.emoji}</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={st.name}>{o.title}</Text>
                        <Text style={st.small}>{o.hint}</Text>
                    </View>
                    <Text style={{ fontSize: 20, color: C.faint }}>›</Text>
                </Card>
            ))}
        </Screen>
    );
}

/** The class's pupils (first name and initial), to tap your own name. */
function PickName({ code, onBack, onPick }: { code: string; onBack: () => void; onPick: (p: { id: string; label: string }) => void }) {
    const t = useT();
    const { data, isLoading, error } = useQuery<{ className: string; pupils: { id: string; label: string }[] }>({
        queryKey: ["roster", code],
        queryFn: async () => (await api.get(`/api/mobile/classes/${encodeURIComponent(code)}/roster`)).data,
        retry: false,
    });
    return (
        <Screen dark title={data?.className ?? t("Tap your name")}>
            {isLoading ? <Loading /> : error || !data ? (
                <>
                    <ErrorText>{t("We couldn't find a class with code {code}.", { code })}</ErrorText>
                    <Button variant="quiet" label={t("Try another code")} onPress={onBack} />
                </>
            ) : data.pupils.length === 0 ? (
                <Text style={st.empty}>{t("No pupils with login cards yet. Your teacher can add them.")}</Text>
            ) : (
                <>
                    <Text style={st.small}>{t("Tap your name")}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                        {data.pupils.map((p, i) => (
                            <Animated.View key={p.id} entering={FadeInDown.delay(i * 25)} style={{ width: "47%", flexGrow: 1 }}>
                                <Pressable onPress={() => onPick(p)} style={({ pressed }) => [st.card, { alignItems: "center", paddingVertical: 18 }, pressed && { backgroundColor: C.indigoSoft }]}>
                                    <Text style={{ fontSize: 16, fontWeight: "800", color: C.navy }}>{p.label}</Text>
                                </Pressable>
                            </Animated.View>
                        ))}
                    </View>
                </>
            )}
        </Screen>
    );
}
