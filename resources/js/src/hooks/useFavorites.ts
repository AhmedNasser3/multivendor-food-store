import { useState } from "react";

const KEY = "safra:favorites";

/** المفضلة محفوظة في المتصفح لحد ما نعمل لها باك اند. */
export function useFavorites() {
    const [list, setList] = useState<string[]>(() => {
        try {
            return JSON.parse(localStorage.getItem(KEY) ?? "[]");
        } catch {
            return [];
        }
    });

    const toggle = (slug: string) =>
        setList((old) => {
            const next = old.includes(slug) ? old.filter((x) => x !== slug) : [...old, slug];
            try {
                localStorage.setItem(KEY, JSON.stringify(next));
            } catch {
                /* التخزين مقفول */
            }
            return next;
        });

    return { has: (slug: string) => list.includes(slug), toggle };
}
