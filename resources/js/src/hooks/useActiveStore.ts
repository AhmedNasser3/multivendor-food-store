import { useCallback, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import type { StoreMembership } from "../types/auth";

const KEY = "sfra-store";

const readId = (): number | null => {
    try {
        const n = Number(localStorage.getItem(KEY));
        return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
        return null;
    }
};

/** المتجر الشغال عليه حاليًا (لو الموظف في أكتر من متجر). بيتحفظ في localStorage. */
export function useActiveStore() {
    const { user } = useAuth();
    const [id, setId] = useState<number | null>(readId);

    const stores: StoreMembership[] = user?.stores ?? [];
    const active = useMemo(
        () => stores.find((s) => s.id === id) ?? stores[0] ?? null,
        [stores, id],
    );

    const select = useCallback((next: number) => {
        setId(next);
        try {
            localStorage.setItem(KEY, String(next));
        } catch {
            /* ignore */
        }
    }, []);

    return { stores, active, select };
}
