import { useCallback, useEffect, useState } from "react";
import { useAdminLang } from "../../../i18n/AdminLang";
import { adminApi } from "../../api/adminApi";
import FormSheet from "./FormSheet";
import { errorText, ListResponse, SdPager } from "./ResourcePanel";
import { Field, money, Opt, Row } from "./fields";

const STATUS: Opt[] = [["pending", "جديد"], ["accepted", "مقبول"], ["preparing", "بيتحضر"], ["ready", "جاهز"],
    ["out_for_delivery", "في الطريق"], ["completed", "مكتمل"], ["cancelled", "ملغي"], ["rejected", "مرفوض"]];
const label = (s: string) => STATUS.find(([k]) => k === s)?.[1] ?? s;

const EDIT: Field[] = [
    { name: "status", label: "حالة الطلب", type: "select", options: STATUS },
    { name: "payment_status", label: "حالة الدفع", type: "select", options: [["unpaid", "غير مدفوع"], ["paid", "مدفوع"], ["partially_refunded", "مسترد جزئيًا"], ["refunded", "مسترد"], ["failed", "فشل"]] },
    { name: "table_number", label: "رقم الترابيزة" },
    { name: "customer_notes", label: "ملاحظات", type: "area" },
    { name: "note", label: "سبب أو تعليق على التغيير" },
];

