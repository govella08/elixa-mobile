import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { C, shadow } from "@/lib/theme";

/** Bell in each dashboard header, with the unread count; checks every 60 seconds like the original app. */
export function BellButton() {
    const { data } = useQuery<{ unreadCount: number }>({
        queryKey: ["notifications"],
        queryFn: async () => (await api.get("/api/mobile/notifications")).data,
        refetchInterval: 60_000,
    });
    const unread = data?.unreadCount ?? 0;
    return (
        <Pressable onPress={() => router.push("/notifications")} hitSlop={10} style={({ pressed }) => [{ width: 42, height: 42, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", ...shadow }, pressed && { opacity: 0.8 }]}>
            <Ionicons name="notifications-outline" size={21} color={C.navy} />
            {unread > 0 && (
                <View style={{ position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.bad, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                    <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{unread > 9 ? "9+" : unread}</Text>
                </View>
            )}
        </Pressable>
    );
}
