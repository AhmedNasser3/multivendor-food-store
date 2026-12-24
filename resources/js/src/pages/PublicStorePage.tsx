import { createPortal } from "react-dom";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import { Art, gradient, useMoney } from "../components/PublicCards";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useFavorites } from "../hooks/useFavorites";
import axios from "../lib/axios";
import type { Product, PublicOffer, StoreFull } from "../lib/publicTypes";
import { ROUTES } from "../routes";
import I, { type IconName } from "./icons";
import { api, useCounts } from "../shop/api";
import "./store.css";

type Tab = "menu" | "offers" | "info";

const DAYS = [["الأحد", "Sunday"], ["الإثنين", "Monday"], ["الثلاثاء", "Tuesday"], ["الأربعاء", "Wednesday"], ["الخميس", "Thursday"], ["الجمعة", "Friday"], ["السبت", "Saturday"]];

// طلب واحد للمفضلة لكل الكروت
let wishCache: Promise<number[]> | null = null;
const wishIds = () => (wishCache ??= api<{ id: number }[]>("wishlist").then((l) => l.map((p) => p.id)).catch(() => []));
window.addEventListener("shop:changed", () => { wishCache = null; });

/** أزرار أضف للسلة / اشتري الآن / المفضلة، مع نافذة الأحجام والإضافات */
function Buy({ productId, offerId }: { productId?: number; offerId?: number }) {
    const { tx } = useSettings();
    const go = useNavigate();
    const [info, setInfo] = useState<any>();
    const [mode, setMode] = useState<"add" | "buy">("add");
    const [variant, setVariant] = useState<number>();
    const [opts, setOpts] = useState<number[]>([]);
    const [qty, setQty] = useState(1);
    const [saved, setSaved] = useState(false);
    const [msg, setMsg] = useState("");
    const money = (v: number) => `${(v / 100).toFixed(2)} ${tx({ ar: "ج.م", en: "EGP" })}`;
    const run = (fn: () => Promise<void>) => fn().catch((e) => setMsg(e.message));
    useEffect(() => { if (productId) wishIds().then((ids) => setSaved(ids.includes(productId))); }, [productId]);

    const open = (m: "add" | "buy") => run(async () => {
        setMsg("");
        const d = await api(offerId ? `offers/${offerId}` : `products/${productId}`);
        setMode(m);
        setVariant((d.variants.find((v: any) => v.is_default) ?? d.variants[0])?.id);
        setOpts([]);
        setQty(1);
        setInfo(d);
    });
    const confirm = () => run(async () => {
        const item = { product_id: productId, offer_id: offerId, variant_id: variant, quantity: qty, options: opts };
        const missing = info.groups.find((g: any) => g.is_required && !g.options.some((o: any) => opts.includes(o.id)));
        if (missing) return setMsg(`${tx({ ar: "اختار", en: "Choose" })}: ${missing.name}`);
        if (mode === "buy") return go(`/checkout/${info.product.store_id}`, { state: { buyNow: item } });
        await api("cart", "POST", item);
        setInfo(undefined);
        setMsg(tx({ ar: "اتضاف للسلة", en: "Added to cart" }));
    });
    const pick = (g: any, id: number) => {
        if (opts.includes(id)) return setOpts(opts.filter((x) => x !== id));
        const ids: number[] = g.options.map((o: any) => o.id);
        const base = g.max_select === 1 ? opts.filter((x) => !ids.includes(x)) : opts;
        if (base.filter((x) => ids.includes(x)).length < g.max_select) setOpts([...base, id]);
    };
    const choice = (key: number, on: boolean, name: string, extra: string, click: () => void) => (
        <button type="button" key={key} className={`sp-opt ${on ? "on" : ""}`} aria-pressed={on} onClick={click}>
            <span>{name}</span><b>{extra}</b>
        </button>
    );

    return (
        <div className="sp-buy">
            <button type="button" className="sp-add" onClick={() => open("add")}><I n="bag" size={17} />{tx({ ar: "أضف للسلة", en: "Add to cart" })}</button>
            <button type="button" className="sp-now" onClick={() => open("buy")}><I n="bolt" size={17} />{tx({ ar: "اشتري الآن", en: "Buy now" })}</button>
            {productId && <button type="button" className="sp-fav" aria-label={tx({ ar: "المفضلة", en: "Wishlist" })} aria-pressed={saved}
                onClick={() => run(async () => setSaved((await api(`wishlist/${productId}`, "POST")).saved))}>
                <I n="heart" fill={saved} />
            </button>}
            {msg && !info && <small role="status">{msg}</small>}
            {info && createPortal(
                <div className="sp-over" onClick={() => setInfo(undefined)}>
                    <div className="sp-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <div className="sp-head">
                            <h3>{info.product.name}</h3>
                            <button type="button" className="sp-fav" aria-label={tx({ ar: "إغلاق", en: "Close" })} onClick={() => setInfo(undefined)}><I n="x" /></button>
                        </div>
                        {info.variants.length > 0 && <h4>{tx({ ar: "الحجم", en: "Size" })}</h4>}
                        {info.variants.map((v: any) => choice(v.id, variant === v.id, v.name, money(v.price), () => setVariant(v.id)))}
                        {info.groups.map((g: any) => (
                            <div key={g.id}>
                                <h4>{g.name}{g.is_required ? " *" : ""}</h4>
                                {g.options.map((o: any) => choice(o.id, opts.includes(o.id), o.name, o.price_delta ? money(o.price_delta) : "", () => pick(g, o.id)))}
                            </div>
                        ))}
                        <div className="sp-head">
                            <span>{tx({ ar: "الكمية", en: "Quantity" })}</span>
                            <div className="sp-qty">
                                <button type="button" aria-label={tx({ ar: "نقص", en: "Decrease" })} onClick={() => setQty(Math.max(1, qty - 1))}><I n="minus" size={16} /></button>
                                <b>{qty}</b>
                                <button type="button" aria-label={tx({ ar: "زود", en: "Increase" })} onClick={() => setQty(Math.min(50, qty + 1))}><I n="plus" size={16} /></button>
                            </div>
                        </div>
                        {msg && <p role="alert">{msg}</p>}
                        <button type="button" className="sp-add sp-wide" onClick={confirm}>
                            {mode === "buy" ? tx({ ar: "متابعة للدفع", en: "Continue to checkout" }) : tx({ ar: "أضف للسلة", en: "Add to cart" })}
                        </button>
                    </div>
                </div>, document.body,
            )}
        </div>
    );
}

