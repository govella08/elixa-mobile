import { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, ErrorText, Field, st } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useLocaleStore, useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Check = { method: "password" | "pin" | "sms" | null; blocker: string | null; blockerMessage: string | null };

/**
 * The bottom of every profile: a Sign out card, then the DANGER ZONE card.
 * Deleting asks "Are you sure?", then for proof it's them — password, login-card PIN, or an SMS code.
 */
export function AccountSection() {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const signOut = useAuthStore((s) => s.signOut);
    const { data: check, isError, refetch, isFetching } = useQuery<Check>({ queryKey: ["delete-check"], queryFn: async () => (await api.get("/api/mobile/profile/delete")).data, retry: 1 });
    const [proving, setProving] = useState(false);
    const [secret, setSecret] = useState("");
    const [codeSent, setCodeSent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const method = check?.method ?? "password";

    function confirmSignOut() {
        Alert.alert(t("Sign out?"), t("You can sign in again any time."), [
            { text: t("Cancel"), style: "cancel" },
            { text: t("Sign out"), onPress: async () => { await signOut(); router.replace("/"); } },
        ]);
    }

    function askSure() {
        Alert.alert(t("Delete your account?"), t("Everything listed in the danger zone will be erased for good. Are you sure?"), [
            { text: t("Cancel"), style: "cancel" },
            { text: t("Yes, continue"), style: "destructive", onPress: () => { setSecret(""); setError(null); setCodeSent(false); setProving(true); } },
        ]);
    }

    async function sendCode() {
        setBusy(true);
        setError(null);
        try {
            await api.post("/api/mobile/profile/delete", { locale });
            setCodeSent(true);
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    async function deleteNow() {
        setBusy(true);
        setError(null);
        try {
            await api.delete("/api/mobile/profile/delete", { data: { secret: secret.trim() } });
            setProving(false);
            await signOut();
            router.replace("/");
        } catch (e) {
            setError(t(errorMessage(e, "Something went wrong")));
        } finally {
            setBusy(false);
        }
    }

    const warnings = [
        t("Your profile, quiz attempts, scores, XP, streak and badges are erased."),
        t("Quizzes and notes you made stay for learners, without your name."),
        t("You are removed from your classes, school and family. Children's own accounts stay."),
        t("Any paid plan time left is lost. This cannot be undone."),
    ];

    return (
        <>
            <Card>
                <Text style={st.name}>{t("Sign out")}</Text>
                <Text style={st.small}>{t("Sign out of Elixa on this phone. Your progress is saved.")}</Text>
                <Button label={t("Sign out")} variant="quiet" onPress={confirmSignOut} />
            </Card>

            <Card style={{ borderColor: "#FECACA", borderWidth: 2 }}>
                <Text style={{ fontFamily: F.heading, letterSpacing: 1, color: C.bad }}>⚠️ {t("DANGER ZONE")}</Text>
                <View style={{ backgroundColor: C.badSoft, borderRadius: 12, padding: 12, gap: 6 }}>
                    <Text style={{ fontWeight: "800", color: "#991B1B" }}>{t("Deleting your account is permanent:")}</Text>
                    {warnings.map((w) => <Text key={w} style={{ color: "#991B1B", lineHeight: 20 }}>• {w}</Text>)}
                </View>
                {check?.blockerMessage ? <Text style={{ color: C.warn, fontWeight: "700" }}>{t(check.blockerMessage)}</Text> : null}
                {isError && (
                    <Text style={{ color: C.warn, fontWeight: "600" }}>
                        {t("We couldn't check your account right now.")}{" "}
                        <Text onPress={() => void refetch()} style={{ color: C.indigo, textDecorationLine: "underline" }}>{isFetching ? "…" : t("Try again")}</Text>
                    </Text>
                )}
                <Button label={t("Delete my account")} variant="danger" disabled={!check || !!check.blocker || !check.method} onPress={askSure} />
            </Card>

            <Modal visible={proving} animationType="slide" transparent onRequestClose={() => setProving(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" }}>
                    <SafeAreaView edges={["bottom"]} style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 }}>
                        <Text style={st.title}>{t("Confirm it's you")}</Text>
                        <Text style={{ color: C.muted, lineHeight: 20 }}>
                            {method === "password" ? t("Type your password to delete your account.") : method === "pin" ? t("Type your 4-digit PIN to delete your account.") : t("We'll text a code to your phone. Type it to delete your account.")}
                        </Text>
                        {method === "sms" && !codeSent ? (
                            <Button label={t("Send me a code")} busy={busy} onPress={sendCode} />
                        ) : (
                            <Field
                                value={secret}
                                onChangeText={(v) => setSecret(method === "password" ? v : v.replace(/\D/g, ""))}
                                placeholder={method === "password" ? t("Password") : method === "pin" ? t("PIN") : t("6-digit code")}
                                secureTextEntry={method !== "sms"}
                                keyboardType={method === "password" ? "default" : "number-pad"}
                                maxLength={method === "pin" ? 4 : method === "sms" ? 6 : 200}
                                autoCapitalize="none"
                                autoCorrect={false}
                                autoFocus
                                textContentType={method === "sms" ? "oneTimeCode" : "password"}
                            />
                        )}
                        {error && <ErrorText>{error}</ErrorText>}
                        <View style={{ flexDirection: "row", gap: 10 }}>
                            <Button label={t("Cancel")} variant="quiet" onPress={() => setProving(false)} style={{ flex: 1 }} />
                            <Button label={t("Delete forever")} variant="danger" busy={busy && (method !== "sms" || codeSent)} disabled={!secret.trim()} onPress={deleteNow} style={{ flex: 1 }} />
                        </View>
                        {method === "sms" && codeSent && (
                            <Pressable onPress={sendCode} disabled={busy}><Text style={{ color: C.indigo, fontWeight: "700", textAlign: "center" }}>{t("Send a new code")}</Text></Pressable>
                        )}
                    </SafeAreaView>
                </KeyboardAvoidingView>
            </Modal>
        </>
    );
}
