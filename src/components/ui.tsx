import { createContext, useContext } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { C, F, scoreTone, shadow } from "@/lib/theme";
import { useT } from "@/lib/i18n";

/** True inside a dark (navy) Screen: fields turn navy and the main button turns amber, like the original sign-in screens. */
const DarkPage = createContext(false);

/** Page frame: optional back link, title and subtitle; scrolls; pull to refresh. `dark` = navy page (sign-in screens). */
export function Screen({ title, subtitle, children, back = true, onRefresh, refreshing = false, dark = false }: {
    title?: string;
    subtitle?: string;
    children: React.ReactNode;
    back?: boolean;
    onRefresh?: () => void;
    refreshing?: boolean;
    dark?: boolean;
}) {
    const t = useT();
    return (
        <DarkPage.Provider value={dark}>
        <SafeAreaView style={[st.container, dark && { backgroundColor: C.navy }]} edges={["top", "left", "right"]}>
            <ScrollView
                contentContainerStyle={st.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={dark ? "#fff" : C.navy} /> : undefined}
            >
                {back && (
                    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={10}>
                        <Text style={[st.back, dark && { color: C.amber }]}>{t("← Back")}</Text>
                    </Pressable>
                )}
                {title || subtitle ? (
                    <View style={{ gap: 2 }}>
                        {title ? <Text style={[st.title, dark && { color: "#fff" }]}>{title}</Text> : null}
                        {subtitle ? <Text style={[st.subtitle, dark && { color: C.faint }]}>{subtitle}</Text> : null}
                    </View>
                ) : null}
                {children}
            </ScrollView>
        </SafeAreaView>
        </DarkPage.Provider>
    );
}

/** A white card with a soft shadow; slides in, one after another when given increasing `index`. */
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
    const dark = useContext(DarkPage);
    const v = dark && variant === "primary" ? "amber" : variant;
    const bg = { primary: C.navy, amber: C.amber, quiet: C.card, danger: C.bad }[v];
    const fg = v === "amber" || v === "quiet" ? C.navy : "#fff";
    return (
        <Pressable
            onPress={onPress}
            disabled={busy || disabled}
            style={({ pressed }) => [
                st.button,
                { backgroundColor: bg },
                v === "quiet" && { borderWidth: 1, borderColor: C.line },
                (busy || disabled) && { opacity: 0.5 },
                pressed && { transform: [{ scale: 0.98 }] },
                style,
            ]}
        >
            {busy ? <ActivityIndicator color={fg} /> : <Text style={[st.buttonText, { color: fg }]}>{label}</Text>}
        </Pressable>
    );
}

/** Text input with label. `dark` gives the navy sign-in look. */
export function Field({ label, error, containerStyle, dark: darkProp, ...props }: TextInputProps & { label?: string; error?: string | null; containerStyle?: ViewStyle; dark?: boolean }) {
    const pageIsDark = useContext(DarkPage);
    const dark = darkProp ?? pageIsDark;
    return (
        <View style={[{ gap: 6 }, containerStyle]}>
            {label ? <Text style={[st.label, dark && { color: C.faint, fontWeight: "500" }]}>{label}</Text> : null}
            <TextInput
                placeholderTextColor={dark ? "#7C79B0" : C.faint}
                {...props}
                style={[st.input, dark && st.inputDark, error ? { borderColor: C.bad } : null, props.style]}
            />
            {error ? <Text style={st.error}>{error}</Text> : null}
        </View>
    );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
    if (!children) return null;
    return <Animated.Text entering={FadeInDown} style={st.errorBox}>{children}</Animated.Text>;
}

export function Loading({ color = C.navy }: { color?: string }) {
    return <ActivityIndicator color={color} size="large" style={{ marginTop: 48 }} />;
}

