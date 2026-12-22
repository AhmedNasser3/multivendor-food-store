import { useCallback, useEffect, useState } from "react";
import axios from "../lib/axios";
import { parseApiError } from "../lib/apiError";
import type { Paginated, StoreSummary } from "../types/auth";

export type StoreFilter = "" | "pending" | "active" | "suspended" | "closed";

export function useAdminStores(status: StoreFilter, page: number) {
    const [items, setItems] = useState<StoreSummary[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState<number | null>(null);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        const ctrl = new AbortController();
        setLoading(true);
        setError("");
        axios
            .get<Paginated<StoreSummary>>("/api/admin/stores", {
                params: { status: status || undefined, page },
                signal: ctrl.signal,
            })
            .then((r) => {
                setItems(r.data.data);
                setMeta(r.data.meta);
            })
            .catch((e) => {
                if (!ctrl.signal.aborted) setError(parseApiError(e).message || "error");
            })
            .finally(() => {
                if (!ctrl.signal.aborted) setLoading(false);
            });
        return () => ctrl.abort();
    }, [status, page, tick]);

    const reload = useCallback(() => setTick((n) => n + 1), []);

    const act = useCallback(
        async (id: number, action: "approve" | "suspend", reason?: string) => {
            setBusyId(id);
            setError("");
            try {
                await axios.post(`/api/admin/stores/${id}/${action}`, action === "suspend" ? { reason } : {});
                reload();
                return true;
            } catch (e) {
                setError(parseApiError(e).message || "error");
                return false;
            } finally {
                setBusyId(null);
            }
        },
        [reload],
    );

    return {
        items,
        meta,
        loading,
        error,
        busyId,
        approve: (id: number) => act(id, "approve"),
        suspend: (id: number, reason?: string) => act(id, "suspend", reason),
    };
}
