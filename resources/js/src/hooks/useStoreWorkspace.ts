import { useEffect, useState } from "react";
import axios from "../lib/axios";
import { parseApiError } from "../lib/apiError";
import type { StoreWorkspace } from "../types/auth";

export function useStoreWorkspace(storeId: number | null) {
    const [data, setData] = useState<StoreWorkspace | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!storeId) {
            setData(null);
            return;
        }
        const ctrl = new AbortController();
        setLoading(true);
        setError("");
        axios
            .get<StoreWorkspace>(`/api/store/${storeId}`, { signal: ctrl.signal })
            .then((r) => setData(r.data))
            .catch((e) => {
                if (ctrl.signal.aborted) return;
                setData(null);
                setError(parseApiError(e).message || "error");
            })
            .finally(() => {
                if (!ctrl.signal.aborted) setLoading(false);
            });
        return () => ctrl.abort();
    }, [storeId]);

    return { data, loading, error };
}
