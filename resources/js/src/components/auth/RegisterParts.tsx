import { useCallback, useEffect, useState, type ReactNode } from "react";
import StoreTypeIcon from "../../admin/components/StoreTypeIcon";
import { useSettings } from "../../context/SettingsContext";
import { useAuthText } from "../../i18n/authText";
import axios from "../../lib/axios";

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
    return (
        <label className="au-check" style={{ marginTop: 16 }}>
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <span />
            <div>{children}</div>
        </label>
    );
}

export const FieldError = ({ text }: { text?: string }) =>
    text ? <p role="alert" style={{ color: "var(--red)", fontSize: 12.5, marginTop: 6 }}>{text}</p> : null;

type StoreType = { id: number; name: string; name_en?: string | null; icon: any; is_active: number | string | boolean };

const CSS = `
.au-types{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.au-type{display:grid;justify-items:center;gap:8px;padding:14px 6px;border-radius:18px;background:var(--soft);border:2px solid transparent;font-weight:700;font-size:13px;transition:.2s}
.au-type i{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--card);color:var(--red)}
.au-type.on{border-color:var(--red);background:#e2330f12;color:var(--red)}.au-type.on i{background:var(--grad);color:#fff}
`;

export function StorePicker({ value, onChange, error }: { value: number | null; onChange: (id: number) => void; error?: string }) {
    const { tx } = useSettings();
    const a = useAuthText();
    const [types, setTypes] = useState<StoreType[] | null>(null);
    const [failed, setFailed] = useState(false);

    const load = useCallback(() => {
        setFailed(false);
        axios.get("/api/public/home")
            .then((res) => setTypes((res.data?.data ?? res.data)?.store_types ?? []))
            .catch(() => setFailed(true));
    }, []);
    useEffect(load, [load]);

    return (
        <div className="au-field">
            <style>{CSS}</style>
            <label>{a("storeType")}</label>
            {failed && <button type="button" className="btn" onClick={load}>{a("typesError")}</button>}
            {!failed && !types && <p>{a("loading")}</p>}
            <div className="au-types">
                {types?.filter((c) => Number(c.is_active) === 1).map((c) => (
                    <button type="button" key={c.id} className={`au-type ${value === c.id ? "on" : ""}`} aria-pressed={value === c.id} onClick={() => onChange(c.id)}>
                        <i><StoreTypeIcon name={c.icon} size={24} /></i>
                        {tx({ ar: c.name, en: c.name_en || c.name })}
                    </button>
                ))}
            </div>
            <FieldError text={error} />
        </div>
    );
}
