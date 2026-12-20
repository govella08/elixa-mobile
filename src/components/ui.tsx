import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { C } from "@/lib/theme";
import { useT } from "@/lib/i18n";

/** Page frame: optional back link and title, scrolls, pull to refresh. */
export function Screen({ title, children, back = true, onRefresh, refreshing = false, dark = false }: {
    title?: string;
    children: React.ReactNode;
    back?: boolean;
    onRefresh?: () => void;
    refreshing?: boolean;
    dark?: boolean;
}) {
    const t = useT();
    return (
        <SafeAreaView style={[st.container, dark && { backgroundColor: C.navy }]} edges={["top", "left", "right"]}>
            <ScrollView
                contentContainerStyle={st.content}
                keyboardShouldPersistTaps="handled"
                refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={dark ? "#fff" : C.navy} /> : undefined}
            >
                {back && (
                    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={10}>
                        <Text style={[st.back, dark && { color: "#C7D2FE" }]}>{t("← Back")}</Text>
                    </Pressable>
                )}
                {title ? <Text style={[st.title, dark && { color: "#fff" }]}>{title}</Text> : null}
                {children}
            </ScrollView>
        </SafeAreaView>
    );
}

/** A card that slides in, one after another when given increasing `index`. */
export function Card({ children, style, index = 0, onPress }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; index?: number; onPress?: () => void }) {
    const body = <Animated.View entering={FadeInDown.delay(index * 60).springify().damping(18)} style={[st.card, style]}>{children}</Animated.View>;
    return onPress ? <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }}>{body}</Pressable> : body;
}

export function Button({ label, onPress, busy = false, disabled = false, variant = "primary", style }: {
    label: string;
    onPress: () => void;
    busy?: boolean;
    disabled?: boolean;
    variant?: "primary" | "amber" | "quiet" | "danger";
    style?: ViewStyle;
}) {
    const bg = { primary: C.navy, amber: C.amber, quiet: C.lineSoft, danger: C.bad }[variant];
    const fg = variant === "amber" ? C.navy : variant === "quiet" ? C.navy : "#fff";
    return (
        <Pressable
            onPress={onPress}
            disabled={busy || disabled}
            style={({ pressed }) => [st.button, { backgroundColor: bg }, (busy || disabled) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.98 }] }, style]}
        >
            {busy ? <ActivityIndicator color={fg} /> : <Text style={[st.buttonText, { color: fg }]}>{label}</Text>}
        </Pressable>
    );
}

export function Field({ label, error, containerStyle, ...props }: TextInputProps & { label?: string; error?: string | null; containerStyle?: ViewStyle }) {
    return (
        <View style={[{ gap: 6 }, containerStyle]}>
            {label ? <Text style={st.label}>{label}</Text> : null}
            <TextInput placeholderTextColor={C.faint} {...props} style={[st.input, error ? { borderColor: C.bad } : null, props.style]} />
            {error ? <Text style={st.error}>{error}</Text> : null}
        </View>
    );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
    if (!children) return null;
    return <Animated.Text entering={FadeInDown} style={st.errorBox}>{children}</Animated.Text>;
}

export function Loading() {
    return <ActivityIndicator color={C.navy} style={{ marginTop: 48 }} />;
}

export function Pill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
    return (
        <Pressable onPress={onPress} style={[st.pill, active && { backgroundColor: C.navy }]}>
            <Text style={[st.pillText, active && { color: "#fff" }]}>{label}</Text>
        </Pressable>
    );
}

export const st = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48, gap: 12 },
    back: { fontSize: 14, color: C.indigo, fontWeight: "600" },
    title: { fontSize: 26, fontWeight: "800", color: C.navy, marginBottom: 4 },
    section: { fontSize: 13, fontWeight: "800", color: C.muted, textTransform: "uppercase", marginTop: 8 },
    card: { backgroundColor: C.card, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.lineSoft, gap: 6 },
    name: { fontSize: 15, fontWeight: "700", color: C.navy },
    small: { fontSize: 13, color: C.muted },
    empty: { fontSize: 14, color: C.faint, textAlign: "center", marginTop: 32 },
    label: { fontSize: 13, fontWeight: "700", color: C.navy },
    input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: C.navy },
    error: { fontSize: 12, color: C.bad },
    errorBox: { backgroundColor: C.badSoft, color: C.bad, borderRadius: 12, padding: 12, fontSize: 14, overflow: "hidden" },
    button: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
    buttonText: { fontWeight: "800", fontSize: 15 },
    row: { flexDirection: "row", gap: 8, alignItems: "center" },
    pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: C.lineSoft },
    pillText: { fontSize: 13, fontWeight: "700", color: C.navy },
});
