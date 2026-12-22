import {
    createContext,
    useCallback,
    useContext,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { EN } from "../admin/layout/en";

export type Lang = "ar" | "en";

const LANG_KEY = "sfra-admin-lang";

/* ================= محرك الترجمة (نفس منطق لوحة الإدارة الأصلية) =================
 * النص في الكود يفضل عربي، والترجمة بتتم وقت العرض بس — البيانات المخزّنة ما بتتغيّرش.
 * بيترجم العبارات المعروفة جوه أي نص (مثلاً "حذف القسم «مطعم»؟")، وبيضيف الجمع (store → stores).
 */
const AR = /[\u0600-\u06FF]/;
const AL = "\\u0600-\\u060B\\u060D-\\u061A\\u061C-\\u061E\\u0620-\\u06FF";
const escapeRx = (k: string) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const DICT = new RegExp(
    "(^|[^" +
        AL +
        "])(" +
        Object.keys(EN)
            .sort((a, b) => b.length - a.length)
            .map(escapeRx)
            .join("|") +
        ")(?![" +
        AL +
        "])",
    "g",
);

const CACHE = new Map<string, string>();

export function translate(s: string): string {
    if (!AR.test(s)) return s;
    const hit = CACHE.get(s);
    if (hit !== undefined) return hit;

    const units: Record<string, string> = { د: " min", س: " h", يوم: " d" };
    const r = s
        .replace(
            /قبل (\d+) (د|س|يوم)(?![\u0600-\u06FF])/g,
            (_m, n: string, u: string) => n + units[u] + " ago",
        )
        .replace(/تم تحديد (\d+)/g, "$1 selected")
        .replace(/طلب #/g, "Order #")
        .replace(DICT, (_m, p: string, k: string) => p + EN[k])
        .replace(
            /(^|[^\w.,])(\d[\d,.]*) (store|order|message|customer|published review)(?=\W|$)/g,
            (_m, p: string, n: string, w: string) =>
                p + n + " " + w + (n === "1" ? "" : "s"),
        )
        .replace(/،/g, ",")
        .replace(/؟/g, "?")
        .replace(/؛/g, ";")
        .replace(/«/g, "“")
        .replace(/»/g, "”");

    CACHE.set(s, r);
    return r;
}

/* ================= Context ================= */
interface LangCtx {
    lang: Lang;
    isEn: boolean;
    /** يترجم النص العربي للإنجليزي لو اللغة en، وإلا يرجّعه زي ما هو */
    t: (s: string) => string;
    setLang: (l: Lang) => void;
    toggleLang: () => void;
}

const Ctx = createContext<LangCtx | null>(null);

export function useAdminLang(): LangCtx {
    const v = useContext(Ctx);
    if (!v)
        throw new Error("useAdminLang must be used inside <AdminLangProvider>");
    return v;
}

function initialLang(): Lang {
    try {
        return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ar";
    } catch {
        return "ar";
    }
}

/**
 * بيلُفّ لوحة الأدمن بس. بيضبط lang/dir/title على <html> وهي مفتوحة،
 * ولما تخرج من الأدمن بيرجّع القيم اللي كانت قبل كده (فباقي الموقع ما يتأثرش).
 */
export function AdminLangProvider({ children }: { children: ReactNode }) {
    const [lang, setLangState] = useState<Lang>(initialLang);
    const prev = useRef<{ lang: string; dir: string; title: string } | null>(
        null,
    );

    useLayoutEffect(() => {
        const h = document.documentElement;
        if (!prev.current)
            prev.current = { lang: h.lang, dir: h.dir, title: document.title };
        h.lang = lang;
        h.dir = lang === "en" ? "ltr" : "rtl";
        document.title =
            lang === "en" ? "Safra Admin Panel" : "لوحة إدارة سفرة";
    }, [lang]);

    useLayoutEffect(
        () => () => {
            const p = prev.current;
            if (!p) return;
            const h = document.documentElement;
            h.lang = p.lang;
            h.dir = p.dir;
            document.title = p.title;
        },
        [],
    );

    const setLang = useCallback((l: Lang) => {
        setLangState(l);
        try {
            localStorage.setItem(LANG_KEY, l);
        } catch {
            /* ignore */
        }
    }, []);

    const value = useMemo<LangCtx>(
        () => ({
            lang,
            isEn: lang === "en",
            t: lang === "en" ? translate : (s: string) => s,
            setLang,
            toggleLang: () => setLang(lang === "en" ? "ar" : "en"),
        }),
        [lang, setLang],
    );

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
