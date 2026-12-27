import { useState } from "react";
import { useAdminLang } from "../../../i18n/AdminLang";
import type { Field, Opt, Row } from "./fields";

const readImage = (file: File) =>
    new Promise<string>((ok, no) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = no;
        r.readAsDataURL(file);
    });

const isMoney = (field: Field, v: Row) =>
    field.type === "money" || (field.type === "amount" && v.discount_type !== "percent");

/** القيم اللي جاية من السيرفر → قيم الفورم */
function initial(fields: Field[], row: Row | null): Row {
    const out: Row = {};
    for (const f of fields) {
        const raw = row ? row[f.name] : f.def;
        if (f.type === "image") out[f.name] = undefined;
        else if (f.type === "bool") out[f.name] = !!raw && raw !== "0";
        else if (f.type === "multi") out[f.name] = raw ?? [];
        else if (raw === null || raw === undefined) out[f.name] = "";
        else if (row && isMoney(f, row)) out[f.name] = String(Number(raw) / 100);
        else if (f.type === "datetime") out[f.name] = String(raw).replace(" ", "T").slice(0, 16);
        else if (f.type === "date") out[f.name] = String(raw).slice(0, 10);
        else if (f.type === "time") out[f.name] = String(raw).slice(0, 5);
        else out[f.name] = String(raw);
    }
    return out;
}

export function toPayload(fields: Field[], v: Row): Row {
    const out: Row = {};
    for (const f of fields) {
        const x = v[f.name];
        if (f.type === "image") { if (x !== undefined) out[f.name] = x; }
        else if (f.type === "bool" || f.type === "multi") out[f.name] = x;
        else if (x === "") out[f.name] = null;
        else if (isMoney(f, v)) out[f.name] = Math.round(Number(x) * 100);
        else out[f.name] = x;
    }
    return out;
}

interface Props {
    title: string;
    groups: [string, Field[]][];
    row: Row | null;
    lookups?: Record<string, Opt[]>;
    onSave: (data: Row) => Promise<void>;
    onCancel?: () => void;
}

export default function FormSheet({ title, groups, row, lookups = {}, onSave, onCancel }: Props) {
    const { t } = useAdminLang();
    const fields = groups.flatMap(([, list]) => list).filter((f) => !(row && f.createOnly));
    const [v, setV] = useState<Row>(() => initial(fields, row));
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const set = (name: string, value: unknown) => setV((old) => ({ ...old, [name]: value }));

    const save = async () => {
        setBusy(true);
        setMsg(null);
        try {
            await onSave(toPayload(fields, v));
            setMsg({ ok: true, text: "تم الحفظ" });
        } catch (e) {
            setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر الحفظ" });
        } finally {
            setBusy(false);
        }
    };

    const input = (f: Field) => {
        const options = f.options ?? lookups[f.from ?? ""] ?? [];
        if (f.type === "bool")
            return <input type="checkbox" checked={v[f.name]} onChange={(e) => set(f.name, e.target.checked)} />;
        if (f.type === "area")
            return <textarea rows={3} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
        if (f.type === "select")
            return (
                <select value={v[f.name]} onChange={(e) => set(f.name, e.target.value)}>
                    <option value="">{t("اختر")}</option>
                    {options.map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}
                </select>
            );
        if (f.type === "multi")
            return (
                <span className="sd-checks">
                    {options.map(([id, label]) => (
                        <label key={id}>
                            <input type="checkbox" checked={v[f.name].map(Number).includes(Number(id))}
                                onChange={(e) => set(f.name, e.target.checked
                                    ? [...v[f.name], id]
                                    : v[f.name].filter((x: unknown) => Number(x) !== Number(id)))} />
                            {label}
                        </label>
                    ))}
                </span>
            );
        if (f.type === "image") {
            const saved = f.name === "path" ? row?.image_url : row?.[f.name.replace("_path", "_url")];
            const current = v[f.name] === undefined ? saved : v[f.name];
            return (
                <>
                    {current && <img className="sd-thumb" src={current} alt="" />}
                    <input type="file" accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => { const file = e.target.files?.[0]; if (file) set(f.name, await readImage(file)); }} />
                    {current && f.name !== "path" && (
                        <button type="button" className="sd-btn" onClick={(e) => { e.preventDefault(); set(f.name, null); }}>{t("مسح الصورة")}</button>
                    )}
                </>
            );
        }
        const types: Record<string, string> = { money: "number", amount: "number", number: "number", date: "date", datetime: "datetime-local", time: "time", password: "password" };
        return <input type={types[f.type ?? ""] ?? "text"} step="any" autoComplete={f.type === "password" ? "new-password" : "off"}
            value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
    };

    return (
        <div className="sd-form">
            <h3>{t(title)}</h3>
            {groups.map(([heading, list]) => (
                <fieldset key={heading || "main"}>
                    {heading && <legend>{t(heading)}</legend>}
                    {list.filter((f) => fields.includes(f)).map((f) => (
                        <label key={f.name} className={`sd-field ${["area", "multi", "image"].includes(f.type ?? "") ? "wide" : ""} ${f.type === "bool" ? "check" : ""}`}>
                            <span>{t(f.label)}{isMoney(f, v) ? ` (${t("جنيه")})` : ""}</span>
                            {input(f)}
                        </label>
                    ))}
                </fieldset>
            ))}
            {msg && <p role="status" className={msg.ok ? "sd-ok" : "sd-err"}>{t(msg.text)}</p>}
            <div className="sd-actions">
                <button type="button" className="sd-btn primary" disabled={busy} onClick={save}>{t("حفظ")}</button>
                {onCancel && <button type="button" className="sd-btn" onClick={onCancel}>{t("رجوع")}</button>}
            </div>
        </div>
    );
}
