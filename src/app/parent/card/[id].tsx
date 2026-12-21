import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { Card, Loading, Screen, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

type Login = { name: string; studentCode: string; loginPin: string; qrDataUrl: string };

/** A child's login card: QR to scan, or the code and PIN to type on "I'm a student". */
export default function LoginCard() {
    const t = useT();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, isLoading } = useQuery<Login>({ queryKey: ["login-card", id], queryFn: async () => (await api.get(`/api/mobile/parent/children/${id}/login`)).data, gcTime: 0 });

    if (isLoading || !data) return <Screen><Loading /></Screen>;
    return (
        <Screen title={t("{name}'s login card", { name: data.name })}>
            <Card style={{ alignItems: "center", gap: 14, backgroundColor: C.navy, borderColor: "transparent", paddingVertical: 24 }}>
                <View style={{ backgroundColor: "#fff", borderRadius: 18, padding: 12 }}>
                    <Image source={{ uri: data.qrDataUrl }} style={{ width: 220, height: 220 }} contentFit="contain" />
                </View>
                <View style={{ flexDirection: "row", gap: 24 }}>
                    <View style={{ alignItems: "center" }}>
                        <Text style={{ color: "#A5B4FC", fontSize: 12 }}>{t("Student code")}</Text>
                        <Text style={{ color: "#fff", fontSize: 24, fontFamily: F.heading, letterSpacing: 2 }}>{data.studentCode}</Text>
                    </View>
                    <View style={{ alignItems: "center" }}>
                        <Text style={{ color: "#A5B4FC", fontSize: 12 }}>{t("PIN")}</Text>
                        <Text style={{ color: C.amber, fontSize: 24, fontFamily: F.heading, letterSpacing: 4 }}>{data.loginPin}</Text>
                    </View>
                </View>
            </Card>
            <Text style={{ color: C.muted, lineHeight: 21 }}>{t("On any phone: open Elixa, tap \"Student\", then \"My Elixa code\", and type the code and PIN. Or scan the QR with the phone camera.")}</Text>
            <Text style={st.small}>{t("Keep this card private: anyone with the code and PIN can open your child's account.")}</Text>
        </Screen>
    );
}
