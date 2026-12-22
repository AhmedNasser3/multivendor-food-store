import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import { Heart, Icon } from "../components/Icon";
import { Art, OfferTile, StoreMeta, gradient, useMoney } from "../components/PublicCards";
import { useSettings } from "../context/SettingsContext";
import { useFavorites } from "../hooks/useFavorites";
import axios from "../lib/axios";
import type { Product, PublicOffer, StoreFull } from "../lib/publicTypes";

type Tab = "menu" | "offers" | "gallery" | "info";

const DAYS = [
    ["الأحد", "Sunday"], ["الإثنين", "Monday"], ["الثلاثاء", "Tuesday"], ["الأربعاء", "Wednesday"],
    ["الخميس", "Thursday"], ["الجمعة", "Friday"], ["السبت", "Saturday"],
];

const bleed = { marginInline: -16, paddingInline: 16 };

/** الهيدر الكبير بصورة الخلفية */
function Cover({ seed, image, title, onBack, fav, onFav, onShare, children }: {
    seed: string;
    image: string | null;
    title: string;
    onBack: () => void;
    fav?: boolean;
    onFav?: () => void;
    onShare: () => void;
    children?: ReactNode;
}) {
    const { t, tx } = useSettings();
    const background = image
        ? `linear-gradient(rgba(30,15,8,.25),rgba(30,15,8,.85)),url("${encodeURI(image)}") center/cover,${gradient(seed)}`
        : gradient(seed);
    return (
        <div className="cv" style={{ ...bleed, background }}>
            <div className="tp">
                <button type="button" className="ib" onClick={onBack} aria-label={tx({ ar: "رجوع", en: "Back" })}>
                    <Icon n="back" />
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="ib" onClick={onShare} aria-label={tx({ ar: "مشاركة", en: "Share" })}>
                        <Icon n="share" />
                    </button>
                    {onFav && (
                        <button type="button" className="ib" onClick={onFav} aria-label={t("favorite")} aria-pressed={fav}>
                            <Heart on={!!fav} />
                        </button>
                    )}
                </div>
            </div>
            <h1>{title}</h1>
            {children}
        </div>
    );
}

