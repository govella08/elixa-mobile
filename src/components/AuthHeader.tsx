import { useEffect } from "react";
import { Text, View } from "react-native";
import { Image } from "expo-image";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useT } from "@/lib/i18n";
import { C, F } from "@/lib/theme";

/**
 * The original sign-in header: logo tile with a wobbly bounce as it appears, the app name and tagline.
 * (The tile is white rather than amber so the navy-and-amber Elixa mark stays visible.)
 */
export function AuthHeader({ tagline, compact = false }: { tagline?: string; compact?: boolean }) {
    const t = useT();
    const scale = useSharedValue(0.3);
    const rotate = useSharedValue(0);

    useEffect(() => {
        scale.value = withSpring(1, { damping: 6, stiffness: 140 });
        rotate.value = withDelay(150, withSequence(
            withTiming(-12, { duration: 90 }),
            withTiming(10, { duration: 90 }),
            withTiming(-7, { duration: 90 }),
            withTiming(4, { duration: 90 }),
            withTiming(0, { duration: 90 }),
        ));
    }, [scale, rotate]);

    const tile = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }] }));
    const size = compact ? 52 : 64;

    return (
        <View style={{ alignItems: "center", gap: 6, marginVertical: compact ? 4 : 16 }}>
            <Animated.View style={[{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }, tile]}>
                <Image source={require("../../assets/images/elixa-mark.png")} style={{ width: size * 0.7, height: size * 0.7 }} contentFit="contain" />
            </Animated.View>
            <Text style={{ fontSize: compact ? 24 : 30, lineHeight: compact ? 32 : 40, fontFamily: F.heading, color: "#fff" }}>Elixa</Text>
            <Text style={{ fontSize: 14, color: C.faint, textAlign: "center" }}>{tagline ?? t("Learn more, score higher.")}</Text>
        </View>
    );
}
