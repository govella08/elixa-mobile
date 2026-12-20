import { Image } from "expo-image";

/** The Elixa logo: full (with name) or the mark alone; white version for dark backgrounds. */
export default function Logo({ size = 40, variant = "full", onDark = false }: { size?: number; variant?: "full" | "mark"; onDark?: boolean }) {
    if (variant === "mark") return <Image source={require("../../assets/images/elixa-mark.png")} style={{ width: size, height: size }} contentFit="contain" />;
    return (
        <Image
            source={onDark ? require("../../assets/images/elixa-logo-white.png") : require("../../assets/images/elixa-logo.png")}
            style={{ width: size * 2.55, height: size }}
            contentFit="contain"
        />
    );
}
