import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../context/SettingsContext";

import axios, { ensureCsrf } from "../lib/axios";

export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
    try {
        if (method !== "GET") await ensureCsrf();
        const res = await axios.request({ url: `/api/shop/${path}`, method, data: body });
        if (method !== "GET") window.dispatchEvent(new Event("shop:changed"));
        return res.data as T;
    } catch (e: any) {
        throw new Error(e?.response?.status === 401
            ? "سجّل دخولك الأول / Please sign in"
            : e?.response?.data?.message ?? "حصل خطأ");
    }
}

export function useLoad<T>(path: string) {
    const [data, setData] = useState<T>();
    const [error, setError] = useState("");
    const reload = useCallback(() => {
        api<T>(path).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
    }, [path]);
    useEffect(reload, [reload]);
    return { data, error, setError, reload };
}

export function useCounts(userId?: unknown) {
    const [c, setC] = useState({ cart: 0, wishlist: 0 });
    useEffect(() => {
        if (!userId) return setC({ cart: 0, wishlist: 0 });
        const load = () => { api("counts").then(setC).catch(() => {}); };
        load();
        window.addEventListener("shop:changed", load);
        return () => window.removeEventListener("shop:changed", load);
    }, [userId]);
    return c;
}

export function useTx() {
    const { lang } = useSettings();
    const tx = (ar: string, en: string) => (lang === "ar" ? ar : en);
    const money = (p: number) => `${(p / 100).toFixed(2)} ${tx("ج.م", "EGP")}`;
    return { tx, money };
}
