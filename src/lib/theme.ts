/**
 * Elixa's look — the original mobile app's palette (navy #1E1B4B, amber, off-white),
 * restored from the first build. Headings use Baloo 2 (loaded in app/_layout).
 */
export const C = {
    navy: "#1E1B4B",
    navySoft: "#2D2A5E",
    navyLine: "#3D3A7E",
    amber: "#F59E0B",
    amberSoft: "#FEF3C7",
    amberLine: "#FDE68A",
    indigo: "#4F46E5",
    indigoSoft: "#EEF2FF",
    indigoLine: "#C7D2FE",
    bg: "#F8FAFC",
    card: "#FFFFFF",
    line: "#E2E8F0",
    lineSoft: "#F1F5F9",
    text: "#1E1B4B",
    muted: "#64748B",
    faint: "#94A3B8",
    good: "#059669",
    goodSoft: "#D1FAE5",
    goodText: "#065F46",
    warn: "#D97706",
    warnText: "#92400E",
    bad: "#DC2626",
    badSoft: "#FEE2E2",
    badText: "#991B1B",
    failHeader: "#7F1D1D",
};

/** Heading fonts (Baloo 2). Use fontFamily alone — no fontWeight — so Android doesn't fall back. */
export const F = {
    heading: "Baloo2_800ExtraBold",
    headingBold: "Baloo2_700Bold",
    headingMedium: "Baloo2_600SemiBold",
};

/** Soft card shadow from the original app. */
export const shadow = {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
} as const;

/** Score colours: 70+ green, 50+ amber, else red — badge background and text. */
export function scoreTone(score: number) {
    if (score >= 70) return { bg: C.goodSoft, fg: C.goodText };
    if (score >= 50) return { bg: C.amberSoft, fg: C.warnText };
    return { bg: C.badSoft, fg: C.badText };
}

/** Colour-coded education level cards (cycled by position). */
export const LEVEL_COLOURS = [
    { bg: "#EEF2FF", text: "#4338CA", border: "#C7D2FE" },
    { bg: "#FEF3C7", text: "#92400E", border: "#FDE68A" },
    { bg: "#D1FAE5", text: "#065F46", border: "#A7F3D0" },
    { bg: "#FCE7F3", text: "#9D174D", border: "#FBCFE8" },
    { bg: "#E0F2FE", text: "#0C4A6E", border: "#BAE6FD" },
];
