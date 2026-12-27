import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../routes";
import axios from "../lib/axios";
import { useFavorites } from "../hooks/useFavorites";
import { api, useLoad, useTx } from "./api";
import { refreshCart, useCart } from "./cartStore";
import ProductActions from "./ProductActions";
import CartEdit from "./CartEdit";
import { useSheet } from "./history";
import I, { type IconName } from "./icons";
import "./orders.css";
import "./cart.css";
import "./ui.css";

const imageOf = (x: any): string | undefined =>
    x?.image_url ||
    x?.image ||
    x?.product_image ||
    x?.photo ||
    x?.product?.image_url ||
    x?.product?.image;

function Pic({
    src,
    name,
    className,
}: {
    src?: string;
    name?: string;
    className: string;
}) {
    const [bad, setBad] = useState("");
    return (
        <span className={className}>
            {src && bad !== src ? (
                <img
                    src={src}
                    alt={name ?? ""}
                    loading="lazy"
                    onError={() => setBad(src)}
                />
            ) : (
                name?.charAt(0)
            )}
        </span>
    );
}

function EditItem({
    id,
    onError,
}: {
    id: number;
    onError: (message: string) => void;
}) {
    const { tx } = useTx();
    const sheet = useSheet();
    return (
        <>
            <button type="button" className="ct-edit" onClick={sheet.open}>
                {tx("تعديل الحجم والإضافات", "Edit size and extras")}
            </button>
            {sheet.isOpen && (
                <CartEdit itemId={id} onClose={sheet.close} onError={onError} />
            )}
        </>
    );
}

function useStores() {
    const [stores, setStores] = useState<any[]>([]);
    useEffect(() => {
        axios
            .get("/api/public/home")
            .then((r) => setStores(r.data?.data?.stores ?? []))
            .catch(() => {});
    }, []);
    return stores;
}

export function Shell({
    path,
    title,
    error,
    loading,
    children,
}: {
    path: string;
    title: string;
    error?: string;
    loading: boolean;
    children: ReactNode;
}) {
    const { tx } = useTx();
    const links: [string, string, IconName][] = [
        [ROUTES.home, tx("الرئيسية", "Home"), "store"],
        [ROUTES.cart, tx("السلة", "Cart"), "bag"],
        ["/orders", tx("طلباتي", "Orders"), "clock"],
        ["/wishlist", tx("المفضلة", "Wishlist"), "heart"],
    ];
    return (
        <>
            <div className="od">
                <aside className="od-side">
                    <nav>
                        {links.map(([to, label, icon]) => (
                            <Link
                                key={to}
                                to={to}
                                className={to === path ? "on" : ""}
                            >
                                <I n={icon} size={20} />
                                {label}
                            </Link>
                        ))}
                    </nav>
                </aside>
                <main>
                    <div className="od-top">
                        <h1>{title}</h1>
                    </div>
                    {error && (
                        <p className="od-alert" role="alert">
                            {error}
                        </p>
                    )}
                    {loading &&
                        !error &&
                        [1, 2, 3].map((n) => (
                            <div key={n} className="od-box">
                                <div className="ui-skel ui-line" />
                                <div className="ui-skel ui-line" />
                            </div>
                        ))}
                    {children}
                </main>
            </div>
        </>
    );
}

function Empty({ icon, text }: { icon: IconName; text: string }) {
    const { tx } = useTx();
    return (
        <div className="od-empty">
            <I n={icon} size={40} />
            <p>{text}</p>
            <Link className="od-btn" to={ROUTES.home}>
                {tx("اكتشف المطاعم", "Explore restaurants")}
            </Link>
        </div>
    );
}

