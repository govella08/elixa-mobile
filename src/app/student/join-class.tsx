import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { Button, ErrorText, Field, Screen } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

const RESULTS: Record<string, string> = {
    "not-found": "No class has that code. Check it with your teacher.",
    paused: "This class is not taking new students right now.",
    "already-joined": "You are already in this class.",
    "too-many": "Too many tries. Please wait a little and try again.",
};

/** Join a teacher's class with the code they give out. */
export default function JoinClass() {
    const t = useT();
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [joined, setJoined] = useState(false);

    async function join() {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post("/api/mobile/student/join-class", { code: code.trim().toUpperCase() }, { validateStatus: () => true });
            const result: string = res.data?.result ?? "";
            if (result === "success") setJoined(true);
            else setError(t(RESULTS[result] ?? "Something went wrong"));
        } finally {
            setBusy(false);
        }
    }

    if (joined) return (
        <Screen title={t("You joined the class! 🎉")}>
            <Text style={{ color: C.muted }}>{t("Quizzes your teacher sets will show in Assignments.")}</Text>
            <Button label={t("See assignments")} onPress={() => router.replace("/student/assignments")} />
        </Screen>
    );
    return (
        <Screen title={t("Join a class")}>
            <Text style={{ color: C.muted }}>{t("Type the class code your teacher gave you.")}</Text>
            <Field value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="ABC123" autoCapitalize="characters" autoCorrect={false} maxLength={12} style={{ fontSize: 22, letterSpacing: 4, textAlign: "center", fontWeight: "800" }} />
            {error && <ErrorText>{error}</ErrorText>}
            <Button label={t("Join class")} busy={busy} disabled={code.trim().length < 4} onPress={join} />
        </Screen>
    );
}
