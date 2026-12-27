import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import axios from "../lib/axios";
import { useAuth } from "../context/AuthContext";

/** مصدر واحد للسلة: الهيدر وصفحة السلة وكل العدادات بتقرا من هنا */
export type CartItem = {
    id: number;
    name: string;
    quantity: number;
    line_total: number;
    extras?: string;
    error?: string;
    [key: string]: any;
};
export type CartGroup = {
    store_id: number;
    store_name: string;
    subtotal: number;
    items: CartItem[];
};
type State = { owner: string; groups: CartGroup[] | null; error: string };

let state: State = { owner: "", groups: null, error: "" };
let current: string | null = null;
let lastPath = window.location.pathname;
let seq = 0;
const subscribers = new Set<() => void>();

const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    subscribers.forEach((f) => f());
};
const subscribe = (f: () => void) => {
    subscribers.add(f);
    return () => {
        subscribers.delete(f);
    };
};

export async function refreshCart() {
    if (!state.owner) return;
    const mine = ++seq;
    try {
        const r = await axios.get("/api/shop/cart");
        const list = r.data?.data ?? r.data;
        if (!Array.isArray(list)) throw new Error("bad cart response");
        if (mine === seq) set({ groups: list, error: "" });
    } catch (e: any) {
        if (mine !== seq) return;
        if (e?.response?.status === 401) set({ groups: [], error: "" });
        else set({ error: e?.response?.data?.message ?? "تعذر تحميل السلة" });
    }
}

function setOwner(owner: string) {
    if (owner === current) return;
    current = owner;
    seq++;
    set({ owner, groups: owner ? null : [], error: "" });
    void refreshCart();
}

/* أي تغيير في السلة أو الطلبات يحدّث كل الأماكن مرة واحدة */
window.addEventListener("shop:changed", () => void refreshCart());
window.addEventListener("focus", () => void refreshCart());
axios.interceptors.response.use((res) => {
    const { method, url = "" } = res.config;
    if (method !== "get" && /shop\/(cart|orders)/.test(url)) void refreshCart();
    return res;
});

export function useCart(enabled = true) {
    const { user, loading } = useAuth();
    const { pathname } = useLocation();
    const snap = useSyncExternalStore(subscribe, () => state);
    const owner = user ? String(user.email ?? user.name ?? "") : "";

    useEffect(() => {
        if (enabled && !loading) setOwner(owner);
    }, [enabled, loading, owner]);

    useEffect(() => {
        if (!enabled || pathname === lastPath) return;
        lastPath = pathname;
        void refreshCart();
    }, [enabled, pathname]);

    const ready = enabled && !loading && snap.owner === owner;
    const groups = ready ? snap.groups : null;
    /* العدد = مجموع الكميات */
    const count =
        groups?.reduce(
            (total, g) =>
                total + g.items.reduce((n, i) => n + Number(i.quantity), 0),
            0,
        ) ?? 0;

    return {
        groups,
        count,
        error: ready ? snap.error : "",
        guest: !loading && !user,
    };
}
