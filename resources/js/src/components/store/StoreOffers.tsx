import { useCallback, useEffect, useState } from "react";
import axios, { ensureCsrf } from "../../lib/axios";
import { parseApiError } from "../../lib/apiError";

type Variant = { id: number; name: string; price: number };
type Product = { id: number; name: string; price: number; variants: Variant[] };
type Item = {
    product_id: number | null;
    variant_id: number | null;
    name: string;
    label?: string;
    quantity: number;
};
type Status = "live" | "soon" | "ended" | "off" | "broken";
type Offer = {
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "discount" | "bundle";
    discount_type: "percent" | "price";
    value: number;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    items: Item[];
    original_price: number | null;
    final_price: number | null;
    status: Status;
};
type Draft = Pick<
    Offer,
    "name" | "description" | "type" | "discount_type" | "starts_at" | "ends_at" | "is_active" | "items"
> & { id?: number; value: string | number; image_url?: string | null; remove_image?: boolean };
type Data = { currency: string; products: Product[]; offers: Offer[] };

const URL_ = "/api/store/my/offers";
const emptyItem = (): Item => ({ product_id: null, variant_id: null, name: "", quantity: 1 });
const emptyDraft = (type: Draft["type"]): Draft => ({
    name: "",
    description: "",
    type,
    discount_type: type === "bundle" ? "price" : "percent",
    value: "",
    starts_at: null,
    ends_at: null,
    is_active: true,
    items: [{ ...emptyItem(), quantity: type === "bundle" ? 3 : 1 }],
});

const STATUS: Record<Status, [string, string]> = {
    live: ["شغال دلوقتي", "var(--ok)"],
    soon: ["لسه ما بدأش", "var(--info)"],
    ended: ["انتهى", "var(--mu)"],
    off: ["متوقف", "var(--warn)"],
    broken: ["محتاج تعديل", "var(--bad)"],
};

/* الألوان جاية من متغيرات الثيم العامة، فأي تغيير فيها بيسمع هنا */
const CSS = `
.of{container-type:inline-size;width:100%;max-width:980px;margin-inline:auto;display:flex;flex-direction:column;gap:14px;color:var(--ink);font-family:var(--fb);text-align:start}
.of *{box-sizing:border-box}
.of h1,.of h3,.of p{margin:0}
.of h1,.of h3{color:var(--h)}.of h1{font-size:22px}.of h3{font-size:16px}
.of :focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.of-muted{font-size:13px;color:var(--mu)}
.of-err{color:var(--bad)}
.of-card{background:var(--cr);border:1px solid var(--ln);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:12px;min-width:0}
.of-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
.of-img{width:100%;height:150px;object-fit:cover;border-radius:14px;background:var(--sd)}
.of-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.of-between{justify-content:space-between}
.of-badge{padding:2px 12px;border-radius:99px;font-size:12px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent)}
.of-price{font-size:19px;font-weight:700;color:var(--ac)}
.of-old{color:var(--mu);text-decoration:line-through}
.of-btn{min-height:40px;padding:0 16px;border:1.5px solid var(--ac);border-radius:12px;background:var(--ac);color:var(--cr);font:600 14px var(--fb);cursor:pointer}
.of-btn:disabled{opacity:.55;cursor:wait}
.of-btn.line{background:transparent;border-color:var(--ln);color:var(--h)}
.of-btn.danger{background:transparent;border-color:var(--ln);color:var(--bad)}
.of-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.of-field{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--mu);min-width:0}
.of-input{width:100%;min-width:0;min-height:44px;padding:8px 14px;border:1.5px solid var(--ln);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit}
.of-item{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));align-items:end;gap:10px;padding:12px;border:1px solid var(--ln);border-radius:14px}
.of-empty{text-align:center;color:var(--mu);padding:28px;border:1px dashed var(--ln);border-radius:16px}
@container (max-width:600px){.of-grid{grid-template-columns:minmax(0,1fr)}}
`;

