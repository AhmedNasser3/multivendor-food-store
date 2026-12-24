import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import {
    Link,
    Route,
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";
import Header from "../components/Header";
import { ROUTES } from "../routes";
import { api, useLoad, useTx } from "./api";
import ProductActions from "./ProductActions";
import axios from "../lib/axios";
import { useFavorites } from "../hooks/useFavorites";
import BottomNav from "../components/BottomNav";
import I, { type IconName } from "./icons";
import "./shop.css";
import "./invoice.css";

/* ================= عناصر مشتركة ================= */

const Page = ({
    title,
    sub,
    action,
    error,
    children,
}: {
    title: string;
    sub?: string;
    action?: ReactNode;
    error?: string;
    children: ReactNode;
}) => (
    <>
        <Header showSearch={false} />
        <main className="w sx inv">
            <header className="inv-top">
                <div>
                    <h1>{title}</h1>
                    {sub && <p>{sub}</p>}
                </div>
                {action}
            </header>
            {error && (
                <p className="inv-alert" role="alert">
                    {error}
                </p>
            )}
            {children}
        </main>
        <BottomNav />
    </>
);

/* ورقة الفاتورة: رأس غامق + محتوى */
const Sheet = ({
    title,
    meta,
    tag,
    children,
}: {
    title: ReactNode;
    meta?: ReactNode;
    tag?: ReactNode;
    children: ReactNode;
}) => (
    <section className="inv-sheet">
        <div className="inv-head">
            <div>
                <h2>{title}</h2>
                {meta && <p>{meta}</p>}
            </div>
            {tag}
        </div>
        {children}
    </section>
);

const Line = ({
    label,
    value,
    total,
}: {
    label: ReactNode;
    value: ReactNode;
    total?: boolean;
}) => (
    <div className={`inv-line ${total ? "total" : ""}`}>
        <span>{label}</span>
        <b>{value}</b>
    </div>
);

/* صورة المنتج: لو مش موجودة أو ما حملتش بيظهر أول حرف من الاسم.
   لو الـ API بيرجع الصورة باسم تاني، ضيفه في imageOf */
const imageOf = (x: any): string | undefined =>
    x?.image_url ??
    x?.image ??
    x?.product_image ??
    x?.photo ??
    x?.product?.image_url ??
    x?.product?.image ??
    undefined;

const Thumb = ({ item, name }: { item: any; name?: string }) => {
    const src = imageOf(item);
    const [bad, setBad] = useState("");
    return (
        <span className="inv-thumb">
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
};

const Skeleton = () => (
    <>
        <div className="inv-skel" />
        <div className="inv-skel" />
    </>
);

const Empty = ({ icon, text }: { icon: IconName; text: string }) => {
    const { tx } = useTx();
    return (
        <div className="inv-empty">
            <I n={icon} size={36} />
            <h3>{text}</h3>
            <Link className="inv-btn" to={ROUTES.home}>
                {tx("اكتشف المطاعم", "Explore restaurants")}
                <I n="arrow" size={18} />
            </Link>
        </div>
    );
};

/* ================= السلة ================= */

function Cart() {
    const { tx, money } = useTx();
    const { data, error, setError, reload } = useLoad<any[]>("cart");
    const act = (p: Promise<unknown>) =>
        p.then(reload).catch((e) => setError(e.message));
    const step = (i: any, n: number) =>
        act(
            n < 1
                ? api(`cart/${i.id}`, "DELETE")
                : api(`cart/${i.id}`, "PATCH", { quantity: n }),
        );

    return (
        <Page title={tx("السلة", "Cart")} error={error}>
            {!data && !error && <Skeleton />}
            {data?.length === 0 && (
                <Empty
                    icon="bag"
                    text={tx("سلتك مستنية أول طلب", "Your cart is waiting")}
                />
            )}
            {data?.map((c) => (
                <Sheet
                    key={c.store_id}
                    title={c.store_name}
                    meta={`${tx("عدد الأصناف", "Items")}: ${c.items.length}`}
                >
                    <ol className="inv-items">
                        {c.items.map((i: any, n: number) => (
                            <li key={i.id}>
                                <span className="inv-no">{n + 1}</span>
                                <Thumb item={i} name={i.name} />
                                <div className="inv-name">
                                    <b>{i.name}</b>
                                    {(i.error ?? i.extras) && (
                                        <small className={i.error ? "bad" : ""}>
                                            {i.error ?? i.extras}
                                        </small>
                                    )}
                                </div>
                                <b className="inv-price">
                                    {money(i.line_total)}
                                </b>
                                <div className="inv-qty">
                                    <button
                                        aria-label={
                                            i.quantity === 1
                                                ? tx("حذف", "Remove")
                                                : tx("نقص", "Decrease")
                                        }
                                        onClick={() => step(i, i.quantity - 1)}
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
                                        aria-label={tx("زود", "Increase")}
                                        disabled={i.quantity >= 50}
                                        onClick={() => step(i, i.quantity + 1)}
                                    >
                                        <I n="plus" size={16} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <Line
                        total
                        label={tx("المجموع", "Subtotal")}
                        value={money(c.subtotal)}
                    />
                    <div className="inv-foot">
                        <Link
                            className="inv-btn wide"
                            to={`/checkout/${c.store_id}`}
                        >
                            {tx("إتمام الطلب", "Checkout")}
                            <I n="arrow" size={18} />
                        </Link>
                    </div>
                </Sheet>
            ))}
        </Page>
    );
}

/* ================= إتمام الطلب ================= */

function Checkout() {
    const { storeId } = useParams();
    const { tx, money } = useTx();
    const go = useNavigate();
    const buyNow = useLocation().state?.buyNow;
    const { data: s, error, setError } = useLoad<any>(`checkout/${storeId}`);
    const cart = useLoad<any[]>("cart");
    const [type, setType] = useState("");
    const [f, setF] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const current = type || s?.types[0];
    const mine = cart.data?.find((c) => c.store_id === Number(storeId));
    const subtotal = mine?.subtotal;
    const fee = current === "delivery" ? Number(s?.delivery_fee ?? 0) : 0;
    /* الإجمالي بيظهر بس لو مفيش ضريبة، عشان حساب الضريبة عند السيرفر */
    const grand =
        !buyNow && subtotal != null && !(s?.tax_rate > 0)
            ? Number(subtotal) + fee
            : null;
    const names: Record<string, string> = {
        pickup: tx("استلام من المطعم", "Pickup"),
        delivery: tx("دليفري", "Delivery"),
        dine_in: tx("حجز ترابيزة", "Book a table"),
    };
    const field = (
        k: string,
        label: string,
        required = true,
        kind = "text",
        full = false,
    ) => (
        <label className={full ? "full" : ""}>
            <span>
                {label}
                {!required && <em>{tx("اختياري", "optional")}</em>}
            </span>
            <input
                type={kind}
                required={required}
                value={f[k] ?? ""}
                onChange={(e) => setF({ ...f, [k]: e.target.value })}
            />
        </label>
    );

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        try {
            await api("orders", "POST", {
                store_id: Number(storeId),
                type: current,
                buy_now: buyNow,
                notes: f.notes,
                table_number: current === "dine_in" ? f.table : undefined,
                scheduled_for:
                    current === "dine_in"
                        ? new Date(f.when).toISOString()
                        : undefined,
                address: current === "delivery" ? f : undefined,
            });
            go("/orders", { replace: true });
        } catch (err: any) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <Page title={tx("إتمام الطلب", "Checkout")} sub={s?.name} error={error}>
            {!s && !error && <Skeleton />}
            {s && (
                <form onSubmit={submit}>
                    <Sheet title={tx("طريقة الاستلام", "Order type")}>
                        <div className="inv-body">
                            <div className="inv-seg">
                                {s.types.map((t: string) => (
                                    <button
                                        type="button"
                                        key={t}
                                        className={current === t ? "on" : ""}
                                        aria-pressed={current === t}
                                        onClick={() => setType(t)}
                                    >
                                        <I
                                            n={
                                                t === "delivery"
                                                    ? "bike"
                                                    : t === "dine_in"
                                                      ? "table"
                                                      : "store"
                                            }
                                            size={22}
                                        />
                                        {names[t]}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </Sheet>

                    <Sheet title={tx("البيانات", "Details")}>
                        <div className="inv-body inv-form">
                            {current === "delivery" && (
                                <>
                                    {field(
                                        "recipient_name",
                                        tx("الاسم", "Name"),
                                    )}
                                    {field(
                                        "phone",
                                        tx("الموبايل", "Phone"),
                                        true,
                                        "tel",
                                    )}
                                    {field("city", tx("المدينة", "City"))}
                                    {field(
                                        "area",
                                        tx("المنطقة", "Area"),
                                        false,
                                    )}
                                    {field(
                                        "street",
                                        tx("الشارع", "Street"),
                                        true,
                                        "text",
                                        true,
                                    )}
                                    {field(
                                        "building",
                                        tx(
                                            "العمارة / الدور / الشقة",
                                            "Building / floor / flat",
                                        ),
                                        false,
                                        "text",
                                        true,
                                    )}
                                </>
                            )}
                            {current === "dine_in" && (
                                <>
                                    <label>
                                        <span>{tx("الترابيزة", "Table")}</span>
                                        <select
                                            required
                                            value={f.table ?? ""}
                                            onChange={(e) =>
                                                setF({
                                                    ...f,
                                                    table: e.target.value,
                                                })
                                            }
                                        >
                                            <option value="">
                                                {s.tables.length
                                                    ? tx("اختار", "Choose")
                                                    : tx(
                                                          "مفيش ترابيزات متاحة",
                                                          "No tables",
                                                      )}
                                            </option>
                                            {s.tables.map((t: any) => (
                                                <option
                                                    key={t.label}
                                                    value={t.label}
                                                >
                                                    {t.label} ({t.seats}{" "}
                                                    {tx("أفراد", "seats")}){" "}
                                                    {t.area}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {field(
                                        "when",
                                        tx("ميعاد الحجز", "Time"),
                                        true,
                                        "datetime-local",
                                    )}
                                </>
                            )}
                            {field(
                                "notes",
                                tx("ملاحظات", "Notes"),
                                false,
                                "text",
                                true,
                            )}
                        </div>
                    </Sheet>

                    <Sheet
                        title={tx("الفاتورة", "Invoice")}
                        meta={tx("الدفع كاش", "Cash payment")}
                    >
                        {!buyNow &&
                            mine?.items.map((i: any) => (
                                <Line
                                    key={i.id}
                                    label={
                                        <span className="inv-prod">
                                            <Thumb item={i} name={i.name} />
                                            <span>
                                                {i.quantity} × {i.name}
                                            </span>
                                        </span>
                                    }
                                    value={money(i.line_total)}
                                />
                            ))}
                        {!buyNow && subtotal != null && (
                            <Line
                                label={tx("المنتجات", "Items")}
                                value={money(subtotal)}
                            />
                        )}
                        {current === "delivery" && (
                            <Line
                                label={tx("التوصيل", "Delivery fee")}
                                value={money(s.delivery_fee)}
                            />
                        )}
                        {s.tax_rate > 0 && (
                            <Line
                                label={tx("الضريبة", "Tax")}
                                value={`${s.tax_rate}%`}
                            />
                        )}
                        {grand != null && (
                            <Line
                                total
                                label={tx("الإجمالي", "Total")}
                                value={money(grand)}
                            />
                        )}
                        <div className="inv-foot">
                            <button
                                className="inv-btn wide"
                                disabled={busy || !s.accepting || !current}
                            >
                                {s.accepting
                                    ? tx("تأكيد الطلب", "Place order")
                                    : tx(
                                          "المتجر مقفول حاليًا",
                                          "Store is closed",
                                      )}
                            </button>
                        </div>
                    </Sheet>
                </form>
            )}
        </Page>
    );
}

/* ================= طلباتي ================= */

const CLOSED = ["completed", "cancelled", "rejected"];
const FAILED = ["cancelled", "rejected"];

function Orders() {
    const { tx, money } = useTx();
    const { data, error, setError, reload } = useLoad<any[]>("orders");
    const [tab, setTab] = useState("all");
    const status: Record<string, string> = {
        pending: tx("مستني قبول المتجر", "Waiting"),
        accepted: tx("اتقبل", "Accepted"),
        preparing: tx("بيتحضر", "Preparing"),
        ready: tx("جاهز", "Ready"),
        out_for_delivery: tx("في الطريق", "On the way"),
        completed: tx("مكتمل", "Completed"),
        cancelled: tx("ملغي", "Cancelled"),
        rejected: tx("مرفوض", "Rejected"),
    };
    const flow = [
        "pending",
        "accepted",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
    ];
    const tabs: [string, string, (o: any) => boolean][] = [
        ["all", tx("الكل", "All"), () => true],
        ["active", tx("الحالية", "Active"), (o) => !CLOSED.includes(o.status)],
        ["done", tx("المكتملة", "Completed"), (o) => o.status === "completed"],
        [
            "failed",
            tx("الملغية", "Cancelled"),
            (o) => FAILED.includes(o.status),
        ],
    ];
    /* الأحدث الأول: بالتاريخ لو موجود، وإلا برقم الطلب في الداتابيز */
    const time = (o: any) =>
        (o.created_at ? Date.parse(o.created_at) : Number(o.id)) || 0;
    const match = tabs.find(([k]) => k === tab)![2];
    const list = data?.filter(match).sort((a, b) => time(b) - time(a));
    const date = (v: string) =>
        new Date(v).toLocaleString(document.documentElement.lang || "ar-EG", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    return (
        <Page
            title={tx("طلباتي", "My orders")}
            sub={
                data
                    ? `${tx("عدد الطلبات", "Orders")}: ${data.length}`
                    : undefined
            }
            error={error}
            action={
                <button className="inv-btn ghost" onClick={reload}>
                    <I n="refresh" size={18} />
                    {tx("تحديث", "Refresh")}
                </button>
            }
        >
            {!data && !error && <Skeleton />}
            {data?.length === 0 && (
                <Empty
                    icon="clock"
                    text={tx("لسه ماعملتش طلبات", "No orders yet")}
                />
            )}
            {!!data?.length && (
                <nav className="inv-tabs">
                    {tabs.map(([k, label, fn]) => (
                        <button
                            key={k}
                            className={tab === k ? "on" : ""}
                            aria-pressed={tab === k}
                            onClick={() => setTab(k)}
                        >
                            {label}
                            <i>{data.filter(fn).length}</i>
                        </button>
                    ))}
                </nav>
            )}
            {!!data?.length && list?.length === 0 && (
                <p className="inv-none">
                    {tx("مفيش طلبات هنا", "Nothing here")}
                </p>
            )}
            {list?.map((o) => {
                const steps = flow.filter(
                    (s) => o.type === "delivery" || s !== "out_for_delivery",
                );
                const at = steps.indexOf(o.status);
                const state = FAILED.includes(o.status)
                    ? "failed"
                    : o.status === "completed"
                      ? "done"
                      : "active";
                return (
                    <Sheet
                        key={o.id}
                        title={o.store_name}
                        meta={
                            <>
                                <bdi>#{o.order_number}</bdi>
                                {o.created_at && <> · {date(o.created_at)}</>}
                                {o.table_number && (
                                    <>
                                        {" "}
                                        · {tx("ترابيزة", "Table")}{" "}
                                        {o.table_number}
                                    </>
                                )}
                            </>
                        }
                        tag={
                            <span className={`inv-tag ${state}`}>
                                {status[o.status]}
                            </span>
                        }
                    >
                        {state === "active" && at >= 0 && (
                            <div className="inv-progress">
                                <div>
                                    {steps.map((s, i) => (
                                        <i
                                            key={s}
                                            className={i <= at ? "on" : ""}
                                        />
                                    ))}
                                </div>
                                <small>
                                    {tx("الخطوة", "Step")} {at + 1}{" "}
                                    {tx("من", "of")} {steps.length}
                                </small>
                            </div>
                        )}
                        <table className="inv-table">
                            <thead>
                                <tr>
                                    <th>{tx("الصنف", "Item")}</th>
                                    <th>{tx("الكمية", "Qty")}</th>
                                    <th>{tx("المبلغ", "Amount")}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {o.items.map((i: any) => (
                                    <tr key={i.id}>
                                        <td>
                                            <span className="inv-prod">
                                                <Thumb
                                                    item={i}
                                                    name={i.product_name}
                                                />
                                                <span>
                                                    {i.product_name}
                                                    {i.variant_name && (
                                                        <small>
                                                            {i.variant_name}
                                                        </small>
                                                    )}
                                                </span>
                                            </span>
                                        </td>
                                        <td>{i.quantity}</td>
                                        <td>{money(i.line_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <Line
                            total
                            label={tx("الإجمالي", "Total")}
                            value={money(o.total_amount)}
                        />
                        {o.status === "pending" && (
                            <div className="inv-foot">
                                <button
                                    className="inv-btn ghost wide"
                                    onClick={() =>
                                        api(`orders/${o.id}/cancel`, "POST")
                                            .then(reload)
                                            .catch((e) => setError(e.message))
                                    }
                                >
                                    <I n="x" size={18} />
                                    {tx("إلغاء الطلب", "Cancel order")}
                                </button>
                            </div>
                        )}
                    </Sheet>
                );
            })}
        </Page>
    );
}

/* ================= المفضلة ================= */

function Wishlist() {
    const { tx, money } = useTx();
    const { data, error, reload } = useLoad<any[]>("wishlist");
    const { has, toggle } = useFavorites();
    const [stores, setStores] = useState<any[]>([]);
    useEffect(() => {
        axios
            .get("/api/public/home")
            .then((r) => setStores(r.data?.data?.stores ?? []))
            .catch(() => {});
    }, []);
    const favStores = stores.filter((s) => has(s.slug));
    useEffect(() => {
        window.addEventListener("shop:changed", reload);
        return () => window.removeEventListener("shop:changed", reload);
    }, [reload]);

    return (
        <Page title={tx("المفضلة", "Wishlist")} error={error}>
            {!data && !error && <Skeleton />}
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
                <Sheet
                    title={tx("المتاجر المفضلة", "Favorite stores")}
                    meta={`${tx("العدد", "Count")}: ${favStores.length}`}
                >
                    <ol className="inv-items">
                        {favStores.map((s, n) => (
                            <li key={s.slug}>
                                <span className="inv-no">{n + 1}</span>
                                <Thumb
                                    item={{
                                        image_url:
                                            s.logo_url ?? s.logo ?? imageOf(s),
                                    }}
                                    name={s.name}
                                />
                                <Link className="inv-name" to={`/s/${s.slug}`}>
                                    <b>{s.name}</b>
                                </Link>
                                <button
                                    className="inv-icon"
                                    aria-label={tx("إزالة", "Remove")}
                                    onClick={() => toggle(s.slug)}
                                >
                                    <I n="heart" fill />
                                </button>
                            </li>
                        ))}
                    </ol>
                </Sheet>
            )}

            {!!data?.length && (
                <Sheet
                    title={tx("المنتجات المفضلة", "Favorite items")}
                    meta={`${tx("العدد", "Count")}: ${data.length}`}
                >
                    <ol className="inv-items">
                        {data.map((p, n) => (
                            <li key={p.id}>
                                <span className="inv-no">{n + 1}</span>
                                <Thumb item={p} name={p.name} />
                                <div className="inv-name">
                                    <b>{p.name}</b>
                                    <small>{p.store_name}</small>
                                </div>
                                <b className="inv-price">
                                    {money(p.base_price)}
                                </b>
                                <div className="inv-actions">
                                    <ProductActions
                                        productId={p.id}
                                        initialSaved
                                    />
                                </div>
                            </li>
                        ))}
                    </ol>
                </Sheet>
            )}
        </Page>
    );
}

export const shopRoutes = (
    <>
        <Route path={ROUTES.cart} element={<Cart />} />
        <Route path="/checkout/:storeId" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/wishlist" element={<Wishlist />} />
    </>
);