export function Cart() {
    const { tx, money } = useTx();
    const { groups: data, error: loadError, guest } = useCart();
    const [actionError, setError] = useState("");
    const stores = useStores();
    const step = (i: any, n: number) => {
        setError("");
        return (
            n < 1
                ? api(`cart/${i.id}`, "DELETE")
                : api(`cart/${i.id}`, "PATCH", { quantity: n })
        )
            .then(refreshCart)
            .catch((e) => setError(e.message));
    };

    return (
        <Shell
            path={ROUTES.cart}
            title={tx("السلة", "Cart")}
            error={actionError || loadError}
            loading={!data}
        >
            {guest && (
                <div className="od-empty">
                    <I n="bag" size={40} />
                    <p>{tx("سجّل دخولك عشان تشوف سلتك", "Sign in to see your cart")}</p>
                    <Link className="od-btn" to={ROUTES.login}>
                        {tx("تسجيل الدخول", "Sign in")}
                    </Link>
                </div>
            )}
            {!guest && data?.length === 0 && (
                <Empty
                    icon="bag"
                    text={tx("سلتك مستنية أول طلب", "Your cart is waiting")}
                />
            )}
            {data?.map((c) => {
                const s = stores.find(
                    (x) => x.id === c.store_id || x.name === c.store_name,
                );
                return (
                    <div className="ct-group" key={c.store_id}>
                        <section className="od-box">
                            <div className="od-row">
                                <Pic
                                    src={s?.logo_url || s?.logo}
                                    name={c.store_name}
                                    className="od-pic"
                                />
                                <h3 className="od-grow">{c.store_name}</h3>
                                {s?.slug && (
                                    <Link
                                        className="od-btn soft"
                                        to={`/s/${s.slug}`}
                                    >
                                        {tx("ضيف كمان", "Add more")}
                                    </Link>
                                )}
                            </div>
                            {c.items.map((i: any) => (
                                <article className="od-item" key={i.id}>
                                    <Pic
                                        src={imageOf(i)}
                                        name={i.name}
                                        className="od-img"
                                    />
                                    <div className="od-grow">
                                        <h4>{i.name}</h4>
                                        {(i.error || i.extras) && (
                                            <small
                                                className={
                                                    i.error ? "ct-bad" : ""
                                                }
                                            >
                                                {i.error || i.extras}
                                            </small>
                                        )}
                                        <b className="od-money">
                                            {money(i.line_total)}
                                        </b>
                                        <EditItem id={i.id} onError={setError} />
                                        <div className="ct-qty">
                                            <button
                                                aria-label={
                                                    i.quantity === 1
                                                        ? tx("حذف", "Remove")
                                                        : tx("نقص", "Decrease")
                                                }
                                                onClick={() =>
                                                    step(i, i.quantity - 1)
                                                }
                                            >
                                                <I
                                                    n={
                                                        i.quantity === 1
                                                            ? "trash"
                                                            : "minus"
                                                    }
                                                    size={16}
                                                />
                                            </button>
                                            <b>{i.quantity}</b>
                                            <button
                                                aria-label={tx(
                                                    "زود",
                                                    "Increase",
                                                )}
                                                disabled={i.quantity >= 50}
                                                onClick={() =>
                                                    step(i, i.quantity + 1)
                                                }
                                            >
                                                <I n="plus" size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </section>
                        <section className="od-box ct-sum">
                            <dl>
                                <div>
                                    <dt>{tx("عدد القطع", "Items")}</dt>
                                    <dd>
                                        {c.items.reduce(
                                            (n, i) => n + Number(i.quantity),
                                            0,
                                        )}
                                    </dd>
                                </div>
                                <div className="od-total">
                                    <dt>{tx("المجموع", "Subtotal")}</dt>
                                    <dd>{money(c.subtotal)}</dd>
                                </div>
                            </dl>
                            <Link
                                className="od-btn wide"
                                to={`/checkout/${c.store_id}`}
                            >
                                {tx("إتمام الطلب", "Checkout")}
                                <I n="arrow" size={18} />
                            </Link>
                        </section>
                    </div>
                );
            })}
        </Shell>
    );
}

export function Wishlist() {
    const { tx, money } = useTx();
    const { data, error, reload } = useLoad<any[]>("wishlist");
    const {
        items: favStores,
        toggle,
        refresh,
        loaded,
        error: favError,
    } = useFavorites();
    useEffect(() => refresh(), [refresh]);
    useEffect(() => {
        window.addEventListener("shop:changed", reload);
        return () => window.removeEventListener("shop:changed", reload);
    }, [reload]);

    return (
        <Shell
            path="/wishlist"
            title={tx("المفضلة", "Wishlist")}
            error={error || favError}
            loading={!data || !loaded}
        >
            {data?.length === 0 && !favStores.length && (
                <Empty
                    icon="heart"
                    text={tx(
                        "احفظ اللي نفسك فيه بالقلب",
                        "Tap the heart to save favorites",
                    )}
                />
            )}
            {favStores.length > 0 && (
                <section className="od-box">
                    <h3>{tx("المطاعم المفضلة", "Favorite restaurants")}</h3>
                    <div className="wl-stores">
                        {favStores.map((s) => (
                            <div key={s.slug} className="wl-store">
                                <Link to={`/s/${s.slug}`}>
                                    <Pic
                                        src={s.logo_url ?? undefined}
                                        name={s.name}
                                        className="wl-logo"
                                    />
                                    <b>{s.name}</b>
                                </Link>
                                <button
                                    aria-label={tx("إزالة", "Remove")}
                                    onClick={() => toggle(s.slug)}
                                >
                                    <I n="heart" size={16} fill />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
            {!!data?.length && (
                <section className="od-box">
                    <h3>{tx("المنتجات المفضلة", "Favorite items")}</h3>
                    <div className="wl-grid">
                        {data.map((p) => (
                            <article className="wl-card" key={p.id}>
                                <Pic
                                    src={imageOf(p)}
                                    name={p.name}
                                    className="wl-img"
                                />
                                <h4>{p.name}</h4>
                                <small>{p.store_name}</small>
                                <b className="od-money">
                                    {money(p.base_price)}
                                </b>
                                <ProductActions productId={p.id} initialSaved />
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </Shell>
    );
}
