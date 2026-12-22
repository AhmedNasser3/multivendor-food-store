import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAdminLang } from "../../i18n/AdminLang";
import { adminApi, type Meta, type Paged } from "../api/adminApi";

export function useList<T>(resource: string, filters: Record<string, string>) {
    const [res, setRes] = useState<Paged<T>>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tick, setTick] = useState(0);
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();

    useEffect(() => {
        let stale = false;
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const r = await adminApi<Paged<T>>(`${resource}?${qs}`);
                if (!stale) { setRes(r); setError(""); }
            } catch (e) {
                if (!stale) setError((e as Error).message);
            } finally {
                if (!stale) setLoading(false);
            }
        }, 300);
        return () => { stale = true; clearTimeout(timer); };
    }, [resource, qs, tick]);

    const reload = useCallback(() => setTick((n) => n + 1), []);
    return { res, loading, error, reload };
}

/** ينفذ العملية، يعرض النتيجة، ويرجّع true لو نجحت */
export function useAction(after: () => void) {
    const { t } = useAdminLang();
    const [toast, setToast] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(""), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    const run = async (job: () => Promise<unknown>) => {
        setBusy(true);
        try {
            await job();
            setToast(t("تم التحديث"));
            after();
            return true;
        } catch (e) {
            setToast(t((e as Error).message));
            return false;
        } finally {
            setBusy(false);
        }
    };
    const toastEl: ReactNode = toast && <div className="toast" role="status">{toast}</div>;
    return { run, busy, toastEl };
}

export function Tabs({ value, items, onChange }: {
    value: string;
    items: [string, string, number?][];
    onChange: (v: string) => void;
}) {
    const { t } = useAdminLang();
    return (
        <div className="rowa" style={{ justifyContent: "flex-start", flexWrap: "wrap", marginBottom: 12 }}>
            {items.map(([v, label, count]) => (
                <button key={v} type="button" className={`btn ${value === v ? "" : "o"}`}
                    aria-pressed={value === v} onClick={() => onChange(v)}>
                    {t(label)}{count !== undefined ? ` (${count})` : ""}
                </button>
            ))}
        </div>
    );
}

export function ListState({ loading, error, empty, reload }: {
    loading: boolean; error: string; empty: boolean; reload: () => void;
}) {
    const { t } = useAdminLang();
    if (loading) return <div className="empty">{t("جاري التحميل...")}</div>;
    if (error) return (
        <div className="empty" role="alert">
            {t(error)} <button className="btn o" onClick={reload}>{t("إعادة المحاولة")}</button>
        </div>
    );
    return empty ? <div className="empty">{t("لا توجد بيانات")}</div> : null;
}

export function Pager({ meta, onPage }: { meta?: Meta; onPage: (p: string) => void }) {
    const { t } = useAdminLang();
    if (!meta || meta.last_page < 2) return null;
    const { current_page: c, last_page: l } = meta;
    return (
        <div className="rowa" style={{ justifyContent: "center", marginTop: 16 }}>
            <button className="mini" disabled={c <= 1} onClick={() => onPage(String(c - 1))}>{t("السابق")}</button>
            <span className="mu">{c} / {l}</span>
            <button className="mini" disabled={c >= l} onClick={() => onPage(String(c + 1))}>{t("التالي")}</button>
        </div>
    );
}

export function Modal({ title, onClose, children, footer }: {
    title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
}) {
    const { t } = useAdminLang();
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => { if (ref.current && !ref.current.open) ref.current.showModal(); }, []);
    return (
        <dialog ref={ref} onClose={onClose}>
            <div id="mf">
                <div className="mh">
                    <h2>{title}</h2>
                    <button type="button" className="ib sm" onClick={onClose} aria-label={t("إغلاق")}>✕</button>
                </div>
                <div className="mb">{children}</div>
                {footer && <div className="mfoot">{footer}</div>}
            </div>
        </dialog>
    );
}
