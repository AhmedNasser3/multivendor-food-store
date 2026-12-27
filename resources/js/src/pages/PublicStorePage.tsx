import {
    useCallback,
    useEffect,
    useState,
    type CSSProperties,
    type ReactNode,
} from "react";
import {
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Flame,
    Heart,
    MapPin,
    MessageCircle,
    Phone,
    Plus,
    Share2,
    Star,
    Utensils,
    X,
} from "lucide-react";
import { useMoney } from "../components/PublicCards";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useFavorites } from "../hooks/useFavorites";
import axios from "../lib/axios";
import type { Product, PublicOffer, StoreFull } from "../lib/publicTypes";
import { api } from "../shop/api";
import { useCart } from "../shop/cartStore";
import Drawer from "../shop/Drawer";
import { useBack } from "../shop/history";
import OptionsSheet, { type Choice } from "../shop/OptionsSheet";

type Tab = "menu" | "offers" | "info";

const DAYS = [
    ["الأحد", "Sunday"],
    ["الإثنين", "Monday"],
    ["الثلاثاء", "Tuesday"],
    ["الأربعاء", "Wednesday"],
    ["الخميس", "Thursday"],
    ["الجمعة", "Friday"],
    ["السبت", "Saturday"],
];

const cache = new Map<string, StoreFull>();
const colors = { "--a": "#ff6a1a", "--b": "#e2230f" } as CSSProperties;
const picture = (url?: string | null): CSSProperties =>
    url ? { ...colors, backgroundImage: `url("${encodeURI(url)}")` } : colors;

