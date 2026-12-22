import { useCallback, useEffect, useState } from "react";
import axios, { ensureCsrf } from "../../lib/axios";
import { parseApiError } from "../../lib/apiError";

type Choice = {
    id?: number;
    name: string;
    price: number | string;
    is_available: boolean;
};
type Group = {
    id?: number;
    name: string;
    is_required: boolean;
    max_select: number;
    options: Choice[];
};
type Draft = {
    kind: "categories" | "products";
    id?: number;
    name: string;
    description: string | null;
    image_url?: string | null;
    remove_image?: boolean;
    is_active?: boolean;
    category_id?: number;
    price?: number | string;
    is_available?: boolean;
    is_featured?: boolean;
    prep_minutes?: number | string | null;
    calories?: number | string | null;
    variants?: Choice[];
    groups?: Group[];
};
type Product = Omit<Draft, "kind"> & { id: number };
type Category = Omit<Draft, "kind"> & { id: number; products: Product[] };

const URL_ = "/api/store/my/menu";
const choice = (): Choice => ({ name: "", price: 0, is_available: true });

/* كل الكلاسات تبدأ بـ mn عشان ما تتخانقش مع ستايلات المشروع العامة */
const DARK =
    "--bg:#0F0806;--cr:#1B100A;--sd:#2A190F;--ln:#3D2618;--h:#FFEBD2;--ink:#FFF3E6;--mu:#CBAA8E;--red:#D9361F;--ok:#4ADE80;--bad:#FF7A66;color-scheme:dark";

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap");
.mn{--bg:#FAF4EC;--cr:#FFF;--sd:#FFF0D6;--ln:#EFDFCB;--h:#3B1A08;--ink:#2E1608;--mu:#7A5A46;--red:#C92A16;--or:#F26A1B;--ok:#14803F;--bad:#C92A16;
  container-type:inline-size;width:100%;max-width:980px;min-width:0;margin-inline:auto;padding:22px 16px 40px;display:flex;flex-direction:column;align-items:stretch;gap:14px;border-radius:20px;background:var(--bg);color:var(--ink);font:400 14.5px/1.65 'IBM Plex Sans Arabic',Tahoma,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;text-align:start}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .mn{${DARK}}}
:root[data-theme="dark"] .mn{${DARK}}
.mn *{box-sizing:border-box}
.mn h1,.mn h3,.mn p{margin:0;padding:0}
.mn h1,.mn h3{color:var(--h);line-height:1.4;font-family:inherit}.mn h1{font-size:22px}.mn h3{font-size:15.5px}
.mn label{margin:0;font-weight:400}
.mn img{display:block;max-width:100%;margin:0}
.mn :focus-visible{outline:2px solid var(--or);outline-offset:2px}

.mn .mn-hint{font-size:12.5px;color:var(--mu)}
.mn .mn-err{color:var(--bad)}
.mn .mn-card{display:block;margin:0;padding:18px;min-width:0;background:var(--cr);border:1px solid var(--ln);border-radius:20px}
.mn .mn-title{margin-bottom:12px}
.mn .mn-empty{text-align:center;color:var(--mu);padding:24px 12px;border:1px dashed var(--ln);border-radius:16px}

.mn .mn-btn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-height:42px;margin:0;padding:0 18px;border:1.5px solid var(--red);border-radius:12px;background:var(--red);color:#fff;font:600 14px/1 'IBM Plex Sans Arabic',Tahoma,sans-serif;white-space:nowrap;cursor:pointer}
.mn .mn-btn:hover{filter:brightness(1.07)}
.mn .mn-btn:disabled{opacity:.55;cursor:wait}
.mn .mn-btn.line{background:transparent;border-color:var(--ln);color:var(--h)}
.mn .mn-btn.line:hover{background:var(--sd)}
.mn .mn-btn.danger{background:transparent;border-color:var(--ln);color:var(--bad)}
.mn .mn-btn.sm{min-height:36px;padding:0 12px;font-size:13px;border-radius:10px}
.mn .mn-btn.arrow{width:36px;padding:0}

