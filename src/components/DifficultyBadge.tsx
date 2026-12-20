import { Text } from "react-native";
import { useT } from "@/lib/i18n";

const STYLE = {
    EASY: { bg: "#ECFDF5", fg: "#047857", label: "Easy" },
    MEDIUM: { bg: "#FFFBEB", fg: "#B45309", label: "Medium" },
    HARD: { bg: "#FEF2F2", fg: "#B91C1C", label: "Hard" },
} as const;

export function DifficultyBadge({ level }: { level: keyof typeof STYLE }) {
    const t = useT();
    const s = STYLE[level] ?? STYLE.MEDIUM;
    return <Text style={{ backgroundColor: s.bg, color: s.fg, fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }}>{t(s.label)}</Text>;
}
