// Lists app text without a Kiswahili translation: every literal passed to t("...") must be a key in src/lib/sw.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const sw = readFileSync(join(root, "src/lib/sw.ts"), "utf8");
const keys = new Set([...sw.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:/gm)].map((m) => JSON.parse(m[1])));

const files = [];
(function walk(dir) {
    for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(tsx?|jsx?)$/.test(f) && !p.endsWith("lib/sw.ts")) files.push(p);
    }
})(join(root, "src"));

const missing = new Map();
for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)) {
        const text = JSON.parse(m[1]);
        if (!keys.has(text) && !missing.has(text)) missing.set(text, file.replace(root, ""));
    }
}
if (missing.size) {
    console.log(`Missing Kiswahili for ${missing.size} text(s):`);
    for (const [text, file] of missing) console.log(`  ${JSON.stringify(text)}   (${file})`);
    process.exit(1);
}
console.log(`✓ All app text has Kiswahili (${keys.size} entries).`);