.mn .mn-input{display:block;width:100%;min-width:0;height:44px;margin:0;padding:0 14px;border:1.5px solid var(--ln);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit;outline:none}
.mn .mn-input:focus{border-color:var(--or)}
.mn textarea.mn-input{height:auto;min-height:92px;padding:10px 14px;resize:vertical}
.mn .mn-field{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:0;font-size:13px;color:var(--mu)}
.mn .mn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}

.mn .mn-switch{position:relative;display:inline-block;width:42px;height:24px;flex:none}
.mn .mn-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;z-index:1}
.mn .mn-switch i{position:absolute;inset:0;border-radius:99px;background:var(--ln)}
.mn .mn-switch i::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:inset-inline-start .15s}
.mn .mn-switch input:checked+i{background:var(--red)}
.mn .mn-switch input:checked+i::after{inset-inline-start:21px}
.mn .mn-switch input:focus-visible+i{outline:2px solid var(--or);outline-offset:2px}
.mn .mn-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:8px 14px;border:1.5px solid var(--ln);border-radius:12px;cursor:pointer}

.mn .mn-badge{display:inline-block;padding:2px 12px;border-radius:99px;font-size:12px;font-weight:700;white-space:nowrap;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent)}
.mn .mn-toolbar{display:flex;gap:10px}
.mn .mn-toolbar .mn-input{flex:1}
.mn .mn-toolbar .mn-btn{min-height:44px}
.mn .mn-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}
.mn .mn-acts{display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-end;gap:6px}
.mn .mn-head .mn-acts{margin-inline-start:auto}
.mn .mn-thumb{width:52px;height:52px;flex:none;object-fit:cover;border-radius:12px;background:var(--sd)}
.mn .mn-noimg{display:flex;align-items:center;justify-content:center;color:var(--mu)}

.mn .mn-tablebox{border:1px solid var(--ln);border-radius:16px;overflow:hidden;margin-bottom:12px}
.mn .mn-table{width:100%;min-width:0;margin:0;border:0;border-collapse:collapse;table-layout:fixed;font-size:14px}
.mn .mn-table th,.mn .mn-table td{padding:10px 12px;border:0;text-align:start;vertical-align:middle;overflow-wrap:break-word}
.mn .mn-table th{background:var(--sd);color:var(--mu);font-size:12.5px;font-weight:600}
.mn .mn-table td{border-top:1px solid var(--ln)}
.mn .c-img{width:76px}
.mn .c-price{width:130px}
.mn .c-status{width:110px}
.mn .c-actions{width:220px}
.mn .c-num{width:130px}
.mn .c-on{width:80px}
.mn .c-del{width:86px}

.mn .mn-media{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:14px}
.mn .mn-preview{width:112px;height:112px;object-fit:cover;border-radius:16px;border:1px dashed var(--ln);background:var(--bg)}
.mn .mn-stack{display:flex;flex-direction:column;gap:12px}
.mn .mn-row{display:flex;flex-wrap:wrap;gap:8px}
.mn .mn-file{position:relative;overflow:hidden}
.mn .mn-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.mn .mn-file:focus-within{outline:2px solid var(--or);outline-offset:2px}

.mn .mn-group{border:1px solid var(--ln);border-radius:16px;padding:14px;margin-bottom:12px;background:var(--bg)}
.mn .mn-group .mn-tablebox{background:var(--cr)}
.mn .mn-group .mn-input{background:var(--cr)}
.mn .mn-grouphead{display:grid;grid-template-columns:minmax(0,1fr) 110px auto auto;align-items:end;gap:10px;margin-bottom:12px}
.mn .mn-grouphead .mn-toggle{gap:10px;height:44px}
.mn .mn-grouphead .mn-btn{min-height:44px}

.mn .mn-save{position:sticky;bottom:0;z-index:5;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:10px;padding:12px 16px;background:var(--cr);border:1px solid var(--ln);border-radius:18px}
.mn .mn-save .mn-err{margin-inline-end:auto}