/** /s/:slug  و  /s/:slug/p/:product  و  /s/:slug/o/:offer  كشريط جانبي */
export default function PublicStorePage({ onClose }: { onClose: () => void }) {
    const { slug = "", product: productSlug, offer: offerId } = useParams();
    const navigate = useNavigate();
    const { tx } = useSettings();
    const { user, loading } = useAuth();
    const { has, toggle } = useFavorites();
    const { count } = useCart();
    const money = useMoney();
    const backToStore = useBack(`/s/${slug}`);
    const [params, setParams] = useSearchParams();
    const tab = (params.get("tab") ?? "menu") as Tab;
    const [store, setStore] = useState<StoreFull | null>(
        cache.get(slug) ?? null,
    );
    const [error, setError] = useState("");
    const [note, setNote] = useState("");

    const load = useCallback(() => {
        setError("");
        setStore(cache.get(slug) ?? null);
        axios
            .get(`/api/public/stores/${encodeURIComponent(slug)}`)
            .then((res) => {
                const data = res.data?.data;
                if (!data?.slug) throw new Error("bad response");
                cache.set(slug, data);
                setStore(data);
            })
            .catch((e) =>
                setError(
                    e?.response?.status === 404
                        ? tx({ ar: "المكان ده مش موجود", en: "Place not found" })
                        : tx({ ar: "تعذر التحميل", en: "Could not load" }),
                ),
            );
    }, [slug]);
    useEffect(load, [load]);

    const close = (
        <button
            type="button"
            className="ib"
            onClick={onClose}
            aria-label={tx({ ar: "إغلاق", en: "Close" })}
        >
            <X />
        </button>
    );

    if (!store || store.slug !== slug)
        return (
            <Drawer label={slug} onClose={onClose}>
                <div className="cover">{close}</div>
                <div className="pad">
                    {error ? (
                        <>
                            <p className="ln">{error}</p>
                            <button type="button" className="btn cta" onClick={load}>
                                {tx({ ar: "حاول تاني", en: "Retry" })}
                            </button>
                        </>
                    ) : (
                        [60, 40, 56, 160, 160].map((h, n) => (
                            <div
                                key={n}
                                className="art sk ui-gap"
                                style={{ height: h }}
                            />
                        ))
                    )}
                </div>
            </Drawer>
        );

    const products = store.categories.flatMap((c) => c.products);

    /** إضافة للسلة: الزائر يتحول لتسجيل الدخول */
    const add = async (item: object) => {
        if (!loading && !user) return navigate("/login");
        await api("cart", "POST", item);
    };
    const buy = (item: object, choice: Choice, storeId: number) =>
        navigate(`/checkout/${storeId}`, {
            replace: true,
            state: { buyNow: { ...item, ...choice } },
        });
    const stat = (key: string, icon: ReactNode, text: string) => (
        <span key={key}>
            {icon}
            {text}
        </span>
    );

    /* ---------- المنتج ---------- */
    const p = productSlug
        ? products.find((x) => x.slug === productSlug)
        : undefined;
    if (p && p.is_available) {
        const item = { product_id: p.id };
        return (
            <OptionsSheet
                key={p.id}
                path={`products/${p.id}`}
                image={p.image_url}
                description={p.description}
                price={p.price}
                stats={[
                    ...(store.rating
                        ? [stat("r", <Star />, String(store.rating))]
                        : []),
                    ...(p.prep_minutes
                        ? [
                              stat(
                                  "t",
                                  <Clock />,
                                  `${p.prep_minutes} ${tx({ ar: "دقيقة", en: "min" })}`,
                              ),
                          ]
                        : []),
                    ...(p.calories
                        ? [
                              stat(
                                  "c",
                                  <Flame />,
                                  `${p.calories} ${tx({ ar: "سعرة", en: "kcal" })}`,
                              ),
                          ]
                        : []),
                ]}
                submitLabel={tx({ ar: "أضف للسلة", en: "Add to cart" })}
                onSubmit={(c) => add({ ...item, ...c })}
                onBuy={(c, storeId) => buy(item, c, storeId)}
                onClose={backToStore}
            />
        );
    }

    /* ---------- العرض ---------- */
    const offer: PublicOffer | undefined = offerId
        ? store.offers.find((x) => String(x.id) === offerId)
        : undefined;
    if (offer) {
        const item = { offer_id: offer.id };
        return (
            <OptionsSheet
                key={offer.id}
                path={`offers/${offer.id}`}
                image={offer.image_url}
                description={offer.description}
                price={offer.final_price}
                submitLabel={tx({ ar: "أضف للسلة", en: "Add to cart" })}
                onSubmit={(c) => add({ ...item, ...c })}
                onBuy={(c, storeId) => buy(item, c, storeId)}
                onClose={backToStore}
            >
                {offer.items.map((line, i) => (
                    <div className="ln" key={i}>
                        {line}
                    </div>
                ))}
                {offer.original_price !== null && (
                    <div className="ln">
                        <span>{tx({ ar: "السعر الأصلي", en: "Was" })}</span>
                        <s>{money(offer.original_price, store.currency)}</s>
                    </div>
                )}
                {offer.ends_at && (
                    <div className="ln">
                        <span>{tx({ ar: "ينتهي", en: "Ends" })}</span>
                        <bdi>{offer.ends_at}</bdi>
                    </div>
                )}
            </OptionsSheet>
        );
    }

    /* ---------- المتجر ---------- */
    const setTab = (next: Tab) => {
        if (next !== tab) setParams(next === "menu" ? {} : { tab: next });
    };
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
    const address = [store.address, store.area, store.city]
        .filter(Boolean)
        .join("، ");
    const map =
        store.latitude && store.longitude
            ? `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}`
            : null;
    const open = (url: string) => window.open(url, "_blank", "noopener");
    const slide = (id: number, direction: number) => {
        const row = document.getElementById(`row-${id}`);
        const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
        row?.scrollBy({
            left: direction * rtl * row.clientWidth * 0.9,
            behavior: "smooth",
        });
    };
    const categories = store.categories.filter((c) => c.products.length);
    const links = (
        [
            ["Facebook", store.facebook_url],
            ["Instagram", store.instagram_url],
            ["TikTok", store.tiktok_url],
            [tx({ ar: "الموقع الإلكتروني", en: "Website" }), store.website_url],
            [store.email, store.email && `mailto:${store.email}`],
        ] as [string, string | null][]
    ).filter(([, url]) => url);
    const line = (label: string, value: ReactNode, key = label) => (
        <div className="ln" key={key}>
            <span>{label}</span>
            <b>{value}</b>
        </div>
    );

    const card = (x: Product) => (
        <div
            className="card"
            data-live
            key={x.id}
            style={{ opacity: x.is_available ? 1 : 0.55 }}
            role="button"
            tabIndex={0}
            onClick={() =>
                x.is_available && navigate(`/s/${slug}/p/${x.slug}`)
            }
            onKeyDown={(e) =>
                e.key === "Enter" &&
                x.is_available &&
                navigate(`/s/${slug}/p/${x.slug}`)
            }
        >
            <div className="art" data-p="1" style={picture(x.image_url)}>
                {!x.image_url && <Utensils />}
            </div>
            <h3>{x.name}</h3>
            <div className="price">
                <b>
                    {x.variants.length
                        ? `${tx({ ar: "من", en: "From" })} ${money(Math.min(...x.variants.map((v) => v.price)), store.currency)}`
                        : money(x.price, store.currency)}
                </b>
                {x.is_available ? (
                    <span className="add">
                        <Plus />
                    </span>
                ) : (
                    <small>{tx({ ar: "غير متاح", en: "Unavailable" })}</small>
                )}
            </div>
        </div>
    );

    return (
        <Drawer label={store.name} onClose={onClose}>
            <div className="cover ui-cover" style={picture(store.cover_url)}>
                {close}
                <button
                    type="button"
                    className="ib"
                    aria-label={tx({ ar: "مفضلة المتجر", en: "Favorite store" })}
                    aria-pressed={has(slug)}
                    onClick={() => toggle(slug)}
                >
                    <Heart className={has(slug) ? "ui-filled" : ""} />
                </button>
            </div>
            <div className="pad">
                <div className="logo2 brand">
                    {store.logo_url ? (
                        <img className="ui-logo" src={store.logo_url} alt="" />
                    ) : (
                        <span className="lgo">
                            <b>{store.name}</b>
                        </span>
                    )}
                </div>
                <div className="center">
                    <h2>{store.name}</h2>
                    <p className="ui-mute">
                        {store.is_open && store.is_accepting
                            ? tx({ ar: "مفتوح الآن", en: "Open now" })
                            : tx({ ar: "مقفول", en: "Closed" })}
                        {store.rating
                            ? ` · ★ ${store.rating} (${store.rating_count})`
                            : ""}
                    </p>
                </div>

                <div className="contact">
                    {store.phone && (
                        <button
                            type="button"
                            onClick={() => (window.location.href = `tel:${store.phone}`)}
                        >
                            <Phone />
                            {tx({ ar: "اتصال", en: "Call" })}
                        </button>
                    )}
                    {store.whatsapp && (
                        <button
                            type="button"
                            className="wa"
                            onClick={() => open(`https://wa.me/${store.whatsapp}`)}
                        >
                            <MessageCircle />
                            {tx({ ar: "واتساب", en: "WhatsApp" })}
                        </button>
                    )}
                    {map && (
                        <button type="button" onClick={() => open(map)}>
                            <MapPin />
                            {tx({ ar: "الموقع", en: "Map" })}
                        </button>
                    )}
                    <button type="button" onClick={share}>
                        <Share2 />
                        {tx({ ar: "مشاركة", en: "Share" })}
                    </button>
                </div>
                {note && <p className="ln" role="status">{note}</p>}

                <div className="tbs">
                    {(
                        [
                            ["menu", tx({ ar: "المنيو", en: "Menu" })],
                            ["offers", tx({ ar: "العروض", en: "Offers" })],
                            ["info", tx({ ar: "المعلومات", en: "Info" })],
                        ] as [Tab, string][]
                    ).map(([key, label]) => (
                        <button
                            type="button"
                            key={key}
                            className={tab === key ? "on" : ""}
                            onClick={() => setTab(key)}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {(productSlug || offerId) && (
                    <p className="ln">
                        {tx({ ar: "الصنف ده مش متاح دلوقتي", en: "This item is not available" })}
                    </p>
                )}

                {tab === "menu" && (
                    <>
                        <div className="chips">
                            {categories.map((c) => (
                                <button
                                    type="button"
                                    key={c.id}
                                    onClick={() =>
                                        document
                                            .getElementById(`cat-${c.id}`)
                                            ?.scrollIntoView({ behavior: "smooth" })
                                    }
                                >
                                    <Utensils />
                                    {c.name}
                                </button>
                            ))}
                        </div>
                        {!categories.length && (
                            <p className="ln">{tx({ ar: "مفيش أصناف", en: "No items found" })}</p>
                        )}
                        {categories.map((c) => (
                            <section key={c.id} id={`cat-${c.id}`}>
                                <div className="mh">
                                    <h3>{c.name}</h3>
                                    <span>
                                        <button
                                            type="button"
                                            aria-label={tx({ ar: "السابق", en: "Previous" })}
                                            onClick={() => slide(c.id, -1)}
                                        >
                                            <ChevronRight />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={tx({ ar: "التالي", en: "Next" })}
                                            onClick={() => slide(c.id, 1)}
                                        >
                                            <ChevronLeft />
                                        </button>
                                    </span>
                                </div>
                                <div className="two" id={`row-${c.id}`}>
                                    {c.products.map(card)}
                                </div>
                            </section>
                        ))}
                    </>
                )}

                {tab === "offers" && (
                    <>
                        {!store.offers.length && (
                            <p className="ln">{tx({ ar: "لا توجد عروض حاليًا", en: "No offers right now" })}</p>
                        )}
                        {store.offers.map((o) => (
                            <button
                                type="button"
                                className="ln ui-wide"
                                key={o.id}
                                onClick={() => navigate(`/s/${slug}/o/${o.id}`)}
                            >
                                <span>{o.name}</span>
                                <b>{money(o.final_price, store.currency)}</b>
                            </button>
                        ))}
                    </>
                )}

                {tab === "info" && (
                    <>
                        {store.description && <p>{store.description}</p>}
                        {address && line(tx({ ar: "العنوان", en: "Address" }), address)}
                        {store.phone && line(tx({ ar: "الموبايل", en: "Phone" }), <bdi>{store.phone}</bdi>)}
                        {line(
                            tx({ ar: "وقت التحضير", en: "Prep time" }),
                            `${store.prep_minutes} ${tx({ ar: "دقيقة", en: "min" })}`,
                        )}
                        {line(
                            tx({ ar: "طرق الاستلام", en: "Service" }),
                            [
                                store.delivery && tx({ ar: "دليفري", en: "Delivery" }),
                                store.pickup && tx({ ar: "استلام", en: "Pickup" }),
                                store.dine_in && tx({ ar: "ترابيزات", en: "Dine in" }),
                            ]
                                .filter(Boolean)
                                .join("، "),
                        )}
                        {!!store.min_order &&
                            line(
                                tx({ ar: "الحد الأدنى", en: "Minimum order" }),
                                money(store.min_order, store.currency),
                            )}
                        {store.delivery &&
                            line(
                                tx({ ar: "رسوم التوصيل", en: "Delivery fee" }),
                                money(store.delivery_fee, store.currency),
                            )}
                        {store.hours.length > 0 && <h3>{tx({ ar: "مواعيد العمل", en: "Opening hours" })}</h3>}
                        {store.hours.map((h, i) =>
                            line(
                                tx({ ar: DAYS[h.day][0], en: DAYS[h.day][1] }),
                                h.is_closed || !h.opens_at ? (
                                    tx({ ar: "إجازة", en: "Closed" })
                                ) : (
                                    <bdi dir="ltr">
                                        {h.opens_at} - {h.closes_at}
                                    </bdi>
                                ),
                                `h${i}`,
                            ),
                        )}
                        {links.map(([label, url]) => (
                            <button
                                type="button"
                                className="ln ui-wide"
                                key={url}
                                onClick={() => open(url!)}
                            >
                                {label}
                            </button>
                        ))}
                    </>
                )}

                {count > 0 && (
                    <div className="dock">
                        <button type="button" className="btn" onClick={() => navigate("/cart")}>
                            {tx({ ar: "عرض السلة", en: "View cart" })} ({count})
                        </button>
                    </div>
                )}
            </div>
        </Drawer>
    );
}
