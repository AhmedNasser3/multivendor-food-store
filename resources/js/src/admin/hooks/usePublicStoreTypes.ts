import { useCallback, useEffect, useState } from "react";

export interface PublicStoreType {
    id: number;
    name: string;
    name_en: string | null;
    icon: string;
    is_active: boolean;
}

const API = import.meta.env.VITE_API_URL ?? "/api";

export function usePublicStoreTypes() {
    const [items, setItems] = useState<PublicStoreType[]>([]);
    const [status, setStatus] = useState<"loading" | "error" | "ready">(
        "loading",
    );

    const reload = useCallback(async () => {
        setStatus("loading");
        try {
            const res = await fetch(`${API}/store-types?all=1`, {
                headers: { Accept: "application/json" },
            });
            if (!res.ok) throw new Error();
            setItems((await res.json()).data);
            setStatus("ready");
        } catch {
            setStatus("error");
        }
    }, []);

    useEffect(() => {
        reload();
    }, [reload]);

    return { items, status, reload };
}
