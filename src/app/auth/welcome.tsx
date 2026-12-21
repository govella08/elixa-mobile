import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import Logo from "@/components/Logo";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

const ROLES = [
    { key: "student", emoji: "🎒", title: "Student", hint: "Join your class or practise on your own", href: "/auth/student" },
    { key: "parent", emoji: "👨‍👩‍👧", title: "Parent", hint: "Follow your child's progress", href: "/auth/phone?role=PARENT" },
    { key: "teacher", emoji: "🧑‍🏫", title: "Teacher", hint: "Set quizzes and track your class", href: "/auth/phone?role=TEACHER" },
    { key: "school", emoji: "🏫", title: "School", hint: "Bring all your teachers and students", href: "/auth/phone?role=SCHOOL_ADMIN" },
] as const;

/** First screen when signed out: choose who you are. */
export default function Welcome() {
    const t = useT();
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: C.navy }}>
            <StatusBar style="light" />
            <ScrollView contentContainerStyle={{ padding: 24, gap: 18, paddingBottom: 40 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Logo size={40} onDark />
                    <LanguageSwitch dark />
                </View>

                <Animated.View entering={FadeInUp.duration(500)} style={{ marginTop: 24, gap: 10 }}>
                    <Text style={{ fontSize: 34, fontFamily: F.heading, color: "#fff", lineHeight: 40 }}>{t("Learn more, score higher.")}</Text>
                    <Text style={{ fontSize: 16, color: "#C7D2FE", lineHeight: 23 }}>{t("Quizzes for every level and subject, with progress that parents and teachers can follow.")}</Text>
                </Animated.View>

                <Text style={{ marginTop: 12, fontSize: 13, fontWeight: "800", color: C.amber, textTransform: "uppercase", letterSpacing: 1 }}>{t("Get started as a…")}</Text>
                {ROLES.map((r, i) => (
                    <Animated.View key={r.key} entering={FadeInDown.delay(120 + i * 80).springify().damping(16)}>
                        <Pressable
                            onPress={() => router.push(r.href as never)}
                            style={({ pressed }) => ({
                                flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderRadius: 20,
                                backgroundColor: pressed ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.09)",
                                borderWidth: 1, borderColor: "rgba(255,255,255,0.14)",
                                transform: [{ scale: pressed ? 0.98 : 1 }],
                            })}
                        >
                            <Text style={{ fontSize: 30 }}>{r.emoji}</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 18, fontWeight: "800", color: "#fff" }}>{t(r.title)}</Text>
                                <Text style={{ fontSize: 13, color: "#C7D2FE" }}>{t(r.hint)}</Text>
                            </View>
                            <Text style={{ fontSize: 22, color: C.amber }}>›</Text>
                        </Pressable>
                    </Animated.View>
                ))}

                <Text style={{ marginTop: 8, textAlign: "center", fontSize: 13, color: "#A5B4FC" }}>{t("Elimu Extra, your child's smart study partner")}</Text>
            </ScrollView>
        </SafeAreaView>
    );
}
