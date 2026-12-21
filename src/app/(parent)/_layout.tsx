import type { ColorValue } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} size={size} color={color as string} />;

/** The parent app: Home, Children, Quizzes, Notes, Profile. */
export default function ParentTabs() {
    const t = useT();
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: C.navy,
                tabBarInactiveTintColor: C.faint,
                tabBarStyle: { backgroundColor: "#fff", borderTopColor: C.lineSoft, height: 64, paddingTop: 6, paddingBottom: 8 },
                tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
            }}
        >
            <Tabs.Screen name="dashboard" options={{ title: t("Home"), tabBarIcon: icon("home") }} />
            <Tabs.Screen name="children" options={{ title: t("Children"), tabBarIcon: icon("people") }} />
            <Tabs.Screen name="quizzes" options={{ title: t("Quizzes"), tabBarIcon: icon("create") }} />
            <Tabs.Screen name="notes" options={{ title: t("Notes"), tabBarIcon: icon("document-text") }} />
            <Tabs.Screen name="profile" options={{ title: t("Profile"), tabBarIcon: icon("person") }} />
        </Tabs>
    );
}
