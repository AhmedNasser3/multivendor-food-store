import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "../lib/axios";

/** المطاعم المفضلة من قاعدة البيانات. الحالة هنا في الذاكرة بس، مشتركة بين كل الصفحات */
export type FavStore = {
    id: number;
    slug: string;
    name: string;
    logo_url: string | null;
};

type State = { owner: string; items: FavStore[]; slugs: Set<string>; loaded: boolean; error: string };

const URL = "/api/shop/favorites/stores";
const empty = (owner: string): State => ({ owner, items: [], slugs: new Set(), loaded: false, error: "" });

let state = empty("");
const listeners = new Set<() => void>();
const pending = new Set<string>();

const set = (next: State) => {
    state = next;
    listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
        listeners.delete(l);
    };
};

async function load(owner: string, error = "") {
    try {
        const r = await axios.get(URL);
        if (state.owner !== owner) return;
        const items: FavStore[] = r.data?.data ?? [];
        set({ owner, items, slugs: new Set(items.map((s) => s.slug)), loaded: true, error });
    } catch {
        if (state.owner === owner) set({ ...state, loaded: true, error: "تعذر تحميل المفضلة" });
    }
}

export function useFavorites() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const snap = useSyncExternalStore(subscribe, () => state);
    const u = user as any;
    const owner = u ? String(u.id ?? u.email ?? u.name) : "";

    useEffect(() => {
        if (loading || state.owner === owner) return;
        set(empty(owner));
        if (owner) load(owner);
    }, [loading, owner]);

    const refresh = useCallback(() => {
        if (owner && state.owner === owner) load(owner);
    }, [owner]);

    const has = (slug: string) => snap.slugs.has(slug);

    const toggle = async (slug: string) => {
        if (loading) return;
        if (!owner) return navigate("/login");
        if (pending.has(slug)) return;
        pending.add(slug);

        // القلب بيتغير فورًا، والسيرفر هو اللي بيأكد
        const slugs = new Set(state.slugs);
        if (!slugs.delete(slug)) slugs.add(slug);
        set({ ...state, slugs, items: state.items.filter((s) => slugs.has(s.slug)), error: "" });

        try {
            await axios.post(`${URL}/${encodeURIComponent(slug)}`);
            await load(owner);
        } catch {
            await load(owner, "تعذر حفظ المفضلة، حاول تاني");
        } finally {
            pending.delete(slug);
        }
    };

    return { has, toggle, refresh, items: snap.items, error: snap.error, loaded: !loading && (!owner || snap.loaded) };
}
