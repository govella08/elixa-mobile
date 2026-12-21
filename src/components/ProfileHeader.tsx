import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

/**
 * The original profile header: navy panel, avatar with an amber ring and a 📷 badge.
 * Tapping the avatar picks a photo; it goes to the same storage as the website, so both show it.
 */
export function ProfileHeader({ name, image, subline, queryKey }: { name: string | null; image: string | null; subline?: string | null; queryKey: unknown[] }) {
    const t = useT();
    const qc = useQueryClient();
    const [uploading, setUploading] = useState(false);
    const [local, setLocal] = useState<string | null>(null);

    async function pick() {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) return Alert.alert(t("Permission required"), t("Please allow access to your photo library."));
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
        if (res.canceled) return;
        const asset = res.assets[0];
        setUploading(true);
        try {
            const form = new FormData();
            form.append("file", { uri: asset.uri, type: asset.mimeType ?? "image/jpeg", name: asset.fileName ?? "photo.jpg" } as unknown as Blob);
            const r = await api.post("/api/mobile/profile/upload-photo", form, { headers: { "Content-Type": "multipart/form-data" } });
            setLocal(r.data.imageUrl);
            void qc.invalidateQueries({ queryKey });
            void useAuthStore.getState().loadUser();
        } catch (e) {
            Alert.alert(t(errorMessage(e, "Could not upload the photo. Try again.")));
        } finally {
            setUploading(false);
        }
    }

    const photo = local ?? image;
    return (
        <Animated.View entering={FadeInDown.springify().damping(18)} style={{ backgroundColor: C.navy, borderRadius: 24, paddingVertical: 24, paddingHorizontal: 16, alignItems: "center", gap: 6 }}>
            <Pressable onPress={pick} disabled={uploading} accessibilityLabel={t("Change photo")}>
                {photo
                    ? <Image source={{ uri: photo }} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: C.amber }} />
                    : (
                        <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: C.amber, backgroundColor: C.navySoft, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ color: "#fff", fontSize: 32, fontFamily: F.heading }}>{(name ?? "?").charAt(0).toUpperCase()}</Text>
                        </View>
                    )}
                <View style={{ position: "absolute", bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: C.amber, borderWidth: 2, borderColor: C.navy, alignItems: "center", justifyContent: "center" }}>
                    {uploading ? <ActivityIndicator size="small" color={C.navy} /> : <Text style={{ fontSize: 12 }}>📷</Text>}
                </View>
            </Pressable>
            <Text style={{ fontSize: 24, lineHeight: 32, fontFamily: F.heading, color: "#fff", textAlign: "center" }}>{name}</Text>
            {subline ? <Text style={{ color: C.faint, fontSize: 13, textAlign: "center" }}>{subline}</Text> : null}
        </Animated.View>
    );
}
