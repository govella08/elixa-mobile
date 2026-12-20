import { Redirect } from "expo-router";
import { View } from "react-native";
import { useAuthStore, homeFor } from "@/lib/auth";
import { Loading } from "@/components/ui";
import { C } from "@/lib/theme";

/** Start: sends each person to their home, or to the welcome screen when signed out. */
export default function Index() {
    const { user, loading } = useAuthStore();
    if (loading) return <View style={{ flex: 1, backgroundColor: C.bg }}><Loading /></View>;
    if (!user) return <Redirect href="/auth/welcome" />;
    return <Redirect href={homeFor(user) as never} />;
}