/* الشاشة أو المساحة الضيقة: كل صف يبقى كارت بدل ما الجدول يتقص */
@container (max-width:680px){
  .mn .mn-grid{grid-template-columns:minmax(0,1fr)}
  .mn .mn-table,.mn .mn-table tbody{display:block}
  .mn .mn-table thead{display:none}
  .mn .mn-table tr{display:grid;gap:8px 10px;align-items:center;padding:12px;border-top:1px solid var(--ln)}
  .mn .mn-table tr:first-child{border-top:0}
  .mn .mn-table td{display:block;width:auto;min-width:0;padding:0;border:0}
  .mn .pt tr{grid-template-columns:52px minmax(0,1fr) auto;grid-template-areas:"img name status" "img price price" "act act act"}
  .mn .pt .c-img{grid-area:img;align-self:start}
  .mn .pt .c-name{grid-area:name}
  .mn .pt .c-price{grid-area:price}
  .mn .pt .c-status{grid-area:status}
  .mn .pt .c-actions{grid-area:act}
  .mn .ct tr{grid-template-columns:minmax(0,1fr) 90px 42px}
  .mn .ct .c-name{grid-column:1}
  .mn .ct .c-del{grid-column:1/-1;justify-self:end}
  .mn .mn-grouphead{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .mn .mn-grouphead .mn-field:first-child{grid-column:1/-1}
  .mn .mn-grouphead .mn-btn{grid-column:1/-1}
}
@container (max-width:440px){
  .mn .mn-toolbar{flex-direction:column}
  .mn .mn-toolbar .mn-input{flex:none}
}
`;

function Switch({
    label,
    value,
    onChange,
}: {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <span className="mn-switch">
            <input
                type="checkbox"
                aria-label={label}
                checked={value}
                onChange={(e) => onChange(e.target.checked)}
            />
            <i />
        </span>
    );
}

function Choices({
    rows,
    onChange,
    label,
}: {
    rows: Choice[];
    onChange: (r: Choice[]) => void;
    label: string;
}) {
    const set = (i: number, patch: Partial<Choice>) =>
        onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    return (
        <>
            {rows.length > 0 && (
                <div className="mn-tablebox">
                    <table className="mn-table ct">
                        <thead>
                            <tr>
                                <th>الاسم</th>
                                <th className="c-num">السعر</th>
                                <th className="c-on">متاح</th>
                                <th className="c-del" />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={r.id ?? `n${i}`}>
                                    <td className="c-name">
                                        <input
                                            className="mn-input"
                                            required
                                            placeholder={label}
                                            aria-label={label}
                                            value={r.name}
                                            onChange={(e) =>
                                                set(i, { name: e.target.value })
                                            }
                                        />
                                    </td>
                                    <td className="c-num">
                                        <input
                                            className="mn-input"
                                            required
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            aria-label="السعر"
                                            value={r.price}
                                            onChange={(e) =>
                                                set(i, {
                                                    price: e.target.value,
                                                })
                                            }
                                        />
                                    </td>
                                    <td className="c-on">
                                        <Switch
                                            label="متاح"
                                            value={r.is_available}
                                            onChange={(is_available) =>
                                                set(i, { is_available })
                                            }
                                        />
                                    </td>
                                    <td className="c-del">
                                        <button
                                            type="button"
                                            className="mn-btn danger sm"
                                            onClick={() =>
                                                onChange(
                                                    rows.filter(
                                                        (_, j) => j !== i,
                                                    ),
                                                )
                                            }
                                        >
                                            حذف
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <button
                type="button"
                className="mn-btn line sm"
                onClick={() => onChange([...rows, choice()])}
            >
                + {label}
            </button>
        </>
    );
}

export default function StoreMenu() {
    const [menu, setMenu] = useState<{
        currency: string;
        categories: Category[];
    } | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [image, setImage] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setError("");
        try {
            const { data } = await axios.get(URL_);
            setMenu(data.data);
        } catch {
            setError("تعذر تحميل المنيو");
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

    const send = async (
        path: string,
        body?: unknown,
        method: "post" | "delete" = "post",
    ) => {
        setBusy(true);
        setError("");
        try {
            await ensureCsrf();
            const { data } = await axios.request({
                url: `${URL_}/${path}`,
                method,
                data: body,
            });
            setMenu(data.data);
            return true;
        } catch (e) {
            const p = parseApiError(e);
            setError(
                Object.values(p.fields as Record<string, string>)[0] ??
                    "تعذر الحفظ، حاول تاني",
            );
            return false;
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        if (!draft) return;
        const { kind, id, image_url, ...fields } = draft;
        const body = new FormData();
        body.append("data", JSON.stringify(fields));
        if (image) body.append("image", image);
        if (await send(id ? `${kind}/${id}` : kind, body)) open(null);
    };

    const remove = (kind: Draft["kind"], id: number) => {
        if (window.confirm("متأكد من الحذف؟"))
            send(`${kind}/${id}`, undefined, "delete");
    };

    const move = (
        type: Draft["kind"],
        list: { id: number }[],
        i: number,
        step: number,
    ) => {
        const ids = list.map((x) => x.id);
        if (i + step < 0 || i + step >= ids.length) return;
        [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
        send("reorder", { type, ids });
    };

    if (!menu)
        return (
            <div className="mn" dir="rtl">
                <style>{CSS}</style>
                {error ? (
                    <div className="mn-empty">
                        <p>{error}</p>
                        <button type="button" className="mn-btn" onClick={load}>
                            إعادة المحاولة
                        </button>
                    </div>
                ) : (
                    <p className="mn-hint">جاري التحميل…</p>
                )}
            </div>
        );

    const set = (patch: Partial<Draft>) =>
        setDraft((d) => d && { ...d, ...patch });
    const field = (
        label: string,
        key: "name" | "price" | "prep_minutes" | "calories",
        type = "text",
        required = false,
    ) => (
        <label className="mn-field">
            {label}
            <input
                className="mn-input"
                type={type}
                min={0}
                step={key === "price" ? "0.01" : undefined}
                required={required}
                value={draft?.[key] ?? ""}
                onChange={(e) =>
                    set({
                        [key]:
                            e.target.value === "" && !required
                                ? null
                                : e.target.value,
                    })
                }
            />
        </label>
    );
    const check = (
        label: string,
        key: "is_active" | "is_available" | "is_featured",
    ) => (
        <label className="mn-toggle">
            <span>{label}</span>
            <Switch
                label={label}
                value={!!draft?.[key]}
                onChange={(v) => set({ [key]: v })}
            />
        </label>
    );

    if (draft) {
        const product = draft.kind === "products";
        const groups = draft.groups ?? [];
        const group = (i: number, patch: Partial<Group>) =>
            set({
                groups: groups.map((g, j) =>
                    j === i ? { ...g, ...patch } : g,
                ),
            });
        const shown = preview ?? (draft.remove_image ? null : draft.image_url);
        return (
            <form
                className="mn"
                dir="rtl"
                onSubmit={(e) => {
                    e.preventDefault();
                    save();
                }}
            >
                <style>{CSS}</style>

                <h1>
                    {draft.id ? "تعديل" : "إضافة"} {product ? "صنف" : "قسم"}
                </h1>

                <section className="mn-card">
                    <h3 className="mn-title">البيانات الأساسية</h3>
                    <div className="mn-media">
                        {shown ? (
                            <img className="mn-preview" src={shown} alt="" />
                        ) : (
                            <div className="mn-preview mn-noimg">لا صورة</div>
                        )}
                        <div>
                            <div className="mn-row">
                                <label className="mn-btn line sm mn-file">
                                    {shown ? "تغيير الصورة" : "رفع صورة"}
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => {
                                            setImage(
                                                e.target.files?.[0] ?? null,
                                            );
                                            set({ remove_image: false });
                                        }}
                                    />
                                </label>
                                {shown && (
                                    <button
                                        type="button"
                                        className="mn-btn danger sm"
                                        onClick={() => {
                                            setImage(null);
                                            set({ remove_image: true });
                                        }}
                                    >
                                        حذف الصورة
                                    </button>
                                )}
                            </div>
                            <p className="mn-hint">حد أقصى 2 ميجا</p>
                        </div>
                    </div>
                    <div className="mn-stack">
                        {field("الاسم", "name", "text", true)}
                        <label className="mn-field">
                            الوصف
                            <textarea
                                className="mn-input"
                                value={draft.description ?? ""}
                                onChange={(e) =>
                                    set({ description: e.target.value })
                                }
                            />
                        </label>
                        {!product && check("القسم ظاهر", "is_active")}
                    </div>
                </section>

                {product && (
                    <>
                        <section className="mn-card">
                            <h3 className="mn-title">تفاصيل الصنف</h3>
                            <div className="mn-grid">
                                <label className="mn-field">
                                    القسم
                                    <select
                                        className="mn-input"
                                        value={draft.category_id}
                                        onChange={(e) =>
                                            set({
                                                category_id: Number(
                                                    e.target.value,
                                                ),
                                            })
                                        }
                                    >
                                        {menu.categories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                {!draft.variants?.length &&
                                    field(
                                        `السعر (${menu.currency})`,
                                        "price",
                                        "number",
                                        true,
                                    )}
                                {field(
                                    "مدة التحضير (دقيقة)",
                                    "prep_minutes",
                                    "number",
                                )}
                                {field("السعرات", "calories", "number")}
                            </div>
                            <div className="mn-grid" style={{ marginTop: 12 }}>
                                {check("متاح للطلب", "is_available")}
                                {check("صنف مميز", "is_featured")}
                            </div>
                        </section>

                        <section className="mn-card">
                            <h3 className="mn-title">الأحجام (اختياري)</h3>
                            <Choices
                                label="حجم"
                                rows={draft.variants ?? []}
                                onChange={(variants) => set({ variants })}
                            />
                        </section>

                        <section className="mn-card">
                            <h3 className="mn-title">الإضافات (اختياري)</h3>
                            {groups.map((g, i) => (
                                <div className="mn-group" key={g.id ?? `n${i}`}>
                                    <div className="mn-grouphead">
                                        <label className="mn-field">
                                            اسم المجموعة
                                            <input
                                                className="mn-input"
                                                required
                                                placeholder="صوصات…"
                                                value={g.name}
                                                onChange={(e) =>
                                                    group(i, {
                                                        name: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>
                                        <label className="mn-field">
                                            أقصى اختيار
                                            <input
                                                className="mn-input"
                                                type="number"
                                                min={1}
                                                max={30}
                                                value={g.max_select}
                                                onChange={(e) =>
                                                    group(i, {
                                                        max_select: Number(
                                                            e.target.value,
                                                        ),
                                                    })
                                                }
                                            />
                                        </label>
                                        <label className="mn-toggle">
                                            <span>إجباري</span>
                                            <Switch
                                                label="إجباري"
                                                value={g.is_required}
                                                onChange={(is_required) =>
                                                    group(i, { is_required })
                                                }
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            className="mn-btn danger"
                                            onClick={() =>
                                                set({
                                                    groups: groups.filter(
                                                        (_, j) => j !== i,
                                                    ),
                                                })
                                            }
                                        >
                                            حذف المجموعة
                                        </button>
                                    </div>
                                    <Choices
                                        label="إضافة"
                                        rows={g.options}
                                        onChange={(options) =>
                                            group(i, { options })
                                        }
                                    />
                                </div>
                            ))}
                            <button
                                type="button"
                                className="mn-btn line sm"
                                onClick={() =>
                                    set({
                                        groups: [
                                            ...groups,
                                            {
                                                name: "",
                                                is_required: false,
                                                max_select: 1,
                                                options: [choice()],
                                            },
                                        ],
                                    })
                                }
                            >
                                + مجموعة إضافات
                            </button>
                        </section>
                    </>
                )}

                <div className="mn-save">
                    {error && (
                        <p className="mn-err" role="alert">
                            {error}
                        </p>
                    )}
                    <button
                        type="button"
                        className="mn-btn line"
                        onClick={() => open(null)}
                    >
                        إلغاء
                    </button>
                    <button type="submit" className="mn-btn" disabled={busy}>
                        {busy ? "جاري الحفظ…" : "حفظ"}
                    </button>
                </div>
            </form>
        );
    }

    const actions = (
        kind: Draft["kind"],
        list: Product[],
        i: number,
        item: Product,
    ) => (
        <div className="mn-acts">
            {!query && (
                <button
                    type="button"
                    className="mn-btn line sm arrow"
                    aria-label="لفوق"
                    disabled={busy}
                    onClick={() => move(kind, list, i, -1)}
                >
                    ↑
                </button>
            )}
            {!query && (
                <button
                    type="button"
                    className="mn-btn line sm arrow"
                    aria-label="لتحت"
                    disabled={busy}
                    onClick={() => move(kind, list, i, 1)}
                >
                    ↓
                </button>
            )}
            <button
                type="button"
                className="mn-btn line sm"
                onClick={() => open({ ...item, kind })}
            >
                تعديل
            </button>
            <button
                type="button"
                className="mn-btn danger sm"
                disabled={busy}
                onClick={() => remove(kind, item.id)}
            >
                حذف
            </button>
        </div>
    );
    const badge = (text: string, color: string) => (
        <span className="mn-badge" style={{ ["--c" as string]: color }}>
            {text}
        </span>
    );

    return (
        <div className="mn" dir="rtl">
            <style>{CSS}</style>

            <header>
                <h1>المنيو</h1>
                <p className="mn-hint">الأقسام والأصناف والأسعار.</p>
            </header>

            <div className="mn-toolbar">
                <input
                    className="mn-input"
                    type="search"
                    placeholder="ابحث عن صنف"
                    aria-label="ابحث عن صنف"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <button
                    type="button"
                    className="mn-btn"
                    onClick={() =>
                        open({
                            kind: "categories",
                            name: "",
                            description: "",
                            is_active: true,
                        })
                    }
                >
                    + قسم جديد
                </button>
            </div>
            {error && (
                <p className="mn-err" role="alert">
                    {error}
                </p>
            )}
            {!menu.categories.length && (
                <div className="mn-empty">
                    ابدأ بإضافة قسم، مثل: الأطباق الرئيسية أو المشروبات.
                </div>
            )}

            {menu.categories.map((c, ci) => {
                const products = c.products.filter((p) =>
                    p.name.toLowerCase().includes(query.toLowerCase()),
                );
                return (
                    <section className="mn-card" key={c.id}>
                        <div className="mn-head">
                            {c.image_url && (
                                <img
                                    className="mn-thumb"
                                    src={c.image_url}
                                    alt=""
                                />
                            )}
                            <h3>{c.name}</h3>
                            {!c.is_active && badge("مخفي", "var(--bad)")}
                            {actions("categories", menu.categories, ci, c)}
                        </div>
                        {products.length === 0 ? (
                            <div
                                className="mn-empty"
                                style={{ marginBottom: 12 }}
                            >
                                {query
                                    ? "لا توجد نتائج في هذا القسم."
                                    : "لا توجد أصناف في هذا القسم."}
                            </div>
                        ) : (
                            <div className="mn-tablebox">
                                <table className="mn-table pt">
                                    <thead>
                                        <tr>
                                            <th className="c-img">الصورة</th>
                                            <th>الصنف</th>
                                            <th className="c-price">السعر</th>
                                            <th className="c-status">الحالة</th>
                                            <th className="c-actions" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map((p, i) => (
                                            <tr key={p.id}>
                                                <td className="c-img">
                                                    {p.image_url ? (
                                                        <img
                                                            className="mn-thumb"
                                                            src={p.image_url}
                                                            alt=""
                                                        />
                                                    ) : (
                                                        <div className="mn-thumb mn-noimg">
                                                            —
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="c-name">
                                                    <b>{p.name}</b>
                                                </td>
                                                <td className="c-price">
                                                    {p.variants?.length
                                                        ? "يبدأ من "
                                                        : ""}
                                                    {p.price} {menu.currency}
                                                </td>
                                                <td className="c-status">
                                                    {p.is_available
                                                        ? badge(
                                                              "متاح",
                                                              "var(--ok)",
                                                          )
                                                        : badge(
                                                              "غير متاح",
                                                              "var(--bad)",
                                                          )}
                                                </td>
                                                <td className="c-actions">
                                                    {actions(
                                                        "products",
                                                        c.products,
                                                        i,
                                                        p,
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <button
                            type="button"
                            className="mn-btn line sm"
                            onClick={() =>
                                open({
                                    kind: "products",
                                    category_id: c.id,
                                    name: "",
                                    description: "",
                                    price: "",
                                    is_available: true,
                                    is_featured: false,
                                    variants: [],
                                    groups: [],
                                })
                            }
                        >
                            + إضافة صنف
                        </button>
                    </section>
                );
            })}
        </div>
    );
}
