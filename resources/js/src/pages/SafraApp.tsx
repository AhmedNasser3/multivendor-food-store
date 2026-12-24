import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import { Icon } from "../components/Icon";
import {
    Art,
    OfferTile,
    StoreRow,
    StoreTile,
    useMoney,
} from "../components/PublicCards";
import StoreTypeIcon from "../admin/components/StoreTypeIcon";
import type { PublicStoreType } from "../admin/hooks/usePublicStoreTypes";
import { useSettings } from "../context/SettingsContext";
import { useFavorites } from "../hooks/useFavorites";
import axios from "../lib/axios";
import type { PublicOffer, StoreCard } from "../lib/publicTypes";
import { ROUTES } from "../routes";
import type { Key } from "../i18n";

/** الواجهة الرئيسية: كل البيانات من الباك اند. */

type HomeProduct = {
    id: number;
    slug: string;
    name: string;
    image_url: string | null;
    price: number;
    currency: string;
    store: { slug: string; name: string };
};

// تصميم كل قسم (حسب name_en): لونه ووصفه
type Design = { colors: [string, string]; ar: string; en: string; key?: Key };

const DESIGNS: Record<string, Design> = {
    Restaurant: {
        colors: ["#F5751B", "#B81D12"],
        key: "svcFoodDesc",
        ar: "",
        en: "",
    },
    Café: {
        colors: ["#9A5226", "#3D1A08"],
        key: "svcCoffeeDesc",
        ar: "",
        en: "",
    },
    Grills: {
        colors: ["#E0341F", "#7A1408"],
        ar: "مشاوي على الفحم لين بابك",
        en: "Charcoal grills to your door",
    },
    Mandi: {
        colors: ["#D99200", "#6B3A05"],
        ar: "مندي على أصوله",
        en: "Authentic mandi",
    },
    "Traditional food": {
        colors: ["#B5451B", "#4A1808"],
        ar: "طعم البيت الأصيل",
        en: "Home-style classics",
    },
    "Fast food": {
        colors: ["#F5920B", "#9A3A06"],
        ar: "وجبتك توصلك بسرعة",
        en: "Your meal, fast",
    },
    Desserts: {
        colors: ["#C2416B", "#6E1836"],
        ar: "حلّي يومك",
        en: "Sweeten your day",
    },
    Supermarket: {
        colors: ["#2E9E5B", "#14532D"],
        ar: "مقاضي البيت كلها",
        en: "All your groceries",
    },
    Pharmacy: {
        colors: ["#2577C9", "#123F6D"],
        ar: "دواك يوصلك",
        en: "Medicine delivered",
    },
    Services: {
        colors: ["#6B5B95", "#36294F"],
        ar: "صنايعي وقت ما تحتاج",
        en: "Help when you need it",
    },
};

// لأي قسم جديد تضيفه من الأدمن ومالوش تصميم فوق
const FALLBACK_COLORS: [string, string][] = [
    ["#F26A1B", "#8E2A08"],
    ["#B0632F", "#5A2A0C"],
    ["#C92A16", "#5C0F08"],
];

const SOON_COLORS = [
    "#E0341F",
    "#F26A1B",
    "#E5A100",
    "#B0632F",
    "#F26A1B",
    "#E0341F",
];

// بيظبط مكان وحجم الأيقونة زي ملف الـ HTML
const SVC_CSS = `
.svm .svc-ic{position:absolute;top:18px;inset-inline-end:16px;width:58px;height:58px;transform:rotate(-8deg);transition:transform .35s}
.svm button:hover .svc-ic{transform:rotate(4deg) scale(1.1)}
.svm button .svc-ic svg{position:static;width:100%;height:100%;stroke-width:1.4;transform:none!important}
.svm button:last-child:nth-child(odd){grid-column:1/-1}
.soon button .svc-ic{display:flex}
.soon button .svc-ic svg{position:static;width:27px;height:27px}
`;