/** /s/:slug  و  /s/:slug/p/:product  و  /s/:slug/o/:offer */
export default function PublicStorePage() {
    const { slug = "", product: productSlug, offer: offerId } = useParams();
    const navigate = useNavigate();
    const { tx, lang } = useSettings();
    const { has, toggle } = useFavorites();
    const { user } = useAuth();
    const counts = useCounts(user?.email ?? user?.name);
    const money = useMoney();
    const [store, setStore] = useState<StoreFull | null>(null);
    const [error, setError] = useState<"" | "missing" | "failed">("");
    const [tab, setTab] = useState<Tab>("menu");
    const [query, setQuery] = useState("");
    const [note, setNote] = useState("");

    const load = useCallback(() => {
        setStore(null);
        setError("");
        axios.get(`/api/public/stores/${encodeURIComponent(slug)}`)
            .then((res) => (res.data?.data?.slug ? setStore(res.data.data) : setError("failed")))
            .catch((e) => setError(e?.response?.status === 404 ? "missing" : "failed"));
    }, [slug]);
    useEffect(() => {
        load();
        setTab("menu");
        setQuery("");
    }, [load]);
    useEffect(() => {
        window.scrollTo(0, 0);
        setNote("");
    }, [slug, productSlug, offerId]);

    const share = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) await navigator.share({ url });
            else {
                await navigator.clipboard.writeText(url);
                setNote(tx({ ar: "تم نسخ الرابط", en: "Link copied" }));
            }
        } catch {
            /* المستخدم قفل نافذة المشاركة */
        }
    };

    const shell = (content: ReactNode) => (
        <>
            <Header />
            <main className="w sp">{content}</main>
            {counts.cart > 0 && (
                <Link className="sp-cart" to={ROUTES.cart}>
                    <span className="sp-row"><I n="bag" />{tx({ ar: "عرض السلة", en: "View cart" })}</span>
                    <span>{counts.cart}</span>
                </Link>
            )}
            {note && <div className="toast" role="status">{note}</div>}
            <BottomNav />
        </>
    );
    const message = (text: string, retry = false) => shell(
        <div className="sp-box" style={{ textAlign: "center" }}>
            <p>{text}</p>
            {retry && <button type="button" className="sp-chip" onClick={load}>{tx({ ar: "حاول تاني", en: "Retry" })}</button>}
        </div>,
    );

    if (!store || store.slug !== slug)
        return error === "missing" ? message(tx({ ar: "المكان ده مش موجود", en: "Place not found" }))
            : error === "failed" ? message(tx({ ar: "تعذر التحميل", en: "Could not load" }), true)
            : shell(<><div className="sx-skel" style={{ height: 280, marginTop: 12 }} /><div className="sx-skel" /></>);

    const products = store.categories.flatMap((c) => c.products);
    const price = (p: Product) =>
        p.variants.length
            ? `${tx({ ar: "يبدأ من", en: "From" })} ${money(Math.min(...p.variants.map((v) => v.price)), store.currency)}`
            : money(p.price, store.currency);

    const whatsapp = (subject?: string) =>
        `https://wa.me/${store.whatsapp}${subject ? `?text=${encodeURIComponent(`${tx({ ar: "السلام عليكم، عايز أطلب", en: "Hello, I would like to order" })}: ${subject}\n${window.location.href}`)}` : ""}`;
    const map = store.latitude && store.longitude ? `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}` : null;

    const external = (href: string, icon: IconName, label: string, cls = "") => (
        <a className={`sp-act ${cls}`} href={href} target="_blank" rel="noopener noreferrer"><I n={icon} size={24} />{label}</a>
    );
    const contact = (subject?: string) => (
        <div className="sp-actions">
            {store.whatsapp && external(whatsapp(subject), "whatsapp", tx({ ar: "واتساب", en: "WhatsApp" }), "wa")}
            {store.phone && <a className="sp-act call" href={`tel:${store.phone}`}><I n="phone" size={24} />{tx({ ar: "اتصال", en: "Call" })}</a>}
            {map && external(map, "pin", tx({ ar: "الموقع", en: "Map" }))}
            <button type="button" className="sp-act" onClick={share}><I n="share" size={24} />{tx({ ar: "مشاركة", en: "Share" })}</button>
        </div>
    );

    const hero = (image: string | null, title: string, back: () => void, pills: ReactNode, logo?: string | null) => (
        <div className="sp-hero" style={{ background: image ? `linear-gradient(#0002,#000c),url("${encodeURI(image)}") center/cover,${gradient(slug)}` : gradient(slug) }}>
            <div className="sp-top">
                <button type="button" className="sp-glass" onClick={back} aria-label={tx({ ar: "رجوع", en: "Back" })}>
                    <span style={{ display: "grid", transform: lang === "ar" ? "scaleX(-1)" : undefined }}><I n="arrow" /></span>
                </button>
                <button type="button" className="sp-glass" onClick={() => { setNote(has(slug) ? tx({ ar: "المتجر اتشال من المفضلة", en: "Store removed" }) : tx({ ar: "المتجر اتحفظ في المفضلة", en: "Store saved" })); toggle(slug); }} aria-label={tx({ ar: "مفضلة المتجر", en: "Favorite store" })} aria-pressed={has(slug)}>
                    <I n="heart" fill={has(slug)} />
                </button>
            </div>
            <div>
                <div className="sp-row">
                    {logo && <img className="sp-logo" src={logo} alt="" />}
                    <h1>{title}</h1>
                </div>
                <div className="sp-pills">{pills}</div>
            </div>
        </div>
    );
    const pill = (icon: IconName, text: ReactNode) => <span className="sp-pill"><I n={icon} size={15} />{text}</span>;
    const line = (label: string, value: ReactNode, key: string | number = label) => (
        <div className="sp-ln" key={key}><span>{label}</span><b>{value}</b></div>
    );
    const card = (p: Product) => (
        <article className="sp-card" key={p.id} style={{ opacity: p.is_available ? 1 : 0.55 }}>
            <Link className="sp-pic" to={`/s/${slug}/p/${p.slug}`} aria-label={p.name}><Art seed={slug} src={p.image_url} height={150} /></Link>
            <Link className="sp-body" to={`/s/${slug}/p/${p.slug}`}>
                <h4>{p.name} {p.is_featured && <I n="flame" size={16} />}</h4>
                {p.description && <p>{p.description}</p>}
                <span className="sp-price">{price(p)}</span>
            </Link>
            {p.is_available ? <Buy productId={p.id} /> : <p>{tx({ ar: "غير متاح", en: "Unavailable" })}</p>}
        </article>
    );

    /* ---------- صفحة المنتج ---------- */
    if (productSlug) {
        const p = products.find((x) => x.slug === productSlug);
        if (!p) return message(tx({ ar: "المنتج ده مش موجود", en: "Product not found" }));
        return shell(
            <>
                {hero(p.image_url, p.name, () => navigate(`/s/${slug}`), <>
                    {pill("store", store.name)}
                    {p.prep_minutes ? pill("clock", `${p.prep_minutes} ${tx({ ar: "دقيقة", en: "min" })}`) : null}
                    {p.calories ? pill("flame", `${p.calories} ${tx({ ar: "سعرة", en: "kcal" })}`) : null}
                </>)}
                <div className="sp-box">
                    {p.description && <p>{p.description}</p>}
                    <p className="sp-price">{price(p)}</p>
                    {p.is_available ? <Buy key={p.id} productId={p.id} /> : <p>{tx({ ar: "غير متاح حاليًا", en: "Currently unavailable" })}</p>}
                </div>
                {p.variants.length > 0 && (
                    <div className="sp-box">
                        <h3>{tx({ ar: "الأحجام", en: "Sizes" })}</h3>
                        {p.variants.map((v) => line(v.name, money(v.price, store.currency), v.id))}
                    </div>
                )}
                {p.groups.map((g) => (
                    <div className="sp-box" key={g.id}>
                        <h3>{g.name} <small>({g.is_required ? tx({ ar: "إجباري", en: "Required" }) : tx({ ar: "اختياري", en: "Optional" })}, {tx({ ar: "لحد", en: "up to" })} {g.max_select})</small></h3>
                        {g.options.map((o) => line(o.name, o.price ? `+${money(o.price, store.currency)}` : tx({ ar: "مجانًا", en: "Free" }), o.id))}
                    </div>
                ))}
                {contact()}
            </>,
        );
    }

    /* ---------- صفحة العرض ---------- */
    if (offerId) {
        const o: PublicOffer | undefined = store.offers.find((x) => String(x.id) === offerId);
        if (!o) return message(tx({ ar: "العرض انتهى أو مش موجود", en: "This offer has ended" }));
        return shell(
            <>
                {hero(o.image_url, o.name, () => navigate(`/s/${slug}`), <>
                    {pill("store", store.name)}
                    {o.ends_at && pill("clock", `${tx({ ar: "ينتهي", en: "Ends" })} ${o.ends_at}`)}
                </>)}
                <div className="sp-box">
                    {o.description && <p>{o.description}</p>}
                    {o.items.map((item, i) => <div className="sp-ln" key={i}>{item}</div>)}
                    {o.original_price !== null && line(tx({ ar: "السعر الأصلي", en: "Was" }), <s>{money(o.original_price, store.currency)}</s>)}
                    {line(tx({ ar: "سعر العرض", en: "Offer price" }), <span className="sp-price">{money(o.final_price, store.currency)}</span>)}
                </div>
                <Buy key={o.id} offerId={o.id} />
                {contact(o.name)}
            </>,
        );
    }

    /* ---------- صفحة المتجر ---------- */
    const q = query.trim().toLowerCase();
    const sections = store.categories
        .map((c) => ({ ...c, products: c.products.filter((p) => p.name.toLowerCase().includes(q)) }))
        .filter((c) => c.products.length);
    const tabs: [Tab, string][] = [["menu", tx({ ar: "المنيو", en: "Menu" })], ["offers", tx({ ar: "العروض", en: "Offers" })], ["info", tx({ ar: "المعلومات", en: "Info" })]];
    const links = ([["Facebook", store.facebook_url], ["Instagram", store.instagram_url], ["TikTok", store.tiktok_url], [tx({ ar: "الموقع الإلكتروني", en: "Website" }), store.website_url], [store.email, store.email && `mailto:${store.email}`]] as [string, string | null][]).filter(([, url]) => url);
    const address = [store.address, store.area, store.city].filter(Boolean).join("، ");

    return shell(
        <>
            {hero(store.cover_url, store.name, () => navigate("/"), <>
                {store.is_open !== null && pill("clock", store.is_open && store.is_accepting ? tx({ ar: "مفتوح", en: "Open" }) : tx({ ar: "مقفول", en: "Closed" }))}
                {store.rating ? pill("star", `${store.rating} (${store.rating_count})`) : null}
                {pill("flame", `${store.prep_minutes} ${tx({ ar: "دقيقة", en: "min" })}`)}
                {store.delivery && pill("bike", tx({ ar: "دليفري", en: "Delivery" }))}
                {store.pickup && pill("bag", tx({ ar: "استلام", en: "Pickup" }))}
                {store.dine_in && pill("table", tx({ ar: "ترابيزات", en: "Dine in" }))}
            </>, store.logo_url)}
            {contact()}

            <div className="sp-tabs">
                {tabs.map(([key, label]) => <button key={key} type="button" className={tab === key ? "on" : ""} onClick={() => setTab(key)}>{label}</button>)}
            </div>

            {tab === "menu" && (
                <>
                    <label className="sp-search">
                        <I n="search" />
                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx({ ar: "ابحث في المنيو", en: "Search the menu" })} />
                    </label>
                    <div className="sp-chips">
                        {sections.map((c) => <button key={c.id} type="button" className="sp-chip" onClick={() => document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: "smooth" })}>{c.name}</button>)}
                    </div>
                    {!sections.length && <div className="sp-box">{tx({ ar: "مفيش أصناف", en: "No items found" })}</div>}
                    {sections.map((c) => (
                        <section key={c.id} id={`cat-${c.id}`} style={{ scrollMarginTop: 140 }}>
                            <h3 className="sp-title">{c.name}</h3>
                            {c.description && <p>{c.description}</p>}
                            <div className="sp-grid">{c.products.map(card)}</div>
                        </section>
                    ))}
                </>
            )}

            {tab === "offers" && (
                <div className="sp-grid" style={{ marginTop: 14 }}>
                    {!store.offers.length && <div className="sp-box">{tx({ ar: "لا توجد عروض حاليًا", en: "No offers right now" })}</div>}
                    {store.offers.map((o) => (
                        <div key={o.id}>
                        <Link className="sp-card" to={`/s/${slug}/o/${o.id}`}>
                            <span className="sp-pic"><Art seed={slug} src={o.image_url} height={150} /></span>
                            <span className="sp-body"><h4>{o.name}</h4><span className="sp-price">{money(o.final_price, store.currency)}</span></span>
                        </Link>
                            <Buy offerId={o.id} />
                        </div>
                    ))}
                </div>
            )}

            {tab === "info" && (
                <>
                    <div className="sp-box">
                        {address && line(tx({ ar: "العنوان", en: "Address" }), address)}
                        {!!store.min_order && line(tx({ ar: "الحد الأدنى", en: "Minimum order" }), money(store.min_order, store.currency))}
                        {store.delivery && line(tx({ ar: "رسوم التوصيل", en: "Delivery fee" }), money(store.delivery_fee, store.currency))}
                        {store.description && <p>{store.description}</p>}
                    </div>
                    {store.hours.length > 0 && (
                        <div className="sp-box">
                            <h3>{tx({ ar: "مواعيد العمل", en: "Opening hours" })}</h3>
                            {store.hours.map((h, i) => line(
                                tx({ ar: DAYS[h.day][0], en: DAYS[h.day][1] }),
                                h.is_closed || !h.opens_at ? tx({ ar: "إجازة", en: "Closed" }) : <span dir="ltr">{h.opens_at} - {h.closes_at}</span>,
                                i,
                            ))}
                        </div>
                    )}
                    {links.length > 0 && (
                        <div className="sp-actions" style={{ gridAutoFlow: "row", gridTemplateColumns: "repeat(2,1fr)" }}>
                            {links.map(([label, url]) => <a key={url} className="sp-act" href={url!} target="_blank" rel="noopener noreferrer"><I n="link" />{label}</a>)}
                        </div>
                    )}
                </>
            )}
        </>,
    );
}
