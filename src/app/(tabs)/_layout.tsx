import type { ColorValue } from "react-native";
import { View } from "react-native";
import { Tabs } from "expo-router";
import { ChildModeBar } from "@/components/ChildModeBar";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} size={size} color={color as string} />;

/** The student app (with the child-mode bar on top when a parent handed over the phone): Dashboard, Browse, Reading, Self-test (college and university only), Leaderboard, Profile. */
export default function StudentTabs() {
    const t = useT();
    const higherEd = useAuthStore((s) => !!s.user?.educationLevel?.isHigherEd);
    return (
        <View style={{ flex: 1 }}>
        <ChildModeBar />
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: C.navy,
                tabBarInactiveTintColor: C.faint,
                tabBarStyle: { backgroundColor: "#fff", borderTopColor: C.lineSoft, height: 64, paddingTop: 6, paddingBottom: 8 },
                tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
            }}
        >
            <Tabs.Screen name="dashboard" options={{ title: t("Dashboard"), tabBarIcon: icon("home") }} />
            <Tabs.Screen name="browse" options={{ title: t("Browse"), tabBarIcon: icon("search") }} />
            <Tabs.Screen name="reading" options={{ title: t("Reading"), tabBarIcon: icon("book") }} />
            <Tabs.Screen name="self-test" options={{ href: higherEd ? undefined : null, title: t("Self-test"), tabBarIcon: icon("sparkles") }} />
            <Tabs.Screen name="leaderboard" options={{ title: t("Leaderboard"), tabBarIcon: icon("trophy") }} />
            <Tabs.Screen name="profile" options={{ title: t("Profile"), tabBarIcon: icon("person") }} />
        </Tabs>
        </View>
    );
}
