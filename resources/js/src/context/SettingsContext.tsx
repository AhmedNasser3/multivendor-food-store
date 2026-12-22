import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import Reloader from "../components/Reloader";
import { dict, type Key, type L, type Lang } from "../i18n";

export type Theme = "light" | "dark";
type Vars = Record<string, string | number>;

interface Ctx {
    lang: Lang;
    theme: Theme;
    dir: "rtl" | "ltr";
    /** ترجمة نص ثابت من i18n.ts */
    t: (key: Key, vars?: Vars) => string;
    /** اختيار اللغة الحالية من نص مترجم (بيانات الباك اند) */
    tx: (l: L) => string;
    toggleTheme: () => void;
    toggleLang: () => void;
    /** بيزيد كل ما شاشة الريلود تخلص، عشان الصفحات تعيد أنيميشن الدخول */
    epoch: number;
    /** true أثناء شاشة الريلود */
    busy: boolean;
}

const SettingsCtx = createContext<Ctx | null>(null);

export function useSettings(): Ctx {
    const c = useContext(SettingsCtx);
    if (!c) throw new Error("useSettings must be used inside <SettingsProvider>");
    return c;
}

const read = (k: string): string | null => {
    try {
        return localStorage.getItem(k);
    } catch {
        return null;
    }
};
const write = (k: string, v: string) => {
    try {
        localStorage.setItem(k, v);
    } catch {
        /* ignore */
    }
};

const initialTheme = (): Theme => {
    const s = read("sfra-th");
    if (s === "light" || s === "dark") return s;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};
const initialLang = (): Lang => (read("sfra-lang") === "en" ? "en" : "ar");

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [lang, setLang] = useState<Lang>(initialLang);
    const [theme, setTheme] = useState<Theme>(initialTheme);
    const [busy, setBusy] = useState<{ phase: "in" | "out"; message: string } | null>(null);
    const [epoch, setEpoch] = useState(0);
    const lock = useRef(false);
    const timers = useRef<number[]>([]);
    const dir = lang === "ar" ? "rtl" : "ltr";

    // تطبيق الإعدادات على <html> (اللغة + الاتجاه + الثيم)
    useLayoutEffect(() => {
        const el = document.documentElement;
        el.lang = lang;
        el.dir = dir;
        el.dataset.theme = theme;
        document.title = dict[lang].title;
        write("sfra-lang", lang);
        write("sfra-th", theme);
    }, [lang, theme, dir]);

    useEffect(() => {
        document.documentElement.classList.toggle("is-reloading", !!busy);
    }, [busy]);

    useEffect(() => {
        const list = timers.current;
        return () => list.forEach((id) => window.clearTimeout(id));
    }, []);

    /** يشغّل شاشة الريلود، وينفّذ التغيير وهي مغطية الصفحة */
    const run = useCallback((message: string, apply: () => void) => {
        if (lock.current) return;
        lock.current = true;
        setBusy({ phase: "in", message });
        const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
        at(500, apply);
        at(1300, () => {
            setEpoch((e) => e + 1);
            setBusy((b) => (b ? { ...b, phase: "out" } : b));
        });
        at(1850, () => {
            setBusy(null);
            lock.current = false;
        });
    }, []);

    const toggleTheme = useCallback(() => {
        const next: Theme = theme === "dark" ? "light" : "dark";
        run(dict[lang][next === "dark" ? "rldDark" : "rldLight"], () => setTheme(next));
    }, [theme, lang, run]);

    const toggleLang = useCallback(() => {
        const next: Lang = lang === "ar" ? "en" : "ar";
        run(dict[next].rldLang, () => setLang(next));
    }, [lang, run]);

    const t = useCallback(
        (key: Key, vars?: Vars) => {
            let s = dict[lang][key];
            if (vars) for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, String(vars[k]));
            return s;
        },
        [lang],
    );
    const tx = useCallback((l: L) => l[lang], [lang]);

    const value = useMemo<Ctx>(
        () => ({ lang, theme, dir, t, tx, toggleTheme, toggleLang, epoch, busy: !!busy }),
        [lang, theme, dir, t, tx, toggleTheme, toggleLang, epoch, busy],
    );

    return (
        <SettingsCtx.Provider value={value}>
            {children}
            {busy && <Reloader phase={busy.phase} message={busy.message} />}
        </SettingsCtx.Provider>
    );
}
