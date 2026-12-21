import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn } from "react-native-reanimated";
import { Button, Card, ErrorText, Field, Loading, Pill, Screen, st } from "@/components/ui";
import { api, errorCode } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { PHONE_ERRORS } from "@/lib/phoneErrors";
import { C } from "@/lib/theme";

const ERRORS: Record<string, string> = {
    ...PHONE_ERRORS,
    badSchool: "Enter the school's full name.",
    badRegion: "Choose a region.",
    badDistrict: "Choose a district.",
    badNecta: "That doesn't look like a NECTA centre number (e.g. S0123).",
    nectaTaken: "A school with this NECTA number is already on Elixa. Contact us if it's yours.",
};
const TYPES = [["PRIMARY", "Pre & Primary"], ["SECONDARY", "Secondary"], ["BOTH", "Both"]] as const;

/** A head teacher registers their school: details, then the SMS code. 30 days of full access while Elixa verifies it. */
export default function SchoolRegister() {
    const t = useT();
    const [schoolName, setSchoolName] = useState("");
    const [type, setType] = useState<"PRIMARY" | "SECONDARY" | "BOTH">("SECONDARY");
    const [region, setRegion] = useState("");
    const [district, setDistrict] = useState("");
    const [nectaNumber, setNecta] = useState("");
    const [adminName, setAdminName] = useState("");
    const [phone, setPhone] = useState("");
    const [code, setCode] = useState("");
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const signInWithToken = useAuthStore((s) => s.signInWithToken);
    const { data, isLoading } = useQuery<{ districts: Record<string, string[]> }>({ queryKey: ["tz-districts"], queryFn: async () => (await api.get("/api/mobile/auth/school-register")).data });

    const body = { schoolName: schoolName.trim(), type, region, district, nectaNumber: nectaNumber.trim(), adminName: adminName.trim(), phone: phone.replace(/\s/g, "") };

    async function post(action: "send" | "verify") {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/auth/school-register", { ...body, action, ...(action === "verify" && { code }) });
            if (action === "send") setSent(true);
            else {
                await signInWithToken(res.data.token);
                router.replace("/");
            }
        } catch (e) {
            setError(t(ERRORS[errorCode(e) ?? "failed"] ?? ERRORS.failed));
        } finally {
            setBusy(false);
        }
    }

    if (sent) {
        return (
            <Screen dark title={t("Register your school")}>
                <Text style={st.small}>{t("We've sent a 6-digit code to {phone}.", { phone })}</Text>
                <Field label={t("Code from SMS")} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" autoFocus style={{ fontSize: 26, letterSpacing: 10, textAlign: "center", fontWeight: "800" }} />
                <ErrorText>{error}</ErrorText>
                <Button label={t("Register school")} busy={busy} disabled={code.length !== 6} onPress={() => post("verify")} />
                <Text onPress={() => setSent(false)} style={{ color: C.amber, fontWeight: "700", textAlign: "center" }}>{t("← Change details")}</Text>
            </Screen>
        );
    }

    const regions = Object.keys(data?.districts ?? {});
    return (
        <Screen dark title={t("Register your school")}>
            <Text style={st.small}>{t("Start free today. Elixa verifies every school, and you can use it while we do.")}</Text>
            <Field label={t("School name")} value={schoolName} onChangeText={setSchoolName} placeholder={t("e.g. Azania Secondary School")} />
            <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("Level")}</Text>
            <View style={[st.row, { flexWrap: "wrap" }]}>
                {TYPES.map(([v, label]) => <Pill key={v} label={t(label)} active={type === v} onPress={() => setType(v)} />)}
            </View>
            <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("Region")}</Text>
            {isLoading ? <Loading /> : (
                <View style={[st.row, { flexWrap: "wrap" }]}>
                    {regions.map((r) => <Pill key={r} label={r} active={region === r} onPress={() => { setRegion(r); setDistrict(""); }} />)}
                </View>
            )}
            {region ? (
                <Animated.View entering={FadeIn} style={{ gap: 8 }}>
                    <Text style={[st.label, { color: C.faint, fontWeight: "500" }]}>{t("District")}</Text>
                    <View style={[st.row, { flexWrap: "wrap" }]}>
                        {(data?.districts[region] ?? []).map((d) => <Pill key={d} label={d} active={district === d} onPress={() => setDistrict(d)} />)}
                    </View>
                </Animated.View>
            ) : null}
            <Field label={`${t("NECTA centre number")} (${t("optional")})`} value={nectaNumber} onChangeText={(v) => setNecta(v.toUpperCase())} placeholder="S0123" autoCapitalize="characters" />
            <Text style={st.small}>{t("Helps us verify your school faster.")}</Text>
            <Field label={t("Your name (head teacher or school leader)")} value={adminName} onChangeText={setAdminName} />
            <Field label={t("Your phone — you'll sign in with it")} value={phone} onChangeText={setPhone} placeholder={t("712 345 678")} keyboardType="phone-pad" />
            <Card style={{ backgroundColor: C.amberSoft, borderColor: "#FDE68A" }}>
                <Text style={{ color: C.navy }}>{t("You get 30 days of full access, free, to try everything with your teachers and pupils.")}</Text>
            </Card>
            <ErrorText>{error}</ErrorText>
            <Button label={t("Send code")} busy={busy} disabled={!schoolName.trim() || !region || !district || adminName.trim().length < 2 || phone.replace(/\D/g, "").length < 9} onPress={() => post("send")} />
        </Screen>
    );
}
