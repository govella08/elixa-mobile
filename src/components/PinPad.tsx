import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useT } from "@/lib/i18n";
import { C } from "@/lib/theme";

/** A 4-digit PIN keypad. Calls onDone when four digits are in; shakes and clears on an error. */
export default function PinPad({ onDone, busy, error }: { onDone: (pin: string) => void; busy?: boolean; error?: string | null }) {
    const t = useT();
    const [pin, setPin] = useState("");
    const shake = useSharedValue(0);
    const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

    useEffect(() => {
        if (!error) return;
        shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(0, { duration: 50 }));
        setPin("");
    }, [error, shake]);

    function press(k: string) {
        if (busy) return;
        if (k === "del") return setPin((p) => p.slice(0, -1));
        const next = (pin + k).slice(0, 4);
        setPin(next);
        if (next.length === 4) onDone(next);
    }

    return (
        <View style={{ alignItems: "center", gap: 18, marginTop: 8 }}>
            <Animated.View style={[{ flexDirection: "row", gap: 14 }, style]}>
                {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < pin.length ? C.amber : C.line }} />
                ))}
            </Animated.View>
            {busy ? <ActivityIndicator color={C.amber} /> : error ? <Text style={{ color: C.bad, textAlign: "center" }}>{error}</Text> : <View style={{ height: 20 }} />}
            <View style={{ width: 270, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) =>
                    k === "" ? <View key="blank" style={{ width: 78, height: 64 }} /> : (
                        <Pressable
                            key={k}
                            onPress={() => press(k)}
                            accessibilityLabel={k === "del" ? t("Delete") : k}
                            style={({ pressed }) => ({ width: 78, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? C.indigoSoft : "#fff", borderWidth: 1, borderColor: C.lineSoft })}
                        >
                            <Text style={{ fontSize: k === "del" ? 18 : 26, fontWeight: "700", color: C.navy }}>{k === "del" ? "⌫" : k}</Text>
                        </Pressable>
                    ),
                )}
            </View>
        </View>
    );
}
