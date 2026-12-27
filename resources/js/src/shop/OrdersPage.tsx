import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ROUTES } from "../routes";
import axios from "../lib/axios";
import { api, useLoad, useTx } from "./api";
import { useBack } from "./history";
import I, { type IconName } from "./icons";
import "./orders.css";
import "./ui.css";

const FAILED = ["cancelled", "rejected"];
const isActive = (s: string) => s !== "completed" && !FAILED.includes(s);
const stateOf = (s: string) =>
    FAILED.includes(s) ? "bad" : s === "completed" ? "ok" : "live";

const pick = (...v: any[]) => v.find((x) => x != null && x !== "");
const imageOf = (x: any): string | undefined =>
    pick(
        x?.image_url,
        x?.image,
        x?.product_image,
        x?.photo,
        x?.product?.image_url,
        x?.product?.image,
    );

/* الإضافات: نص، أو Array من order_item_options */
const extrasOf = (i: any): string => {
    const e = pick(i.extras, i.addons, i.options);
    if (!e) return "";
    if (typeof e === "string") return e;
    if (!Array.isArray(e)) return "";
    return e
        .map((x: any) => {
            if (typeof x === "string") return x;
            const name = x.option_name ?? x.name;
            return x.group_name ? `${x.group_name}: ${name}` : name;
        })
        .filter(Boolean)
        .join("، ");
};

/* العنوان بييجي JSON (أحيانًا كنص): نحوله لكائن */
const addressOf = (value: unknown): Record<string, any> | null => {
    let a: any = value;
    for (let n = 0; n < 2 && typeof a === "string"; n++) {
        try {
            a = JSON.parse(a);
        } catch {
            return a ? { street: a } : null;
        }
    }
    return a && typeof a === "object" ? a : null;
};

