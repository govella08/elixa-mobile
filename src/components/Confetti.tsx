import { useEffect, useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

const COLOURS = ["#F59E0B", "#FCD34D", "#4F46E5", "#818CF8", "#10B981", "#EC4899", "#38BDF8", "#FFFFFF"];

type Piece = { x: number; drift: number; size: number; colour: string; delay: number; duration: number; spin: number; round: boolean };

function Bit({ p, height }: { p: Piece; height: number }) {
    const t = useSharedValue(0);
    useEffect(() => {
        t.value = withDelay(p.delay, withTiming(1, { duration: p.duration, easing: Easing.out(Easing.quad) }));
    }, [p, t]);
    const style = useAnimatedStyle(() => ({
        opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
        transform: [
            { translateX: p.x + Math.sin(t.value * Math.PI * 3) * p.drift },
            { translateY: -40 + t.value * (height + 80) },
            { rotate: `${t.value * p.spin}deg` },
            { rotateX: `${t.value * p.spin * 1.7}deg` },
        ],
    }));
    return (
        <Animated.View
            style={[{ position: "absolute", top: 0, left: 0, width: p.size, height: p.round ? p.size : p.size * 0.45, borderRadius: p.round ? p.size / 2 : 2, backgroundColor: p.colour }, style]}
        />
    );
}

/** A one-off shower of confetti over the whole screen. Touches pass through it. `count` sets how much. */
export function Confetti({ count = 70, burstKey = 0 }: { count?: number; burstKey?: number }) {
    const { width, height } = useWindowDimensions();
    const pieces = useMemo<Piece[]>(
        () => Array.from({ length: count }, () => ({
            x: Math.random() * width,
            drift: 15 + Math.random() * 35,
            size: 7 + Math.random() * 7,
            colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
            delay: Math.random() * 700,
            duration: 2400 + Math.random() * 1800,
            spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720),
            round: Math.random() < 0.3,
        })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [count, width, burstKey],
    );
    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {pieces.map((p, i) => <Bit key={`${burstKey}-${i}`} p={p} height={height} />)}
        </View>
    );
}