function NewOrder({ storeId, onDone, onCancel }: { storeId: number; onDone: () => void; onCancel: () => void }) {
    const { t } = useAdminLang();
    const [head, setHead] = useState({ customer_phone: "", type: "pickup", payment_method: "cash", table_number: "", address: "", customer_notes: "" });
    const [lines, setLines] = useState([{ product_id: "", variant_id: "", quantity: "1" }]);
    const [products, setProducts] = useState<Row[]>([]);
    const [variants, setVariants] = useState<Row[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const get = (k: string) => adminApi(`stores/${storeId}/r/${k}?per_page=500`) as Promise<ListResponse>;
        Promise.all([get("products"), get("product_variants")])
            .then(([p, v]) => { setProducts(p.rows); setVariants(v.rows); })
            .catch((e) => setError(errorText(e)));
    }, [storeId]);

    const line = (i: number, patch: Row) => setLines(lines.map((l, x) => (x === i ? { ...l, ...patch } : l)));
    const text = (name: keyof typeof head, title: string) => (
        <label className="sd-field"><span>{t(title)}</span>
            <input value={head[name]} onChange={(e) => setHead({ ...head, [name]: e.target.value })} />
        </label>
    );
    const choose = (name: "type" | "payment_method", title: string, options: Opt[]) => (
        <label className="sd-field"><span>{t(title)}</span>
            <select value={head[name]} onChange={(e) => setHead({ ...head, [name]: e.target.value })}>
                {options.map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
            </select>
        </label>
    );

    const save = async () => {
        setBusy(true);
        setError("");
        try {
            await adminApi(`stores/${storeId}/orders`, "POST", {
                ...head,
                items: lines.filter((l) => l.product_id).map((l) => ({ ...l, variant_id: l.variant_id || null })),
            });
            onDone();
        } catch (e) { setError(errorText(e)); setBusy(false); }
    };

    return (
        <div className="sd-form">
            <h3>{t("طلب جديد")}</h3>
            <fieldset>
                {text("customer_phone", "جوال العميل")}
                {choose("type", "نوع الطلب", [["pickup", "استلام"], ["delivery", "توصيل"], ["dine_in", "في المكان"]])}
                {choose("payment_method", "الدفع", [["cash", "كاش"], ["card", "بطاقة"], ["wallet", "محفظة"]])}
                {head.type === "dine_in" && text("table_number", "رقم الترابيزة")}
                {head.type === "delivery" && text("address", "عنوان التوصيل")}
                {text("customer_notes", "ملاحظات")}
            </fieldset>
            {lines.map((l, i) => (
                <div className="sd-bar" key={i}>
                    <select aria-label={t("المنتج")} value={l.product_id} onChange={(e) => line(i, { product_id: e.target.value, variant_id: "" })}>
                        <option value="">{t("المنتج")}</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <select aria-label={t("الحجم")} value={l.variant_id} onChange={(e) => line(i, { variant_id: e.target.value })}>
                        <option value="">{t("الحجم")}</option>
                        {variants.filter((v) => String(v.product_id) === l.product_id).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                    <input type="number" min={1} aria-label={t("الكمية")} value={l.quantity} onChange={(e) => line(i, { quantity: e.target.value })} />
                    {lines.length > 1 && <button type="button" className="sd-btn" onClick={() => setLines(lines.filter((_, x) => x !== i))}>{t("حذف")}</button>}
                </div>
            ))}
            <button type="button" className="sd-btn" onClick={() => setLines([...lines, { product_id: "", variant_id: "", quantity: "1" }])}>{t("إضافة صنف")}</button>
            {error && <p className="sd-err">{error}</p>}
            <div className="sd-actions">
                <button type="button" className="sd-btn primary" disabled={busy} onClick={save}>{t("إنشاء الطلب")}</button>
                <button type="button" className="sd-btn" onClick={onCancel}>{t("رجوع")}</button>
            </div>
        </div>
    );
}

export default function OrdersPanel({ storeId }: { storeId: number }) {
    const { t } = useAdminLang();
    const base = `stores/${storeId}/orders`;
    const [data, setData] = useState<ListResponse | null>(null);
    const [f, setF] = useState({ q: "", status: "", page: 1 });
    const [open, setOpen] = useState<Row | null>(null);
    const [creating, setCreating] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setError("");
        try {
            const params = new URLSearchParams({ q: f.q, status: f.status, page: String(f.page) });
            setData(await adminApi(`${base}?${params}`) as ListResponse);
        } catch (e) { setError(errorText(e)); }
    }, [base, f]);
    useEffect(() => { load(); }, [load]);

    const show = async (id: number) => {
        setError("");
        setConfirm(false);
        try { setOpen(await adminApi(`${base}/${id}`) as Row); }
        catch (e) { setError(errorText(e)); }
    };

    if (creating) return <NewOrder storeId={storeId} onCancel={() => setCreating(false)} onDone={() => { setCreating(false); load(); }} />;

    if (open) {
        const o = open.order;
        const remove = async () => {
            setError("");
            try { await adminApi(`${base}/${o.id}`, "DELETE"); setOpen(null); load(); }
            catch (e) { setError(errorText(e)); }
        };
        return (
            <section>
                <div className="sd-bar">
                    <button type="button" className="sd-btn" onClick={() => { setOpen(null); load(); }}>{t("رجوع")}</button>
                    <h3>{t("طلب")} {o.order_number}</h3>
                    <button type="button" className="sd-btn danger" onClick={() => (confirm ? remove() : setConfirm(true))}>{t(confirm ? "تأكيد الحذف" : "حذف الطلب")}</button>
                </div>
                {error && <p className="sd-err">{error}</p>}
                <p>{open.customer?.name} <bdi>{open.customer?.phone}</bdi></p>
                {o.delivery_address && <p>{typeof o.delivery_address === "string" ? Object.values(JSON.parse(o.delivery_address)).filter(Boolean).join("، ") : ""}</p>}
                <ul className="sd-list">
                    {open.items.map((i: Row) => (
                        <li key={i.id}>
                            <div className="sd-main">
                                <b>{i.quantity} × {i.product_name} {i.variant_name}</b>
                                <span>{[...i.options.map((x: Row) => x.option_name), i.notes].filter(Boolean).join("، ")}</span>
                            </div>
                            <b>{money(i.line_total)}</b>
                        </li>
                    ))}
                </ul>
                <dl className="sd-totals">
                    {([["المجموع", o.subtotal], ["الخصم", o.discount_amount], ["الضريبة", o.tax_amount], ["التوصيل", o.delivery_fee], ["الإكرامية", o.tip_amount], ["الإجمالي", o.total_amount], ["العمولة", o.commission_amount], ["صافي المتجر", o.store_net_amount]] as [string, number][])
                        .map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{money(v)}</dd></div>)}
                </dl>
                {open.payments.map((p: Row) => <p key={p.id}>{t("دفعة")}: {money(p.amount)}، {p.method}، {p.status}</p>)}
                {open.delivery && <p>{t("التوصيل")}: {open.delivery.status}</p>}
                <ul>{open.history.map((h: Row) => <li key={h.id}>{t(label(h.to_status))} <bdi>{String(h.created_at)}</bdi> {h.note}</li>)}</ul>
                <FormSheet key={o.id} title="تعديل الطلب" groups={[["", EDIT]]} row={o}
                    onSave={async (body) => { await adminApi(`${base}/${o.id}`, "PATCH", body); await show(o.id); }} />
            </section>
        );
    }

    return (
        <section>
            <div className="sd-bar">
                <h3>{t("الطلبات")} {data && <small>{data.total}</small>}</h3>
                <input type="search" placeholder={t("رقم الطلب أو العميل")} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} />
                <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}>
                    <option value="">{t("كل الحالات")}</option>
                    {STATUS.map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
                </select>
                <button type="button" className="sd-btn primary" onClick={() => setCreating(true)}>{t("طلب جديد")}</button>
            </div>
            {error && <p className="sd-err">{error}</p>}
            {data?.rows.length === 0 && <p className="sd-empty">{t("لا توجد طلبات")}</p>}
            <ul className="sd-list">
                {data?.rows.map((o) => (
                    <li key={o.id}>
                        <div className="sd-main"><b>{o.order_number}، {o.customer_name}</b><span>{t(label(o.status))}، {money(o.total_amount)}</span></div>
                        <button type="button" className="sd-btn" onClick={() => show(o.id)}>{t("عرض وتعديل")}</button>
                    </li>
                ))}
            </ul>
            <SdPager data={data} onPage={(page) => setF({ ...f, page })} />
        </section>
    );
}