export function Pill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
    const dark = useContext(DarkPage);
    const on = dark ? { backgroundColor: C.amber, borderColor: C.amber } : { backgroundColor: C.navy, borderColor: C.navy };
    const off = dark ? { backgroundColor: C.navySoft, borderColor: C.navyLine } : null;
    return (
        <Pressable onPress={onPress} style={[st.pill, off, active && on]}>
            <Text style={[st.pillText, dark && !active && { color: "#fff" }, active && { color: dark ? C.navy : "#fff" }]}>{label}</Text>
        </Pressable>
    );
}

/** The original app's empty state: dashed card, big emoji, title, text, optional action. */
export function Empty({ emoji = "📭", title, text, action, onAction }: { emoji?: string; title: string; text?: string; action?: string; onAction?: () => void }) {
    return (
        <Animated.View entering={FadeInDown.springify().damping(18)} style={st.emptyCard}>
            <Text style={{ fontSize: 40 }}>{emoji}</Text>
            <Text style={st.emptyTitle}>{title}</Text>
            {text ? <Text style={st.emptyText}>{text}</Text> : null}
            {action && onAction ? (
                <Pressable onPress={onAction} style={st.emptyButton}>
                    <Text style={st.emptyButtonText}>{action}</Text>
                </Pressable>
            ) : null}
        </Animated.View>
    );
}

/** Score as a coloured badge: green 70+, amber 50+, red below. */
export function ScoreBadge({ score }: { score: number | null }) {
    const s = score ?? 0;
    const tone = scoreTone(s);
    return (
        <View style={{ backgroundColor: tone.bg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: tone.fg, fontSize: 13, fontWeight: "700" }}>{s}%</Text>
        </View>
    );
}

/** Section heading with optional "See all" link on the right. */
export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
    return (
        <View style={[st.row, { justifyContent: "space-between", marginTop: 12 }]}>
            <Text style={st.section}>{title}</Text>
            {action && onAction ? <Text onPress={onAction} style={{ color: C.indigo, fontWeight: "600", fontSize: 13 }}>{action}</Text> : null}
        </View>
    );
}

export const st = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48, gap: 12 },
    back: { fontSize: 14, color: C.indigo, fontWeight: "600" },
    title: { fontSize: 28, lineHeight: 36, fontFamily: F.heading, color: C.navy },
    subtitle: { fontSize: 14, color: C.muted },
    section: { fontSize: 19, lineHeight: 26, fontFamily: F.headingBold, color: C.navy },
    heading: { fontFamily: F.heading, color: C.navy },
    card: { backgroundColor: C.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "transparent", gap: 6, ...shadow },
    name: { fontSize: 14, fontWeight: "600", color: C.navy },
    small: { fontSize: 12, color: C.faint },
    empty: { fontSize: 14, color: C.faint, textAlign: "center", marginTop: 32 },
    label: { fontSize: 13, fontWeight: "600", color: C.navy },
    input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 16, fontSize: 15, color: C.navy },
    inputDark: { backgroundColor: C.navySoft, borderColor: C.navyLine, color: "#fff" },
    error: { fontSize: 12, color: C.bad },
    errorBox: { backgroundColor: "#FEF2F2", color: C.bad, borderRadius: 12, padding: 12, fontSize: 13, textAlign: "center", overflow: "hidden" },
    button: { borderRadius: 14, padding: 16, alignItems: "center", justifyContent: "center" },
    buttonText: { fontWeight: "700", fontSize: 16 },
    row: { flexDirection: "row", gap: 8, alignItems: "center" },
    pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
    pillText: { fontSize: 13, fontWeight: "600", color: C.navy },
    emptyCard: { backgroundColor: C.card, borderRadius: 16, padding: 24, alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: C.line },
    emptyTitle: { fontSize: 18, fontFamily: F.headingBold, color: C.navy, textAlign: "center" },
    emptyText: { fontSize: 13, color: C.faint, textAlign: "center", lineHeight: 18 },
    emptyButton: { marginTop: 4, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.indigoSoft, borderRadius: 10 },
    emptyButtonText: { fontSize: 13, color: C.indigo, fontWeight: "600" },
});
