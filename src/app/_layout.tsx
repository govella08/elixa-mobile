import { useEffect } from "react";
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

    useEffect(() => {
        void Promise.all([loadLocale(), useChildMode.getState().load(), useAuthStore.getState().loadUser()]);
    }, []);

    useEffect(() => {
        if (!loading) SplashScreen.hideAsync().catch(() => {});
    }, [loading]);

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