/* ---------- الأقسام من الأدمن ---------- */
// is_active = 1 كارت كبير، و is_active = 0 "قريباً"
type HomeType = Omit<PublicStoreType, "is_active"> & {
    is_active: number | string | boolean;
};

const isOn = (c: HomeType) => Number(c.is_active) === 1;

type Types = {
    items: HomeType[];
    status: "loading" | "error" | "ready";
    reload: () => void;
};

function useTypeName() {
    const { tx } = useSettings();
    return (c: HomeType) => tx({ ar: c.name, en: c.name_en || c.name });
}

function StoreTypes({
    types,
    onPick,
}: {
    types: Types;
    onPick: (id: number) => void;
}) {
    const { t, tx } = useSettings();
    const name = useTypeName();
    const { items, status, reload } = types;

    if (status === "loading") return <p>…</p>;
    if (status === "error")
        return (
            <button type="button" className="btn" onClick={reload}>
                {tx({
                    ar: "تعذر تحميل الأقسام، حاول تاني",
                    en: "Could not load categories, retry",
                })}
            </button>
        );

    const active = items.filter(isOn);
    const soon = items.filter((c) => !isOn(c));

    return (
        <>
            <style>{SVC_CSS}</style>

            <div className="svm">
                {active.map((c) => {
                    const design = DESIGNS[c.name_en ?? ""];
                    const [from, to] =
                        design?.colors ??
                        FALLBACK_COLORS[c.id % FALLBACK_COLORS.length];
                    return (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => onPick(c.id)}
                            style={{
                                background: `linear-gradient(150deg,${from},${to})`,
                            }}
                        >
                            <span className="svc-ic">
                                <StoreTypeIcon name={c.icon} size={58} />
                            </span>
                            <b>{name(c)}</b>
                            {design && (
                                <span>
                                    {design.key ? t(design.key) : tx(design)}
                                </span>
                            )}
                            <u>{t("orderNow")}</u>
                        </button>
                    );
                })}
            </div>

            {soon.length > 0 && (
                <div className="soon">
                    <h3>{t("soonTitle")}</h3>
                    <div>
                        {soon.map((c, i) => (
                            <button key={c.id} type="button">
                                <i
                                    style={
                                        {
                                            "--c": SOON_COLORS[
                                                i % SOON_COLORS.length
                                            ],
                                        } as CSSProperties
                                    }
                                >
                                    <span className="svc-ic">
                                        <StoreTypeIcon
                                            name={c.icon}
                                            size={27}
                                        />
                                    </span>
                                </i>
                                {name(c)}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}

/* ---------- الصفحة ---------- */
export default function SafraApp() {
    const { t, tx, epoch } = useSettings();
    const { has, toggle } = useFavorites();
    const money = useMoney();
    const typeName = useTypeName();
    const [typeId, setTypeId] = useState<number | null>(null);
    const [data, setData] = useState<{
        stores: (StoreCard & { type_id?: number | null })[];
        offers: PublicOffer[];
        store_types: HomeType[];
        products?: HomeProduct[];
    } | null>(null);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState("");
    const [go, setGo] = useState(true);

    const load = useCallback(() => {
        setFailed(false);
        axios
            .get("/api/public/home")
            .then((res) => {
                const body = res.data?.data ?? res.data;
                if (Array.isArray(body?.stores)) {
                    setData({
                        stores: body.stores,
                        offers: body.offers ?? [],
                        store_types: body.store_types ?? [],
                        products: body.products ?? [],
                    });
                } else {
                    console.log(
                        "HOME رد غير متوقع",
                        res.config.baseURL,
                        res.config.url,
                        res.data,
                    );
                    setFailed(true);
                }
            })
            .catch((e) => {
                console.log("HOME ERROR", e);
                setFailed(true);
            });
    }, []);
    useEffect(() => {
        load();
    }, [load]);

    // الأقسام كلها (المفعّل وغير المفعّل) جاية مع بيانات الرئيسية
    const types: Types = {
        items: data?.store_types ?? [],
        status: data ? "ready" : failed ? "error" : "loading",
        reload: load,
    };

    // إعادة أنيميشن الدخول بعد كل ريلود (تبديل لغة/وضع)
    useEffect(() => {
        setGo(true);
        const id = window.setTimeout(() => setGo(false), 1300);
        return () => window.clearTimeout(id);
    }, [epoch]);

    const activeTypes = types.items.filter(isOn);
    const activeIds = new Set(activeTypes.map((c) => c.id));

    // متاجر الأقسام "قريباً" مش بتظهر
    const all = (data?.stores ?? []).filter(
        (s) => s.type_id == null || activeIds.has(s.type_id),
    );

    const isOpen = (s: StoreCard) => s.is_open === true && !!s.is_accepting;
    // المفتوح الأول، وبعدين الأعلى تقييم
    const byBest = (a: StoreCard, b: StoreCard) =>
        Number(isOpen(b)) - Number(isOpen(a)) ||
        (b.rating ?? 0) - (a.rating ?? 0);

    // أقسام الواجهة: أكتر 3 أقسام فيها متاجر مفتوحة
    const featured = activeTypes
        .map((type) => {
            const list = all.filter((s) => s.type_id === type.id).sort(byBest);
            return { type, list, open: list.filter(isOpen).length };
        })
        .filter((x) => x.list.length > 0)
        .sort((a, b) => b.open - a.open || b.list.length - a.list.length)
        .slice(0, 3);

    // القسم المختار، ولو "الكل" يبقى أقسام الواجهة بس
    const shownIds = new Set(
        typeId === null ? featured.map((x) => x.type.id) : [typeId],
    );
    // لو المتاجر مالهاش أقسام خالص، اعرضها كلها
    const inShown = (s: (typeof all)[number]) =>
        featured.length === 0 || (s.type_id != null && shownIds.has(s.type_id));

    const pool = all.filter(inShown);
    const top = [...pool]
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, 6);
    const slugs = new Set(pool.map((s) => s.slug));
    const products = (data?.products ?? [])
        .filter((p) => slugs.has(p.store.slug))
        .slice(0, 12);
    const offers = (data?.offers ?? []).filter(
        (o) => typeId === null || slugs.has(o.store.slug),
    );

    const pickType = (id: number) => {
        setTypeId(id);
        document
            .getElementById("places")
            ?.scrollIntoView({ behavior: "smooth" });
    };

    // البحث بيدور في كل الأقسام المفعّلة (أو القسم المختار)
    const q = query.trim().toLowerCase();
    const stores = (typeId === null && q ? all : pool)
        .filter((s) =>
            [s.name, s.city, s.area].join(" ").toLowerCase().includes(q),
        )
        .sort(byBest);
    const grouped = typeId === null && !q && featured.length > 0;

    const storeList = (list: typeof all) => (
        <div className="list">
            {list.map((s) => (
                <StoreRow
                    key={s.slug}
                    s={s}
                    fav={has(s.slug)}
                    onFav={() => toggle(s.slug)}
                />
            ))}
        </div>
    );

    return (
        <>
            <Header />

            <main id="app" className={`w ${go ? "go" : ""}`.trim()}>
                <div className="hero">
                    <div>
                        <h2>
                            {t("heroTitle")} <Icon n="gift" />
                        </h2>
                        <p>{t("heroSub")}</p>
                        <b>{t("points", { n: 0 })}</b>
                    </div>
                    <Link className="btn lt" to={ROUTES.games}>
                        {t("play")}
                    </Link>
                </div>

                <section className="sec">
                    <div className="sh">
                        <h2>{t("whatToday")}</h2>
                    </div>
                    <StoreTypes types={types} onPick={pickType} />
                </section>

                <section className="sec">
                    <div className="sh">
                        <h2>{t("latestOffers")}</h2>
                    </div>
                    {offers.length ? (
                        <div className="hs">
                            {offers.map((o) => (
                                <OfferTile key={o.id} o={o} />
                            ))}
                        </div>
                    ) : (
                        <div className="box">
                            {tx({
                                ar: "مفيش عروض دلوقتي",
                                en: "No offers right now",
                            })}
                        </div>
                    )}
                </section>

                {activeTypes.length > 0 && (
                    <div className="chips">
                        <button
                            type="button"
                            className={`chip ${typeId === null ? "on" : ""}`}
                            onClick={() => setTypeId(null)}
                        >
                            {tx({ ar: "الكل", en: "All" })}
                        </button>
                        {activeTypes.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                className={`chip ${typeId === c.id ? "on" : ""}`}
                                onClick={() => setTypeId(c.id)}
                            >
                                {typeName(c)}
                            </button>
                        ))}
                    </div>
                )}

                {top.length > 0 && (
                    <section className="sec">
                        <div className="sh">
                            <h2>{t("topRated")}</h2>
                        </div>
                        <div className="hs">
                            {top.map((s) => (
                                <StoreTile key={s.slug} s={s} />
                            ))}
                        </div>
                    </section>
                )}

                {products.length > 0 && (
                    <section className="sec">
                        <div className="sh">
                            <h2>{t("trending")}</h2>
                        </div>
                        <div className="hs">
                            {products.map((p) => (
                                <Link
                                    key={p.id}
                                    className="card"
                                    style={{ width: 170 }}
                                    to={`/s/${p.store.slug}/p/${p.slug}`}
                                >
                                    <Art
                                        seed={p.store.slug}
                                        src={p.image_url}
                                    />
                                    <div className="bd">
                                        <h3 style={{ fontSize: 14.5 }}>
                                            {p.name}
                                        </h3>
                                        <div className="mt">
                                            <span>{p.store.name}</span>
                                        </div>
                                        <b className="rt">
                                            {money(p.price, p.currency)}
                                        </b>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                <section className="sec" id="places">
                    <div
                        className="sh"
                        hidden={grouped}
                        style={grouped ? { display: "none" } : undefined}
                    >
                        <h2>
                            {typeId === null
                                ? t("allPlaces")
                                : activeTypes
                                      .filter((c) => c.id === typeId)
                                      .map(typeName)}
                        </h2>
                    </div>
                    <label className="sb" style={{ marginBottom: 12 }}>
                        <Icon n="search" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={tx({
                                ar: "ابحث باسم المكان أو المنطقة",
                                en: "Search by name or area",
                            })}
                            aria-label={tx({ ar: "بحث", en: "Search" })}
                        />
                    </label>
                    {failed && (
                        <button type="button" className="btn" onClick={load}>
                            {tx({
                                ar: "تعذر التحميل، حاول تاني",
                                en: "Could not load, retry",
                            })}
                        </button>
                    )}
                    {!data && !failed && <div className="empty">…</div>}
                    {data && !grouped && !stores.length && (
                        <div className="empty">
                            {tx({ ar: "مفيش أماكن", en: "No places found" })}
                        </div>
                    )}
                    {!grouped && storeList(stores)}
                </section>

                {grouped &&
                    featured.map(({ type, list }) => (
                        <section className="sec" key={type.id}>
                            <div className="sh">
                                <h2>{typeName(type)}</h2>
                                <button
                                    type="button"
                                    onClick={() => pickType(type.id)}
                                    style={{
                                        fontWeight: 600,
                                        fontSize: 13,
                                        color: "var(--b5)",
                                    }}
                                >
                                    {tx({ ar: "عرض الكل", en: "View all" })}
                                </button>
                            </div>
                            {storeList(list.slice(0, 6))}
                        </section>
                    ))}
            </main>

            <BottomNav />
        </>
    );
}
