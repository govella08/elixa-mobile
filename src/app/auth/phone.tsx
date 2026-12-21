import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { Button, Card, ErrorText, Field, Screen, st } from "@/components/ui";
import { api, errorCode } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { AuthHeader } from "@/components/AuthHeader";
import { PHONE_ERRORS } from "@/lib/phoneErrors";
import { C } from "@/lib/theme";

type Role = "PARENT" | "TEACHER" | "SCHOOL_ADMIN";
type School = { id: string; name: string; address: string | null };

const TITLES: Record<Role, { signIn: string; signUp: string }> = {
    PARENT: { signIn: "Welcome back", signUp: "Get started as a parent" },
    TEACHER: { signIn: "Welcome back, teacher", signUp: "Get started as a teacher" },
    SCHOOL_ADMIN: { signIn: "Sign in to your school", signUp: "Sign in to your school" },
};

/** Parents, teachers and school leaders: phone number and a 6-digit SMS code, no password. */
export default function PhoneAuth() {
    const t = useT();
    const params = useLocalSearchParams<{ role?: string; mode?: string }>();
    const role: Role = params.role === "TEACHER" || params.role === "SCHOOL_ADMIN" ? params.role : "PARENT";
    const [mode, setMode] = useState<"signin" | "signup">(params.mode === "signup" && role !== "SCHOOL_ADMIN" ? "signup" : "signin");
    const [name, setName] = useState("");
    const [school, setSchool] = useState<School | null>(null);
    const [phone, setPhone] = useState("");
    const [code, setCode] = useState("");
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [wait, setWait] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const signInWithToken = useAuthStore((s) => s.signInWithToken);

    useEffect(() => {
        if (wait <= 0) return;
        const id = setTimeout(() => setWait((w) => w - 1), 1000);
        return () => clearTimeout(id);
    }, [wait]);

    const details = { mode, role, name: name.trim(), phone: phone.replace(/\s/g, ""), schoolId: school?.id };

    async function send() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/phone/send", details);
            if (!res.data.ok) return setError(t(PHONE_ERRORS[res.data.error] ?? PHONE_ERRORS.failed));
            setSentTo(phone);
            setCode("");
            setWait(30);
        } catch {
            setError(t(PHONE_ERRORS.failed));
        } finally {
            setBusy(false);
        }
    }

    async function verify(value: string) {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/phone/verify", { ...details, code: value });
            await signInWithToken(res.data.token);
            router.replace("/");
        } catch (e) {
            setError(t(PHONE_ERRORS[errorCode(e) ?? "failed"] ?? PHONE_ERRORS.failed));
            setCode("");
        } finally {
            setBusy(false);
        }
    }

    const title = t(mode === "signup" ? TITLES[role].signUp : TITLES[role].signIn);

    if (sentTo) {
        return (
            <Screen dark title={title}>
                <Animated.Text entering={FadeIn} style={st.small}>
                    {mode === "signin" ? t("If {phone} has an Elixa account, we've sent it a 6-digit code.", { phone: sentTo }) : t("We've sent a 6-digit code to {phone}.", { phone: sentTo })}
                </Animated.Text>
                <Field
                    label={t("Code from SMS")}
                    value={code}
                    onChangeText={(v) => {
                        const digits = v.replace(/\D/g, "").slice(0, 6);
                        setCode(digits);
                        if (digits.length === 6) void verify(digits);
                    }}
                    keyboardType="number-pad"
                    autoComplete="sms-otp"
                    textContentType="oneTimeCode"
                    maxLength={6}
                    autoFocus
                    style={{ fontSize: 26, letterSpacing: 10, textAlign: "center", fontWeight: "800" }}
                />
                <ErrorText>{error}</ErrorText>
                <Button label={t("Continue")} busy={busy} disabled={code.length !== 6} onPress={() => verify(code)} />
                <View style={[st.row, { justifyContent: "space-between", marginTop: 6 }]}>
                    <Text onPress={() => { setSentTo(null); setError(null); }} style={{ color: C.amber, fontWeight: "700" }}>{t("← Change number")}</Text>
                    {wait > 0 ? <Text style={st.small}>{t("Resend in {s}s", { s: wait })}</Text> : <Text onPress={send} style={{ color: C.amber, fontWeight: "700" }}>{t("Resend code")}</Text>}
                </View>
            </Screen>
        );
    }

    return (
        <Screen dark>
            <AuthHeader compact />
            <Text style={[st.title, { color: "#fff", textAlign: "center" }]}>{title}</Text>
            <Text style={st.small}>{mode === "signup" ? t("Create your free account with your phone number.") : t("Sign in with the phone number you registered.")}</Text>
            {mode === "signup" && <Field label={t("Full name")} value={name} onChangeText={setName} autoComplete="name" />}
            {mode === "signup" && role === "TEACHER" && <SchoolPicker value={school} onChange={setSchool} />}
            <View style={{ gap: 6 }}>
                <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("Phone number")}</Text>
                <View style={[st.row, { gap: 0 }]}>
                    <View style={{ paddingHorizontal: 14, paddingVertical: 14, backgroundColor: C.navySoft, borderTopLeftRadius: 14, borderBottomLeftRadius: 14, borderWidth: 1, borderColor: C.navyLine, borderRightWidth: 0, justifyContent: "center" }}>
                        <Text style={{ fontWeight: "800", color: "#fff" }}>🇹🇿 +255</Text>
                    </View>
                    <Field value={phone} onChangeText={setPhone} placeholder={t("712 345 678")} keyboardType="phone-pad" autoComplete="tel" maxLength={13} containerStyle={{ flex: 1 }} style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} />
                </View>
            </View>
            <Text style={st.small}>{t("We'll text you a code to confirm your number. No password needed.")}</Text>
            <ErrorText>{error}</ErrorText>
            <Button label={t("Send code")} busy={busy} disabled={phone.replace(/\D/g, "").length < 9 || (mode === "signup" && (name.trim().length < 2 || (role === "TEACHER" && !school)))} onPress={send} />

            <View style={{ alignItems: "center", gap: 6, marginTop: 10 }}>
                {role === "SCHOOL_ADMIN" ? (
                    <>
                        <Text style={st.small}>{t("Is your school new to Elixa?")}</Text>
                        <Text onPress={() => router.push("/auth/school-register")} style={{ color: C.amber, fontWeight: "800" }}>{t("Register your school")}</Text>
                    </>
                ) : mode === "signin" ? (
                    <>
                        <Text style={st.small}>{t("New to Elixa?")}</Text>
                        <Text onPress={() => { setMode("signup"); setError(null); }} style={{ color: C.amber, fontWeight: "800" }}>{t("Create an account")}</Text>
                    </>
                ) : (
                    <>
                        <Text style={st.small}>{t("Already have an account?")}</Text>
                        <Text onPress={() => { setMode("signin"); setError(null); }} style={{ color: C.amber, fontWeight: "800" }}>{t("Sign in")}</Text>
                    </>
                )}
                <Text onPress={() => router.push("/auth/sign-in")} style={{ color: C.faint, fontSize: 13, marginTop: 8 }}>{t("Use email and password instead")}</Text>
            </View>
        </Screen>
    );
}

