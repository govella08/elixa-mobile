import { Text, View } from "react-native";
import { Image } from "expo-image";
import { C, F } from "@/lib/theme";

const TINTS = ["#4F46E5", "#F59E0B", "#10B981", "#EC4899", "#0EA5E9", "#8B5CF6"];

/** Photo, or a coloured circle with the first letter. */
export function ChildAvatar({ name, image, size = 46 }: { name: string | null; image?: string | null; size?: number }) {
    if (image) return <Image source={{ uri: image }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
    const n = name ?? "?";
    const tint = TINTS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length] ?? C.navy;
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontFamily: F.heading, fontSize: size * 0.42 }}>{n.charAt(0).toUpperCase()}</Text>
        </View>
    );
}