export default function StoreOffers() {
    const [data, setData] = useState<Data | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [image, setImage] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setError("");
        try {
            const res = await axios.get(URL_);
            setData(res.data.data);
        } catch {
            setError("تعذر تحميل العروض");
        }
    }, []);
    useEffect(() => {
        load();
    }, [load]);
    useEffect(() => {
        const url = image ? URL.createObjectURL(image) : null;
        setPreview(url);
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [image]);

    const open = (d: Draft | null) => {
        setDraft(d);
        setImage(null);
        setError("");
    };

    const send = async (path: string, body?: FormData, method: "post" | "delete" = "post") => {
        setBusy(true);
        setError("");
        try {
            await ensureCsrf();
            const res = await axios.request({ url: path ? `${URL_}/${path}` : URL_, method, data: body });
            setData(res.data.data);
            return true;
        } catch (e) {
            const p = parseApiError(e);
            setError(Object.values(p.fields as Record<string, string>)[0] ?? "تعذر الحفظ، حاول تاني");
            return false;
        } finally {
            setBusy(false);
        }
    };

    if (!data)
        return (
            <div className="of" dir="rtl">
                <style>{CSS}</style>
                {error ? (
                    <div className="of-empty">
                        <p>{error}</p>
                        <button type="button" className="of-btn" onClick={load}>إعادة المحاولة</button>
                    </div>
                ) : (
                    <p className="of-muted">جاري التحميل…</p>
                )}
            </div>
        );

    const money = (n: number) => `${Number(n.toFixed(2))} ${data.currency}`;
    const find = (id: number | null) => data.products.find((p) => p.id === id);

    if (draft) {
        const bundle = draft.type === "bundle";
        const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });
        const setItem = (i: number, patch: Partial<Item>) =>
            set({ items: draft.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

        const prices = draft.items.map((item) => {
            const product = find(item.product_id);
            if (!product) return null;
            const price = product.variants.length
                ? product.variants.find((v) => v.id === item.variant_id)?.price
                : product.price;
            return price === undefined ? null : price * item.quantity;
        });
        const original = prices.every((p) => p !== null)
            ? prices.reduce<number>((sum, p) => sum + (p ?? 0), 0)
            : null;
        const value = Number(draft.value);
        const final = !value
            ? null
            : draft.discount_type === "price"
              ? value
              : original === null ? null : original * (1 - value / 100);
        const shown = preview ?? (draft.remove_image ? null : draft.image_url);

        const save = async () => {
            const { id, image_url, ...fields } = draft;
            const body = new FormData();
            body.append("data", JSON.stringify(fields));
            if (image) body.append("image", image);
            if (await send(id ? String(id) : "", body)) open(null);
        };

        return (
            <form className="of" dir="rtl" onSubmit={(e) => { e.preventDefault(); save(); }}>
                <style>{CSS}</style>
                <h1>{draft.id ? "تعديل" : "إضافة"} {bundle ? "عرض مجمّع" : "خصم على صنف"}</h1>

                <section className="of-card">
                    <label className="of-field">
                        اسم العرض
                        <input className="of-input" required maxLength={150} value={draft.name}
                            placeholder={bundle ? "مثال: 3 سندوتشات" : "مثال: خصم الويك إند"}
                            onChange={(e) => set({ name: e.target.value })} />
                    </label>
                    <label className="of-field">
                        الوصف
                        <textarea className="of-input" rows={3} maxLength={1000} value={draft.description ?? ""}
                            onChange={(e) => set({ description: e.target.value })} />
                    </label>
                    {shown && <img className="of-img" src={shown} alt="" />}
                    <label className="of-field">
                        صورة العرض (اختياري، حد أقصى 2 ميجا)
                        <input className="of-input" type="file" accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => { setImage(e.target.files?.[0] ?? null); set({ remove_image: false }); }} />
                    </label>
                    {shown && (
                        <button type="button" className="of-btn danger"
                            onClick={() => { setImage(null); set({ remove_image: true }); }}>
                            حذف الصورة
                        </button>
                    )}
                </section>

                <section className="of-card">
                    <h3>{bundle ? "محتويات العرض" : "الصنف"}</h3>
                    {draft.items.map((item, i) => {
                        const product = find(item.product_id);
                        return (
                            <div className="of-item" key={i}>
                                <label className="of-field">
                                    الصنف
                                    <select className="of-input" required={!bundle} value={item.product_id ?? ""}
                                        onChange={(e) => setItem(i, {
                                            product_id: e.target.value ? Number(e.target.value) : null,
                                            variant_id: null,
                                            name: "",
                                        })}>
                                        <option value="">{bundle ? "صنف مش في المنيو" : "اختار صنف"}</option>
                                        {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </label>
                                {bundle && !item.product_id && (
                                    <label className="of-field">
                                        اسم الصنف
                                        <input className="of-input" required maxLength={100} value={item.name}
                                            onChange={(e) => setItem(i, { name: e.target.value })} />
                                    </label>
                                )}
                                {!!product?.variants.length && (
                                    <label className="of-field">
                                        الحجم
                                        <select className="of-input" required value={item.variant_id ?? ""}
                                            onChange={(e) => setItem(i, { variant_id: Number(e.target.value) || null })}>
                                            <option value="">اختار الحجم</option>
                                            {product.variants.map((v) => (
                                                <option key={v.id} value={v.id}>{v.name} - {money(v.price)}</option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                                {bundle && (
                                    <label className="of-field">
                                        الكمية
                                        <input className="of-input" type="number" required min={1} max={50} value={item.quantity || ""}
                                            onChange={(e) => setItem(i, { quantity: Number(e.target.value) })} />
                                    </label>
                                )}
                                {bundle && draft.items.length > 1 && (
                                    <button type="button" className="of-btn danger"
                                        onClick={() => set({ items: draft.items.filter((_, j) => j !== i) })}>
                                        حذف
                                    </button>
                                )}
                            </div>
                        );
                    })}
                    {bundle && draft.items.length < 20 && (
                        <button type="button" className="of-btn line"
                            onClick={() => set({ items: [...draft.items, emptyItem()] })}>
                            + صنف تاني
                        </button>
                    )}
                </section>

                <section className="of-card">
                    <h3>السعر والمدة</h3>
                    <div className="of-grid">
                        {!bundle && (
                            <label className="of-field">
                                نوع الخصم
                                <select className="of-input" value={draft.discount_type}
                                    onChange={(e) => set({ discount_type: e.target.value as Draft["discount_type"], value: "" })}>
                                    <option value="percent">نسبة مئوية %</option>
                                    <option value="price">سعر جديد</option>
                                </select>
                            </label>
                        )}
                        <label className="of-field">
                            {draft.discount_type === "percent" ? "نسبة الخصم %" : `سعر العرض (${data.currency})`}
                            <input className="of-input" type="number" required value={draft.value}
                                min={draft.discount_type === "percent" ? 1 : 0.01}
                                max={draft.discount_type === "percent" ? 99 : undefined}
                                step={draft.discount_type === "percent" ? 1 : 0.01}
                                onChange={(e) => set({ value: e.target.value })} />
                        </label>
                        <label className="of-field">
                            يبدأ (اختياري)
                            <input className="of-input" type="datetime-local" value={draft.starts_at ?? ""}
                                onChange={(e) => set({ starts_at: e.target.value || null })} />
                        </label>
                        <label className="of-field">
                            ينتهي (اختياري)
                            <input className="of-input" type="datetime-local" value={draft.ends_at ?? ""}
                                onChange={(e) => set({ ends_at: e.target.value || null })} />
                        </label>
                    </div>
                    <label className="of-row">
                        <input type="checkbox" checked={draft.is_active}
                            onChange={(e) => set({ is_active: e.target.checked })} />
                        العرض مفعّل
                    </label>
                    {final !== null && (
                        <p className="of-row">
                            {original !== null && <span className="of-old">{money(original)}</span>}
                            <span className="of-price">{money(final)}</span>
                            {original !== null && original > final && (
                                <span className="of-muted">توفير {money(original - final)}</span>
                            )}
                        </p>
                    )}
                </section>

                {error && <p className="of-err" role="alert">{error}</p>}
                <div className="of-row">
                    <button type="submit" className="of-btn" disabled={busy}>{busy ? "جاري الحفظ…" : "حفظ العرض"}</button>
                    <button type="button" className="of-btn line" onClick={() => open(null)}>إلغاء</button>
                </div>
            </form>
        );
    }

    return (
        <div className="of" dir="rtl">
            <style>{CSS}</style>
            <header>
                <h1>العروض</h1>
                <p className="of-muted">اعمل خصم على صنف، أو جمّع أصناف في عرض بسعر واحد.</p>
            </header>
            <div className="of-row">
                <button type="button" className="of-btn" onClick={() => open(emptyDraft("bundle"))}>+ عرض مجمّع</button>
                <button type="button" className="of-btn line" disabled={!data.products.length}
                    onClick={() => open(emptyDraft("discount"))}>
                    + خصم على صنف
                </button>
            </div>
            {error && <p className="of-err" role="alert">{error}</p>}
            {!data.offers.length && <div className="of-empty">لسه مفيش عروض. ابدأ بأول عرض.</div>}

            <div className="of-list">
                {data.offers.map((o) => (
                    <article className="of-card" key={o.id}>
                        {o.image_url && <img className="of-img" src={o.image_url} alt="" />}
                        <div className="of-row of-between">
                            <h3>{o.name}</h3>
                            <span className="of-badge" style={{ ["--c" as string]: STATUS[o.status][1] }}>
                                {STATUS[o.status][0]}
                            </span>
                        </div>
                        <p className="of-muted">{o.items.map((i) => `${i.quantity} × ${i.label}`).join(" + ")}</p>
                        <p className="of-row">
                            {o.original_price !== null && <span className="of-old">{money(o.original_price)}</span>}
                            {o.final_price !== null && <span className="of-price">{money(o.final_price)}</span>}
                            {o.discount_type === "percent" && (
                                <span className="of-badge" style={{ ["--c" as string]: "var(--ac)" }}>خصم {o.value}%</span>
                            )}
                        </p>
                        {o.ends_at && <p className="of-muted">لحد {o.ends_at.replace("T", " ")}</p>}
                        <div className="of-row">
                            <button type="button" className="of-btn line" onClick={() => open({ ...o })}>تعديل</button>
                            <button type="button" className="of-btn line" disabled={busy}
                                onClick={() => send(`${o.id}/toggle`)}>
                                {o.is_active ? "إيقاف" : "تفعيل"}
                            </button>
                            <button type="button" className="of-btn danger" disabled={busy}
                                onClick={() => window.confirm("متأكد من الحذف؟") && send(String(o.id), undefined, "delete")}>
                                حذف
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}
