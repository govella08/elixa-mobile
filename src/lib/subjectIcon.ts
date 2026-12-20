/**
 * Emoji for a subject: the admin's own icon when set, otherwise one picked from the name
 * (English or Kiswahili). Copied from the web app (src/lib/subjectIcon.ts) so both show the same icons.
 */
const RULES: [RegExp, string][] = [
    [/math|hisabati|hesabu|arithmetic/i, "🧮"],
    [/kiswahili|swahili/i, "🗣️"],
    [/english|kiingereza|literature|fasihi/i, "📘"],
    [/french|kifaransa|arabic|kiarabu|chinese|kichina|language|lugha/i, "🌐"],
    [/biolog|baiolojia/i, "🧬"],
    [/chemi|kemia/i, "⚗️"],
    [/physic|fizikia/i, "🧲"],
    [/science|sayansi/i, "🔬"],
    [/geograph|jiografia/i, "🌍"],
    [/histor|historia/i, "🏛️"],
    [/civic|uraia|social|maarifa|jamii|general studies/i, "🤝"],
    [/ict|computer|kompyuta|tehama|technolog/i, "💻"],
    [/book.?keep|account|commerce|biashara|econom|uchumi|business/i, "📊"],
    [/agri|kilimo/i, "🌱"],
    [/relig|dini|bible|biblia|islam|quran|christian/i, "🕊️"],
    [/art|sanaa|draw|kuchora/i, "🎨"],
    [/music|muziki/i, "🎵"],
    [/sport|michezo|physical|PE\b/i, "⚽"],
    [/health|afya/i, "🩺"],
    [/vocation|stadi|skill|ufundi/i, "🛠️"],
    [/read|kusoma/i, "📖"],
    [/writ|kuandika/i, "✍️"],
];

export function subjectEmoji(name: string | null | undefined, icon?: string | null): string {
    if (icon?.trim()) return icon.trim();
    const n = name ?? "";
    return RULES.find(([re]) => re.test(n))?.[1] ?? "📚";
}