/** /s/:slug  و  /s/:slug/p/:product  و  /s/:slug/o/:offer */
export default function PublicStorePage() {
    const { slug = "", product: productSlug, offer: offerId } = useParams();
    const navigate = useNavigate();
    const { tx, epoch } = useSettings();
    const { has, toggle } = useFavorites();
    const money = useMoney();
    const [store, setStore] = useState<StoreFull | null>(null);
    const [error, setError] = useState<"" | "missing" | "failed">("");
    const [tab, setTab] = useState<Tab>("menu");
    const [note, setNote] = useState("");
    const [go, setGo] = useState(true);

    const load = useCallback(() => {
        setStore(null);
        setError("");
        axios.get(`/api/public/stores/${encodeURIComponent(slug)}`)
            .then((res) => {
                if (res.data?.data?.slug) setStore(res.data.data);
                else setError("failed");
            })
            .catch((e) => setError(e?.response?.status === 404 ? "missing" : "failed"));
    }, [slug]);
    useEffect(() => {
        load();
        setTab("menu");
    }, [load]);

    useEffect(() => {
        window.scrollTo(0, 0);
        setNote("");
        setGo(true);
        const id = window.setTimeout(() => setGo(false), 1300);
        return () => window.clearTimeout(id);
    }, [epoch, slug, productSlug, offerId]);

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
            <main id="app" className={`w ${go ? "go" : ""}`.trim()}>{content}</main>
            {note && <div className="toast" role="status">{note}</div>}
            <BottomNav />
        </>
    );

    const empty = (text: string, icon = "receipt") => (
        <div className="empty"><em><Icon n={icon} /></em>{text}</div>
    );

    if (!store || store.slug !== slug)
        return shell(
            error === "missing" ? empty(tx({ ar: "المكان ده مش موجود", en: "Place not found" }), "store")
            : error === "failed" ? (
                <div className="empty">
                    <button type="button" className="btn" onClick={load}>
                        {tx({ ar: "تعذر التحميل، حاول تاني", en: "Could not load, retry" })}
                    </button>
                </div>
            ) : <div className="empty">…</div>,
        );

    const products = store.categories.flatMap((c) => c.products);
    const price = (p: Product) =>
        p.variants.length
            ? `${tx({ ar: "يبدأ من", en: "From" })} ${money(Math.min(...p.variants.map((v) => v.price)), store.currency)}`
            : money(p.price, store.currency);

    const whatsapp = (subject?: string) => {
        const text = subject
            ? `?text=${encodeURIComponent(`${tx({ ar: "السلام عليكم، عايز أطلب", en: "Hello, I would like to order" })}: ${subject}\n${window.location.href}`)}`
            : "";
        return store.whatsapp ? `https://wa.me/${store.whatsapp}${text}` : null;
    };

    const contact = (subject?: string) => (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            {store.whatsapp && (
                <a className="btn w100" href={whatsapp(subject)!} target="_blank" rel="noopener noreferrer"
                    style={{ background: "#128C4A" }}>
                    {subject ? tx({ ar: "اطلب على الواتساب", en: "Order on WhatsApp" }) : tx({ ar: "راسلنا واتساب", en: "WhatsApp us" })}
                </a>
            )}
            {store.phone && (
                <a className="btn ol w100" href={`tel:${store.phone}`}>
                    {tx({ ar: "اتصل", en: "Call" })} <span dir="ltr">{store.phone}</span>
                </a>
            )}
        </div>
    );

    const back = () => navigate(`/s/${slug}`);

    /* ---------- صفحة المنتج ---------- */
    if (productSlug) {
        const p = products.find((x) => x.slug === productSlug);
        if (!p) return shell(empty(tx({ ar: "المنتج ده مش موجود", en: "Product not found" })));
        return shell(
            <>
                <Cover seed={slug} image={p.image_url} title={p.name} onBack={back} onShare={share}>
                    <div className="mt">
                        <span>{store.name}</span>
                        {p.prep_minutes ? <span><Icon n="clock" /> {p.prep_minutes} {tx({ ar: "دقيقة", en: "min" })}</span> : null}
                        {p.calories ? <span>{p.calories} {tx({ ar: "سعرة", en: "kcal" })}</span> : null}
                    </div>
                </Cover>
                <div className="box">
                    {p.description && <p>{p.description}</p>}
                    <div className="ln t"><span>{tx({ ar: "السعر", en: "Price" })}</span><span className="gr">{price(p)}</span></div>
                    {!p.is_available && <p style={{ color: "var(--b7)" }}>{tx({ ar: "غير متاح حاليًا", en: "Currently unavailable" })}</p>}
                </div>
                {p.variants.length > 0 && (
                    <div className="box">
                        <h3>{tx({ ar: "الأحجام", en: "Sizes" })}</h3>
                        {p.variants.map((v) => (
                            <div className="ln" key={v.id}><span>{v.name}</span><b>{money(v.price, store.currency)}</b></div>
                        ))}
                    </div>
                )}
                {p.groups.map((g) => (
                    <div className="box" key={g.id}>
                        <h3>{g.name}</h3>
                        <p className="mt">
                            {g.is_required ? tx({ ar: "إجباري", en: "Required" }) : tx({ ar: "اختياري", en: "Optional" })}
                            {" · "}{tx({ ar: "لحد", en: "up to" })} {g.max_select}
                        </p>
                        {g.options.map((o) => (
                            <div className="ln" key={o.id}>
                                <span>{o.name}</span>
                                <b>{o.price ? `+${money(o.price, store.currency)}` : tx({ ar: "مجانًا", en: "Free" })}</b>
                            </div>
                        ))}
                    </div>
                ))}
                {contact(p.is_available ? p.name : undefined)}
            </>,
        );
    }

    /* ---------- صفحة العرض ---------- */
    if (offerId) {
        const o: PublicOffer | undefined = store.offers.find((x) => String(x.id) === offerId);
        if (!o) return shell(empty(tx({ ar: "العرض انتهى أو مش موجود", en: "This offer has ended" }), "flame"));
        return shell(
            <>
                <Cover seed={slug} image={o.image_url} title={o.name} onBack={back} onShare={share}>
                    <div className="mt">
                        <span>{store.name}</span>
                        {o.ends_at && <span><Icon n="clock" /> {tx({ ar: "ينتهي", en: "Ends" })} {o.ends_at}</span>}
                    </div>
                </Cover>
                <div className="box">
                    {o.description && <p>{o.description}</p>}
                    <h3>{tx({ ar: "العرض فيه", en: "Includes" })}</h3>
                    {o.items.map((item, i) => <div className="ln" key={i}><span>{item}</span></div>)}
                    {o.original_price !== null && (
                        <div className="ln"><span>{tx({ ar: "السعر الأصلي", en: "Was" })}</span><s>{money(o.original_price, store.currency)}</s></div>
                    )}
                    <div className="ln t"><span>{tx({ ar: "سعر العرض", en: "Offer price" })}</span><span className="gr">{money(o.final_price, store.currency)}</span></div>
                </div>
                {contact(o.name)}
            </>,
        );
    }

    /* ---------- صفحة المتجر ---------- */
    const tabs: [Tab, string][] = [
        ["menu", tx({ ar: "المنيو", en: "Menu" })],
        ["offers", tx({ ar: "العروض", en: "Offers" })],
        ["gallery", tx({ ar: "الصور", en: "Photos" })],
        ["info", tx({ ar: "المعلومات", en: "Info" })],
    ];
    const photos = products.filter((p) => p.image_url);
    const address = [store.address, store.area, store.city].filter(Boolean).join("، ");
    const rows: [string, string][] = [
        [tx({ ar: "العنوان", en: "Address" }), address],
        [tx({ ar: "التحضير", en: "Preparation" }), `${store.prep_minutes} ${tx({ ar: "دقيقة تقريبًا", en: "min" })}`],
        [tx({ ar: "الحد الأدنى", en: "Minimum order" }), store.min_order ? money(store.min_order, store.currency) : ""],
        [tx({ ar: "التوصيل", en: "Delivery" }), store.delivery ? money(store.delivery_fee, store.currency) : ""],
        [tx({ ar: "استلام من المكان", en: "Pickup" }), store.pickup ? tx({ ar: "متاح", en: "Yes" }) : ""],
        [tx({ ar: "أكل في المكان", en: "Dine in" }), store.dine_in ? tx({ ar: "متاح", en: "Yes" }) : ""],
    ];
    const links: [string, string | null][] = [
        ["Facebook", store.facebook_url],
        ["Instagram", store.instagram_url],
        ["TikTok", store.tiktok_url],
        [tx({ ar: "الموقع", en: "Website" }), store.website_url],
        [tx({ ar: "الخريطة", en: "Map" }),
            store.latitude && store.longitude
                ? `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}`
                : null],
    ];

    return shell(
        <>
            <Cover seed={slug} image={store.cover_url} title={store.name} onBack={() => navigate("/")}
                onShare={share} fav={has(slug)} onFav={() => toggle(slug)}>
                {store.logo_url && (
                    <img src={store.logo_url} alt=""
                        style={{ width: 58, height: 58, borderRadius: 16, objectFit: "cover", marginTop: 8 }} />
                )}
                <StoreMeta s={store} />
                {store.description && <div className="mt"><span>{store.description}</span></div>}
            </Cover>

            <div className="tb" style={bleed}>
                {tabs.map(([key, label]) => (
                    <button key={key} type="button" className={tab === key ? "on" : ""} onClick={() => setTab(key)}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "menu" && (
                <>
                    {!products.length && empty(tx({ ar: "المنيو لسه ما اتضافش", en: "No menu yet" }), "utensils")}
                    {store.categories.length > 1 && (
                        <div className="chips">
                            {store.categories.map((c) => (
                                <button key={c.id} type="button" className="chip"
                                    onClick={() => document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: "smooth" })}>
                                    {c.name}
                                </button>
                            ))}
                        </div>
                    )}
                    {store.categories.map((c) => (
                        <section key={c.id} id={`cat-${c.id}`} style={{ scrollMarginTop: 80 }}>
                            <h3 className="gh">{c.name}</h3>
                            {c.description && <p className="mt">{c.description}</p>}
                            {c.products.map((p) => (
                                <Link key={p.id} className="mi" to={`/s/${slug}/p/${p.slug}`}
                                    style={{ opacity: p.is_available ? 1 : 0.55 }}>
                                    <Art seed={slug} src={p.image_url} />
                                    <div className="tx">
                                        <h4>{p.name} {p.is_featured && <Icon n="flame" />}</h4>
                                        {p.description && <p>{p.description}</p>}
                                        <b>{price(p)}</b>
                                        {!p.is_available && <p>{tx({ ar: "غير متاح", en: "Unavailable" })}</p>}
                                    </div>
                                </Link>
                            ))}
                        </section>
                    ))}
                </>
            )}

            {tab === "offers" && (
                store.offers.length ? (
                    <div className="og" style={{ display: "grid", gap: 12, marginTop: 14 }}>
                        {store.offers.map((o) => <OfferTile key={o.id} o={o} />)}
                    </div>
                ) : empty(tx({ ar: "لا توجد عروض حاليًا", en: "No offers right now" }))
            )}

            {tab === "gallery" && (
                photos.length ? (
                    <div className="list" style={{ marginTop: 14, gridTemplateColumns: "repeat(2,1fr)" }}>
                        {photos.map((p) => (
                            <Link key={p.id} to={`/s/${slug}/p/${p.slug}`} aria-label={p.name}
                                style={{ borderRadius: 18, overflow: "hidden" }}>
                                <Art seed={slug} src={p.image_url} height={140} />
                            </Link>
                        ))}
                    </div>
                ) : empty(tx({ ar: "مفيش صور لسه", en: "No photos yet" }), "utensils")
            )}

            {tab === "info" && (
                <>
                    <div className="box">
                        <h3>{tx({ ar: "معلومات المكان", en: "About" })}</h3>
                        {rows.filter(([, value]) => value).map(([label, value]) => (
                            <div className="ln" key={label}><span>{label}</span><b>{value}</b></div>
                        ))}
                    </div>
                    {store.hours.length > 0 && (
                        <div className="box">
                            <h3>{tx({ ar: "مواعيد العمل", en: "Opening hours" })}</h3>
                            {store.hours.map((h, i) => (
                                <div className="ln" key={i}>
                                    <span>{tx({ ar: DAYS[h.day][0], en: DAYS[h.day][1] })}</span>
                                    <b>
                                        {h.is_closed || !h.opens_at
                                            ? tx({ ar: "إجازة", en: "Closed" })
                                            : <span dir="ltr">{h.opens_at} - {h.closes_at}</span>}
                                    </b>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="box">
                        <h3>{tx({ ar: "تواصل معنا", en: "Contact" })}</h3>
                        <div className="chips">
                            {links.filter(([, url]) => url).map(([label, url]) => (
                                <a key={label} className="chip" href={url!} target="_blank" rel="noopener noreferrer">{label}</a>
                            ))}
                            {store.email && <a className="chip" href={`mailto:${store.email}`}>{store.email}</a>}
                        </div>
                        {contact()}
                    </div>
                </>
            )}
        </>,
    );
}
