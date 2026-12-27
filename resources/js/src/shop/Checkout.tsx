import { useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "../routes";
import { api, useLoad, useTx } from "./api";
import { Shell } from "./CartWishlist";
import I, { type IconName } from "./icons";
import "./checkout.css";

const imageOf = (x: any): string | undefined =>
    x?.image_url ||
    x?.image ||
    x?.product_image ||
    x?.photo ||
    x?.product?.image_url ||
    x?.product?.image;

function Pic({ src, name }: { src?: string; name?: string }) {
    const [bad, setBad] = useState("");
    return (
        <span className="od-pic">
            {src && bad !== src ? (
                <img src={src} alt={name ?? ""} onError={() => setBad(src)} />
            ) : (
                name?.charAt(0)
            )}
        </span>
    );
}

const Step = ({
    n,
    title,
    children,
}: {
    n: number;
    title: string;
    children: ReactNode;
}) => (
    <section className="od-box">
        <h3 className="co-title">
            <i>{n}</i>
            {title}
        </h3>
        {children}
    </section>
);

export default function Checkout() {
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

    const types: Record<string, [string, IconName]> = {
        pickup: [tx("استلام من المطعم", "Pickup"), "store"],
        delivery: [tx("دليفري", "Delivery"), "bike"],
        dine_in: [tx("حجز ترابيزة", "Book a table"), "table"],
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
        setError("");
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
        <Shell
            path={ROUTES.cart}
            title={tx("إتمام الطلب", "Checkout")}
            error={error}
            loading={!s}
        >
            {s && (
                <form className="co" onSubmit={submit}>
                    <div>
                        <Step
                            n={1}
                            title={tx(
                                "هتستلم طلبك إزاي؟",
                                "How do you want it?",
                            )}
                        >
                            <div className="co-types">
                                {s.types.map((t: string) => (
                                    <button
                                        type="button"
                                        key={t}
                                        className={current === t ? "on" : ""}
                                        aria-pressed={current === t}
                                        onClick={() => setType(t)}
                                    >
                                        <I
                                            n={types[t]?.[1] ?? "bag"}
                                            size={28}
                                        />
                                        {types[t]?.[0] ?? t}
                                    </button>
                                ))}
                            </div>
                        </Step>

                        <Step n={2} title={tx("بياناتك", "Your details")}>
                            <div className="co-form">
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
                                            <span>
                                                {tx("الترابيزة", "Table")}
                                            </span>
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
                        </Step>
                    </div>

                    <section className="od-box co-sum">
                        <h3>{s.name}</h3>
                        {!buyNow &&
                            mine?.items.map((i: any) => (
                                <div className="od-row co-item" key={i.id}>
                                    <Pic src={imageOf(i)} name={i.name} />
                                    <span className="od-grow">
                                        {i.quantity} × {i.name}
                                    </span>
                                    <b>{money(i.line_total)}</b>
                                </div>
                            ))}
                        <dl>
                            {!buyNow && subtotal != null && (
                                <div>
                                    <dt>{tx("المنتجات", "Items")}</dt>
                                    <dd>{money(subtotal)}</dd>
                                </div>
                            )}
                            {current === "delivery" && (
                                <div>
                                    <dt>{tx("التوصيل", "Delivery fee")}</dt>
                                    <dd>{money(s.delivery_fee)}</dd>
                                </div>
                            )}
                            {s.tax_rate > 0 && (
                                <div>
                                    <dt>{tx("الضريبة", "Tax")}</dt>
                                    <dd>{s.tax_rate}%</dd>
                                </div>
                            )}
                            <div>
                                <dt>{tx("الدفع", "Payment")}</dt>
                                <dd>{tx("كاش", "Cash")}</dd>
                            </div>
                            {grand != null && (
                                <div className="od-total">
                                    <dt>{tx("الإجمالي", "Total")}</dt>
                                    <dd>{money(grand)}</dd>
                                </div>
                            )}
                        </dl>
                        {error && (
                            <p className="od-alert" role="alert">
                                {error}
                            </p>
                        )}
                        <button
                            className="od-btn wide"
                            disabled={busy || !s.accepting || !current}
                        >
                            {!s.accepting
                                ? tx("المطعم مقفول حاليًا", "Store is closed")
                                : busy
                                  ? tx("جاري إرسال الطلب", "Placing order")
                                  : tx("تأكيد الطلب", "Place order")}
                        </button>
                    </section>
                </form>
            )}
        </Shell>
    );
}