/** Teachers find their (verified) school by name. */
function SchoolPicker({ value, onChange }: { value: School | null; onChange: (s: School | null) => void }) {
    const t = useT();
    const [q, setQ] = useState("");
    const { data, isFetching } = useQuery<{ schools: School[] }>({
        queryKey: ["school-search", q],
        queryFn: async () => (await api.get("/api/schools/search", { params: { q } })).data,
        enabled: q.trim().length >= 2 && !value,
    });
    if (value) {
        return (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.indigoSoft }}>
                <Text style={{ fontSize: 22 }}>🏫</Text>
                <View style={{ flex: 1 }}>
                    <Text style={st.name}>{value.name}</Text>
                    {value.address ? <Text style={st.small}>{value.address}</Text> : null}
                </View>
                <Text onPress={() => onChange(null)} style={{ color: C.amber, fontWeight: "700" }}>{t("Change")}</Text>
            </Card>
        );
    }
    return (
        <View style={{ gap: 8 }}>
            <Field label={t("Find your school")} value={q} onChangeText={setQ} placeholder={t("Type at least 2 letters")} />
            {q.trim().length >= 2 && !isFetching && (data?.schools.length ?? 0) === 0 && <Text style={st.small}>{t("No approved school matches. Ask your school to register on Elixa.")}</Text>}
            {data?.schools.map((s, i) => (
                <Animated.View key={s.id} entering={FadeInDown.delay(i * 40)}>
                    <Pressable onPress={() => onChange(s)} style={({ pressed }) => [st.card, pressed && { backgroundColor: C.indigoSoft }]}>
                        <Text style={st.name}>{s.name}</Text>
                        {s.address ? <Text style={st.small}>{s.address}</Text> : null}
                    </Pressable>
                </Animated.View>
            ))}
        </View>
    );
}