function Pic({
    src,
    name,
    className = "od-pic",
}: {
    src?: string;
    name?: string;
    className?: string;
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

function Facts({ rows }: { rows: [string, any, boolean?][] }) {
    return (
        <div className="ui-facts">
            {rows
                .filter(([, v]) => v)
                .map(([k, v, full]) => (
                    <div key={k} className={full ? "full" : ""}>
                        <small>{k}</small>
                        <b>{v}</b>
                    </div>
                ))}
        </div>
    );
}

export default function OrdersPage() {
    const { tx, money } = useTx();
    const { orderId } = useParams();
    const go = useNavigate();
    const back = useBack("/orders");
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") ?? "all";
    const { data, error, setError, reload } = useLoad<any[]>("orders");
    const [stores, setStores] = useState<any[]>([]);
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        axios
            .get("/api/public/home")
            .then((r) => setStores(r.data?.data?.stores ?? []))
            .catch(() => {});
    }, []);
    useEffect(() => setConfirm(false), [orderId]);

    const setTab = (next: string) => {
        const query = next === "all" ? "" : `?tab=${next}`;
        if (orderId) go(`/orders${query}`);
        else if (next !== tab) setParams(next === "all" ? {} : { tab: next });
    };

    const status: Record<string, string> = {
        pending: tx("مستني قبول المطعم", "Waiting"),
        accepted: tx("المطعم قبل الطلب", "Accepted"),
        preparing: tx("بيتحضر", "Preparing"),
        ready: tx("جاهز", "Ready"),
        out_for_delivery: tx("في الطريق", "On the way"),
        completed: tx("مكتمل", "Completed"),
        cancelled: tx("ملغي", "Cancelled"),
        rejected: tx("مرفوض", "Rejected"),
    };
    const types: Record<string, [string, IconName]> = {
        delivery: [tx("دليفري", "Delivery"), "bike"],
        pickup: [tx("استلام من المطعم", "Pickup"), "store"],
        dine_in: [tx("حجز ترابيزة", "Table booking"), "table"],
    };
    const methods: Record<string, string> = {
        cash: tx("كاش", "Cash"),
        card: tx("فيزا", "Card"),
        wallet: tx("محفظة", "Wallet"),
    };
    const payments: Record<string, string> = {
        unpaid: tx("لسه متدفعش", "Unpaid"),
        paid: tx("مدفوع", "Paid"),
        partially_refunded: tx("مسترد جزئيًا", "Partially refunded"),
        refunded: tx("مسترد", "Refunded"),
        failed: tx("الدفع فشل", "Payment failed"),
    };
    const date = (v?: string, style: "full" | "short" = "full") =>
        v
            ? new Date(v).toLocaleString(tx("ar-EG", "en-GB"), {
                  ...(style === "full" ? { dateStyle: "full" } : {}),
                  timeStyle: "short",
              })
            : "";

    const storeOf = (o: any) => {
        const s =
            stores.find(
                (x) => x.id === o.store_id || x.name === o.store_name,
            ) ?? o.store;
        return {
            slug: pick(o.store_slug, o.store?.slug, s?.slug),
            logo: pick(o.store_logo, s?.logo_url, s?.logo, imageOf(s)),
        };
    };

    const tabs: [string, string, IconName, (o: any) => boolean][] = [
        ["all", tx("كل الطلبات", "All"), "bag", () => true],
        ["live", tx("الحالية", "Active"), "clock", (o) => isActive(o.status)],
        [
            "ok",
            tx("المكتملة", "Completed"),
            "store",
            (o) => o.status === "completed",
        ],
        [
            "bad",
            tx("الملغية", "Cancelled"),
            "x",
            (o) => FAILED.includes(o.status),
        ],
    ];
    const time = (o: any) => Date.parse(o.created_at) || Number(o.id) || 0;
    const list = data
        ?.filter((tabs.find(([k]) => k === tab) ?? tabs[0])[3])
        .sort((a, b) => time(b) - time(a));
    const order = data?.find((o) => String(o.id) === orderId);

    const cancel = async () => {
        setBusy(true);
        try {
            await api(`orders/${order.id}/cancel`, "POST");
            await reload();
        } catch (e: any) {
            setError(e.message);
        }
        setBusy(false);
        setConfirm(false);
    };

    const badge = (s: string) => (
        <span className={`od-badge ${stateOf(s)}`}>{status[s] ?? s}</span>
    );

    const card = (o: any) => {
        const items: any[] = o.items ?? [];
        return (
            <Link key={o.id} className="od-card" to={`/orders/${o.id}`}>
                <div className="od-row">
                    <Pic src={storeOf(o).logo} name={o.store_name} />
                    <div className="od-grow">
                        <h2>{o.store_name}</h2>
                        <small>{date(o.created_at)}</small>
                    </div>
                    {badge(o.status)}
                </div>
                <div className="od-thumbs">
                    {items.slice(0, 4).map((i) => (
                        <Pic
                            key={i.id}
                            src={imageOf(i)}
                            name={i.product_name}
                        />
                    ))}
                    {items.length > 4 && (
                        <span className="od-pic">+{items.length - 4}</span>
                    )}
                </div>
                <p className="od-names">
                    {items
                        .map((i) => `${i.quantity} × ${i.product_name}`)
                        .join("، ")}
                </p>
                <div className="od-row od-end">
                    <b className="od-money">{money(o.total_amount)}</b>
                    <span className="od-open">
                        {tx("شوف التفاصيل", "View details")}
                        <I n="arrow" size={16} />
                    </span>
                </div>
            </Link>
        );
    };

    const details = (o: any) => {
        const st = storeOf(o);
        const [typeName, typeIcon] = types[o.type] ?? [o.type, "bag"];
        const items: any[] = o.items ?? [];
        const flow = [
            "pending",
            "accepted",
            "preparing",
            "ready",
            ...(o.type === "delivery" ? ["out_for_delivery"] : []),
            "completed",
        ];
        const at = flow.indexOf(o.status);
        const times: Record<string, string | undefined> = {
            pending: o.placed_at,
            accepted: o.accepted_at,
            preparing: o.preparing_at,
            ready: o.ready_at,
            completed: o.completed_at,
        };
        const a = addressOf(pick(o.delivery_address, o.address));
        const phone = pick(a?.phone, o.phone);
        const subtotal = pick(
            o.subtotal,
            items.reduce((n, i) => n + Number(i.line_total || 0), 0),
        );
        const bill: [string, any, string?][] = [
            [tx("التوصيل", "Delivery fee"), o.delivery_fee],
            [tx("الضريبة", "Tax"), pick(o.tax_amount, o.tax)],
            [tx("الإكرامية", "Tip"), o.tip_amount],
            [
                tx("الخصم", "Discount"),
                pick(o.discount_amount, o.discount),
                "- ",
            ],
        ];
        return (
            <>
                <section className="od-hero">
                    <Pic
                        src={st.logo}
                        name={o.store_name}
                        className="od-logo"
                    />
                    <div className="od-grow">
                        <h1>{o.store_name}</h1>
                        <p>
                            <I n={typeIcon} size={18} /> {typeName}{" "}
                            <bdi>#{o.order_number}</bdi>
                        </p>
                    </div>
                    {st.slug && (
                        <Link className="od-btn light" to={`/s/${st.slug}`}>
                            <I n="store" size={18} />
                            {tx("افتح المطعم", "Open restaurant")}
                        </Link>
                    )}
                </section>

                <section className="od-box">
                    <div className="od-row">
                        <h3 className="od-grow">
                            {tx("حالة الطلب", "Status")}
                        </h3>
                        {badge(o.status)}
                    </div>
                    {at >= 0 && (
                        <ol className="od-steps">
                            {flow.map((s, n) => (
                                <li
                                    key={s}
                                    className={`${n <= at ? "done" : ""} ${n === at ? "now" : ""}`}
                                >
                                    <i>{n + 1}</i>
                                    <span>{status[s]}</span>
                                    {times[s] && (
                                        <small>{date(times[s], "short")}</small>
                                    )}
                                </li>
                            ))}
                        </ol>
                    )}
                </section>

                <div className="od-cols">
                    <section className="od-box">
                        <h3>
                            {tx("الأصناف", "Items")} ({items.length})
                        </h3>
                        {items.map((i) => (
                            <article className="od-item" key={i.id}>
                                <Pic
                                    src={imageOf(i)}
                                    name={i.product_name}
                                    className="od-img"
                                />
                                <div className="od-grow">
                                    <h4>{i.product_name}</h4>
                                    {i.variant_name && (
                                        <small>
                                            {tx("الحجم", "Size")}:{" "}
                                            {i.variant_name}
                                        </small>
                                    )}
                                    {extrasOf(i) && (
                                        <small>{extrasOf(i)}</small>
                                    )}
                                    {i.notes && <small>{i.notes}</small>}
                                    <small>
                                        {i.quantity} ×{" "}
                                        {money(
                                            pick(
                                                i.unit_price,
                                                i.price,
                                                Number(i.line_total) /
                                                    (i.quantity || 1),
                                            ),
                                        )}
                                    </small>
                                </div>
                                <b className="od-money">
                                    {money(i.line_total)}
                                </b>
                            </article>
                        ))}
                    </section>

                    <div>
                        <section className="od-box">
                            <h3>{tx("تفاصيل الطلب", "Order details")}</h3>
                            <Facts
                                rows={[
                                    [
                                        tx("رقم الطلب", "Order number"),
                                        <bdi>#{o.order_number}</bdi>,
                                    ],
                                    [
                                        tx("طريقة الاستلام", "Order type"),
                                        typeName,
                                    ],
                                    [
                                        tx("وقت الطلب", "Ordered at"),
                                        date(pick(o.placed_at, o.created_at)),
                                        true,
                                    ],
                                    [
                                        tx("ميعاد الحجز", "Booking time"),
                                        date(o.scheduled_for),
                                        true,
                                    ],
                                    [
                                        tx("طريقة الدفع", "Payment"),
                                        methods[o.payment_method ?? "cash"] ??
                                            o.payment_method,
                                    ],
                                    [
                                        tx("حالة الدفع", "Payment status"),
                                        payments[o.payment_status] ??
                                            o.payment_status,
                                    ],
                                    [
                                        tx("الترابيزة", "Table"),
                                        o.table_number,
                                    ],
                                    [
                                        tx("ملاحظاتك", "Your notes"),
                                        pick(o.customer_notes, o.notes),
                                        true,
                                    ],
                                    [
                                        tx("سبب الإلغاء", "Reason"),
                                        pick(
                                            o.cancellation_reason,
                                            o.cancel_reason,
                                            o.rejection_reason,
                                        ),
                                        true,
                                    ],
                                ]}
                            />
                        </section>

                        {a && (
                            <section className="od-box">
                                <h3>
                                    {tx("عنوان التوصيل", "Delivery address")}
                                </h3>
                                <Facts
                                    rows={[
                                        [tx("الاسم", "Name"), a.recipient_name],
                                        [
                                            tx("الموبايل", "Phone"),
                                            phone && (
                                                <a href={`tel:${phone}`}>
                                                    <bdi>{phone}</bdi>
                                                </a>
                                            ),
                                        ],
                                        [tx("المدينة", "City"), a.city],
                                        [tx("المنطقة", "Area"), a.area],
                                        [
                                            tx("الشارع", "Street"),
                                            a.street,
                                            true,
                                        ],
                                        [
                                            tx("العمارة", "Building"),
                                            a.building,
                                        ],
                                        [tx("الدور", "Floor"), a.floor],
                                        [tx("الشقة", "Flat"), a.apartment],
                                        [
                                            tx("علامة مميزة", "Landmark"),
                                            a.landmark,
                                            true,
                                        ],
                                    ]}
                                />
                            </section>
                        )}

                        <section className="od-box">
                            <h3>{tx("الفاتورة", "Invoice")}</h3>
                            <dl>
                                <div>
                                    <dt>{tx("المنتجات", "Items")}</dt>
                                    <dd>{money(subtotal)}</dd>
                                </div>
                                {bill
                                    .filter(([, v]) => Number(v) > 0)
                                    .map(([k, v, sign]) => (
                                        <div key={k}>
                                            <dt>{k}</dt>
                                            <dd>
                                                {sign}
                                                {money(v)}
                                            </dd>
                                        </div>
                                    ))}
                                <div className="od-total">
                                    <dt>{tx("الإجمالي", "Total")}</dt>
                                    <dd>{money(o.total_amount)}</dd>
                                </div>
                            </dl>
                            {o.status === "pending" &&
                                (confirm ? (
                                    <div className="od-row">
                                        <button
                                            className="od-btn od-grow"
                                            disabled={busy}
                                            onClick={cancel}
                                        >
                                            {tx(
                                                "أيوه، إلغي الطلب",
                                                "Yes, cancel it",
                                            )}
                                        </button>
                                        <button
                                            className="od-btn soft"
                                            onClick={() => setConfirm(false)}
                                        >
                                            {tx("رجوع", "Keep it")}
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        className="od-btn soft wide"
                                        onClick={() => setConfirm(true)}
                                    >
                                        {tx("إلغاء الطلب", "Cancel order")}
                                    </button>
                                ))}
                        </section>
                    </div>
                </div>
            </>
        );
    };

    const links: [string, string, IconName][] = [
        [ROUTES.home, tx("الرئيسية", "Home"), "store"],
        [ROUTES.cart, tx("السلة", "Cart"), "bag"],
        ["/orders", tx("طلباتي", "Orders"), "clock"],
        ["/wishlist", tx("المفضلة", "Wishlist"), "heart"],
    ];

    return (
        <div className="od">
            <aside className="od-side">
                <nav>
                    {links.map(([to, label, icon]) => (
                        <Link
                            key={to}
                            to={to}
                            className={to === "/orders" ? "on" : ""}
                        >
                            <I n={icon} size={20} />
                            {label}
                        </Link>
                    ))}
                </nav>
                <small>{tx("فلتر الطلبات", "Filter orders")}</small>
                {tabs.map(([k, label, icon, fn]) => (
                    <button
                        key={k}
                        className={tab === k ? "on" : ""}
                        onClick={() => setTab(k)}
                    >
                        <I n={icon} size={18} />
                        <span className="od-grow">{label}</span>
                        <em>{data?.filter(fn).length ?? 0}</em>
                    </button>
                ))}
            </aside>

            <main>
                <div className="od-top">
                    {orderId ? (
                        <button className="od-btn soft" onClick={back}>
                            {tx("رجوع", "Back")}
                        </button>
                    ) : (
                        <h1>{tx("طلباتي", "My orders")}</h1>
                    )}
                    <button className="od-btn soft" onClick={reload}>
                        <I n="refresh" size={18} />
                        {tx("تحديث", "Refresh")}
                    </button>
                </div>

                {error && (
                    <p className="od-alert" role="alert">
                        {error}
                    </p>
                )}
                {!data &&
                    !error &&
                    [1, 2, 3].map((n) => (
                        <div key={n} className="od-box">
                            <div className="ui-skel ui-line" />
                            <div className="ui-skel ui-line" />
                        </div>
                    ))}

                {data &&
                    orderId &&
                    (order ? (
                        details(order)
                    ) : (
                        <p className="od-empty">
                            {tx("الطلب ده مش موجود", "Order not found")}
                        </p>
                    ))}

                {data && !orderId && (
                    <>
                        <nav className="od-tabs">
                            {tabs.map(([k, label, , fn]) => (
                                <button
                                    key={k}
                                    className={tab === k ? "on" : ""}
                                    onClick={() => setTab(k)}
                                >
                                    {label} ({data.filter(fn).length})
                                </button>
                            ))}
                        </nav>
                        {list?.length ? (
                            <div className="od-list">{list.map(card)}</div>
                        ) : (
                            <div className="od-empty">
                                <I n="bag" size={36} />
                                <p>{tx("مفيش طلبات هنا", "No orders here")}</p>
                                <Link className="od-btn" to={ROUTES.home}>
                                    {tx("اكتشف المطاعم", "Explore restaurants")}
                                </Link>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
