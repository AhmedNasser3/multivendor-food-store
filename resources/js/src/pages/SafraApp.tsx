import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useMoney } from "../components/PublicCards";
import { useFavorites } from "../hooks/useFavorites";
import { api } from "../shop/api";
import { useCart } from "../shop/cartStore";
import axios from "../lib/axios";
import { mountSafra, type HomeData } from "./legacy";
import OptionsSheet from "../shop/OptionsSheet";
import { useSheet } from "../shop/history";
import { useTx } from "../shop/api";
import "../shop/ui.css";

const LUCIDE =
    "https://cdn.jsdelivr.net/npm/lucide@0.468.0/dist/umd/lucide.min.js";

/** مفتاح المنتج زي ما legacy بيكتبه في data-k */
const keyOf = (p: any) => `${p.name}|${p.store?.name}`;

/** آخر بيانات للرئيسية: الرجوع ليها يبقى فوري */
let homeCache: HomeData | null = null;

/** الواجهة + الهيدر بتصميم ملف الـ HTML، وبيانات الباك اند المتاحة */
export default function SafraApp() {
    const root = useRef<HTMLDivElement>(null);
    const page = useRef<ReturnType<typeof mountSafra> | null>(null);
    // منتجات الرئيسية
    const catalog = useRef(new Map<string, any>());
    const [ready, setReady] = useState(false);
    const [opened, setOpened] = useState<any>(null);
    const navigate = useNavigate();
    const { pathname, hash, key: locationKey } = useLocation();
    const { lang, theme, toggleLang, toggleTheme } = useSettings();
    const { user, loading, logout } = useAuth();
    const money = useMoney();
    const { count: cartCount } = useCart();
    const { has, toggle } = useFavorites();
    const [data, setData] = useState<HomeData | null>(homeCache);
    const [failed, setFailed] = useState(false);
    const sheet = useSheet();
    const { tx } = useTx();
    // المنتجات المفضلة من قاعدة البيانات
    const [saved, setSaved] = useState<Set<number>>(new Set());
    const owner = user?.email ?? user?.name ?? "";

    useEffect(() => {
        if (!owner) return setSaved(new Set());
        let off = false;
        const load = () =>
            api<{ id: number }[]>("wishlist")
                .then((l) => !off && setSaved(new Set(l.map((p) => p.id))))
                .catch((e) => console.warn("تعذر تحميل المفضلة", e));
        load();
        window.addEventListener("shop:changed", load);
        return () => {
            off = true;
            window.removeEventListener("shop:changed", load);
        };
    }, [owner]);

    const toggleProduct = async (id: number) => {
        if (loading) return;
        if (!user) return navigate("/login");
        try {
            const r = await api<{ saved: boolean }>(`wishlist/${id}`, "POST");
            setSaved((old) => {
                const next = new Set(old);
                if (r.saved) next.add(id);
                else next.delete(id);
                return next;
            });
            window.dispatchEvent(new Event("shop:changed"));
        } catch {
            alert("تعذر حفظ المفضلة، حاول تاني");
        }
    };

    const current = {
        navigate,
        toggleLang,
        toggleTheme,
        user,
        logout,
        toggleProduct,
        toggleStore: toggle,
        hasStore: has,
        openSheet: sheet.open,
    };
    const actions = useRef(current);
    actions.current = current;

    useEffect(() => {
        const el = root.current!;
        // كل الضغطات المهمة بتروح للصفحات الحقيقية قبل ما legacy يشوفها
        const onClick = (e: MouseEvent) => {
            const hit = (s: string) => (e.target as Element).closest(s);
            const a = actions.current;
            const stop = () => {
                e.preventDefault();
                e.stopImmediatePropagation();
            };
            const open = (path: string) => {
                stop();
                el.querySelector("#ov")?.classList.remove("on");
                const sug = el.querySelector("#sug");
                if (sug) sug.innerHTML = "";
                // لو فيه قائمة مفتوحة بنستبدل خطوتها بدل ما نزود خطوة فاضية
                a.navigate(path, {
                    replace: !!window.history.state?.overlay,
                });
            };
            // السلة من أي مكان: صفحة السلة الحقيقية
            if (hit('#cart, [data-x="cart"]')) return open("/cart");
            // منتجات legacy التجريبية ما تدخلش السلة
            if (hit('[data-add], [data-x="put"]')) {
                stop();
                alert("ده منتج تجريبي، اختار منتج من مطعم حقيقي");
                return;
            }
            const heart = hit("[data-fav]");
            if (heart) {
                stop();
                const slug = heart.getAttribute("data-slug");
                if (slug) return void a.toggleStore(slug);
                const k = heart.closest("[data-k]")?.getAttribute("data-k");
                const p = k ? catalog.current.get(k) : null;
                if (p) void a.toggleProduct(p.id);
                return;
            }
            const prod = hit("[data-prod]");
            if (prod) {
                stop();
                const k =
                    prod.getAttribute("data-k") ??
                    `${prod.querySelector("b")?.textContent}|${prod.querySelector("span")?.textContent}`;
                const p = catalog.current.get(k);
                if (!p) return;
                // زرار + يفتح الأحجام والإضافات، والكارت يفتح صفحة المنتج
                if (!hit(".add") && p.slug && p.store?.slug)
                    return open(`/s/${p.store.slug}/p/${p.slug}`);
                const sug = el.querySelector("#sug");
                if (sug) sug.innerHTML = "";
                setOpened(p);
                a.openSheet();
                return;
            }
            const store = hit("[data-store]")?.getAttribute("data-store");
            if (store) return open(`/s/${store}`);

            const to =
                (window.location.pathname !== "/" && hit("header .logo")
                    ? "/"
                    : null) ??
                (hit('#wish, [data-link="المفضلة"]') ? "/wishlist" : null) ??
                hit("[data-to]")?.getAttribute("data-to") ??
                (hit('[data-link="طلباتي"]') ? "/orders" : null);
            if (to) return open(to);
            const signOut =
                hit('[data-link="تسجيل الخروج"]') || (a.user && hit("#slog"));
            const run = signOut
                ? () =>
                      void a
                          .logout("customer")
                          .catch(() => alert("تعذر تسجيل الخروج، حاول تاني"))
                : hit("#login, #slog")
                  ? () => a.navigate("/login")
                  : hit("#snew")
                    ? () => a.navigate("/register")
                    : hit("[data-reg]")
                      ? () => a.navigate("/store/register")
                      : hit("#lang")
                        ? a.toggleLang
                        : hit("#theme")
                          ? a.toggleTheme
                          : null;
            if (!run) return;
            stop();
            run();
        };
        window.addEventListener("click", onClick, true);

        let off = false;
        const start = () => {
            if (off) return;
            page.current = mountSafra(el);
            setReady(true);
        };
        if ("lucide" in window) start();
        else {
            const s = document.createElement("script");
            s.src = LUCIDE;
            s.onload = start;
            s.onerror = start; // من غير أيقونات أحسن من صفحة فاضية
            document.head.appendChild(s);
        }
        return () => {
            off = true;
            window.removeEventListener("click", onClick, true);
            page.current?.destroy();
            page.current = null;
        };
    }, []);

    useEffect(() => {
        if (ready) page.current?.apply(lang, theme);
    }, [ready, lang, theme]);

    // الهيدر والقائمة بيعرضوا المستخدم الحقيقي
    useEffect(() => {
        if (ready && !loading) page.current?.setUser(user);
    }, [ready, loading, user]);

    useEffect(() => {
        axios
            .get("/api/public/home")
            .then((res) => {
                const b = res.data?.data ?? res.data;
                if (!Array.isArray(b?.stores))
                    return setFailed(true);
                setData((homeCache = {
                    stores: b.stores,
                    offers: b.offers ?? [],
                    store_types: b.store_types ?? [],
                    products: b.products ?? [],
                }));
            })
            .catch((e) => {
                console.warn("تعذر تحميل بيانات الرئيسية", e);
                setFailed(true);
            });
    }, []);

    useEffect(() => {
        if (!ready || !data) return;
        data.products.forEach((p) => catalog.current.set(keyOf(p), p));
        const offers = data.offers.map((o: any) =>
            o.final_price == null
                ? o
                : {
                      ...o,
                      title: o.title ?? o.name,
                      price: o.final_price / 100,
                      old_price: o.original_price
                          ? o.original_price / 100
                          : undefined,
                  },
        );
        page.current?.setData(
            { ...data, offers },
            (slug) => actions.current.hasStore(slug),
            money,
        );
        // legacy كاتب العملة ثابتة في كروت العروض
        const swap = (n: Node) => {
            if (n.nodeType === 3)
                n.nodeValue = n.nodeValue!.replace("ر.س", "ج.م");
            else n.childNodes.forEach(swap);
        };
        root.current?.querySelectorAll("#offers .card[data-live]").forEach(swap);
    }, [ready, data]);

    // تلوين قلوب المنتجات والمطاعم المحفوظة (بعد الرسم)
    useEffect(() => {
        if (!ready) return;
        root.current
            ?.querySelectorAll(".card[data-prod][data-k]")
            .forEach((c) => {
                const p = catalog.current.get(c.getAttribute("data-k")!);
                c.querySelector(".fav")?.classList.toggle(
                    "on",
                    !!p && saved.has(p.id),
                );
            });
        root.current
            ?.querySelectorAll(".fav[data-slug]")
            .forEach((f) =>
                f.classList.toggle("on", has(f.getAttribute("data-slug")!)),
            );
    }, [ready, data, saved, has]);

    // عداد السلة من الباك اند، والقلب = المنتجات المحفوظة
    useEffect(() => {
        if (ready)
            page.current?.setCounts({ cart: cartCount, wishlist: saved.size });
    }, [ready, cartCount, saved]);

    // زرار الرجوع يقفل القائمة الجانبية أو نافذة legacy بس
    useEffect(() => {
        if (!ready) return;
        const el = root.current!;
        const layers = () =>
            [
                [el.querySelector("#ov"), "on"],
                [el.querySelector("#side"), "show"],
            ] as const;
        const sync = () => {
            const shown = layers().some(([n, c]) => n?.classList.contains(c));
            const pushed = window.history.state?.overlay;
            if (shown && !pushed)
                window.history.pushState(
                    { ...window.history.state, overlay: true },
                    "",
                );
            else if (!shown && pushed) window.history.back();
        };
        const onBack = () =>
            layers().forEach(([n, c]) => n?.classList.remove(c));
        const watcher = new MutationObserver(sync);
        layers().forEach(
            ([n]) =>
                n && watcher.observe(n, { attributeFilter: ["class"] }),
        );
        window.addEventListener("popstate", onBack);
        return () => {
            watcher.disconnect();
            window.removeEventListener("popstate", onBack);
        };
    }, [ready]);

    // روابط /#places و /#offers
    useEffect(() => {
        if (!ready || pathname !== "/") return;
        if (hash !== "#places" && hash !== "#offers") return;
        const timer = window.setTimeout(
            () =>
                root.current
                    ?.querySelector(hash)
                    ?.closest(".sec")
                    ?.scrollIntoView({ behavior: "smooth" }),
            100,
        );
        return () => window.clearTimeout(timer);
    }, [ready, data, pathname, hash, locationKey]);

    return (
        <>
            <div
                ref={root}
                className={[
                    !data && !failed && "home-loading",
                    loading && "auth-loading",
                ]
                    .filter(Boolean)
                    .join(" ")}
            />
            {sheet.isOpen && opened && (
                <OptionsSheet
                    path={`products/${opened.id}`}
                    submitLabel={tx("أضف للسلة", "Add to cart")}
                    onClose={sheet.close}
                    onSubmit={async (c) => {
                        if (!user) return navigate("/login");
                        await api("cart", "POST", {
                            product_id: opened.id,
                            ...c,
                        });
                    }}
                />
            )}
        </>
    );
}
