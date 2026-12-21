import { useEffect, useState } from "react";

/** Counts from 0 up to `target` (ease-out) — the original dashboard's stat animation. */
export function useCountUp(target: number, ms = 1100) {
    const [n, setN] = useState(0);
    useEffect(() => {
        const start = Date.now();
        const id = setInterval(() => {
            const k = Math.min(1, (Date.now() - start) / ms);
            setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
            if (k >= 1) clearInterval(id);
        }, 30);
        return () => clearInterval(id);
    }, [target, ms]);
    return n;
}
