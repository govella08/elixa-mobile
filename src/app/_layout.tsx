import { useEffect } from "react";
import { useFonts, Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useAuthStore } from "@/lib/auth";
import { loadLocale } from "@/lib/i18n";
import { useChildMode } from "@/lib/childMode";

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
    const loading = useAuthStore((s) => s.loading);
    // Baloo 2 for headings. If the fonts fail to load, the app carries on with the system font.
    const [fontsLoaded, fontError] = useFonts({ Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold });
    const fontsReady = fontsLoaded || !!fontError;

    useEffect(() => {
        void Promise.all([loadLocale(), useChildMode.getState().load(), useAuthStore.getState().loadUser()]);
    }, []);

    useEffect(() => {
        if (!loading && fontsReady) SplashScreen.hideAsync().catch(() => {});
    }, [loading, fontsReady]);

    if (!fontsReady) return null;

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <QueryClientProvider client={queryClient}>
                    <StatusBar style="dark" />
                    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />
                </QueryClientProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}
