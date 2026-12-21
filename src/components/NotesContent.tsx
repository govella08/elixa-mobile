import { Text, View, type TextStyle } from "react-native";
import { C, F } from "@/lib/theme";

/**
 * Shows notes stored as the web editor's small HTML tag set (p, div, br, strong/b, em/i, u, s/strike,
 * ul/ol/li, blockquote, h1–h3). Text is only ever rendered as text, never as markup, so nothing in a note can run.
 */
type Run = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean };
type Block = { kind: "p" | "h1" | "h2" | "h3" | "quote" | "li"; runs: Run[]; marker?: string; depth: number };

const decode = (s: string) =>
    s.replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/&amp;/gi, "&");

function parse(html: string): Block[] {
    const blocks: Block[] = [];
    const lists: { ordered: boolean; n: number }[] = [];
    const style = { bold: 0, italic: 0, underline: 0, strike: 0 };
    let quote = 0;
    let current: Block | null = null;

    const open = (kind: Block["kind"], marker?: string) => {
        current = { kind: quote && kind === "p" ? "quote" : kind, runs: [], marker, depth: Math.max(0, lists.length - 1) };
        blocks.push(current);
    };
    const close = () => { current = null; };

    for (const part of html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "").split(/(<[^>]+>)/)) {
        const tag = part.match(/^<\s*(\/)?\s*([a-zA-Z0-9]+)/);
        if (!tag) {
            const text = decode(part);
            if (!text.trim() && !current) continue;
            if (!current) open("p");
            current!.runs.push({ text, bold: style.bold > 0, italic: style.italic > 0, underline: style.underline > 0, strike: style.strike > 0 });
            continue;
        }
        const closing = !!tag[1];
        const name = tag[2].toLowerCase();
        const d = closing ? -1 : 1;
        switch (name) {
            case "strong": case "b": style.bold = Math.max(0, style.bold + d); break;
            case "em": case "i": style.italic = Math.max(0, style.italic + d); break;
            case "u": style.underline = Math.max(0, style.underline + d); break;
            case "s": case "strike": style.strike = Math.max(0, style.strike + d); break;
            case "p": case "div": closing ? close() : open("p"); break;
            case "h1": case "h2": case "h3": closing ? close() : open(name); break;
            case "blockquote": quote = Math.max(0, quote + d); close(); break;
            case "br": if (current) (current as Block).runs.push({ text: "\n" }); break;
            case "ul": case "ol":
                if (closing) lists.pop(); else lists.push({ ordered: name === "ol", n: 0 });
                close();
                break;
            case "li":
                if (closing) close();
                else {
                    const list = lists[lists.length - 1];
                    if (list) list.n += 1;
                    open("li", list?.ordered ? `${list.n}.` : "•");
                }
                break;
        }
    }
    return blocks.filter((b) => b.runs.some((r) => r.text.trim()));
}

const BLOCK: Record<Block["kind"], TextStyle> = {
    h1: { fontSize: 22, fontFamily: F.heading, color: C.navy, marginTop: 8 },
    h2: { fontSize: 19, fontWeight: "800", color: C.navy, marginTop: 6 },
    h3: { fontSize: 17, fontWeight: "800", color: C.text, marginTop: 4 },
    p: { fontSize: 16, lineHeight: 25, color: C.text },
    li: { fontSize: 16, lineHeight: 25, color: C.text, flex: 1 },
    quote: { fontSize: 16, lineHeight: 25, color: C.muted, fontStyle: "italic" },
};

function Runs({ runs }: { runs: Run[] }) {
    return runs.map((r, i) => (
        <Text key={i} style={{ fontWeight: r.bold ? "800" : undefined, fontStyle: r.italic ? "italic" : undefined, textDecorationLine: r.underline && r.strike ? "underline line-through" : r.underline ? "underline" : r.strike ? "line-through" : undefined }}>
            {r.text}
        </Text>
    ));
}

export function NotesContent({ html }: { html: string }) {
    const blocks = parse(html ?? "");
    return (
        <View style={{ gap: 10 }}>
            {blocks.map((b, i) =>
                b.kind === "li" ? (
                    <View key={i} style={{ flexDirection: "row", gap: 8, paddingLeft: 4 + b.depth * 18 }}>
                        <Text style={[BLOCK.p, { color: C.indigo, fontWeight: "800" }]}>{b.marker}</Text>
                        <Text style={BLOCK.li}><Runs runs={b.runs} /></Text>
                    </View>
                ) : b.kind === "quote" ? (
                    <View key={i} style={{ borderLeftWidth: 3, borderLeftColor: C.amber, paddingLeft: 12 }}>
                        <Text style={BLOCK.quote}><Runs runs={b.runs} /></Text>
                    </View>
                ) : (
                    <Text key={i} style={BLOCK[b.kind]}><Runs runs={b.runs} /></Text>
                ),
            )}
        </View>
    );
}
