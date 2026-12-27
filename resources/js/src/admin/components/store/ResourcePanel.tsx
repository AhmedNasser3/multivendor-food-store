import { useCallback, useEffect, useState } from "react";
import { useAdminLang } from "../../../i18n/AdminLang";
import { adminApi } from "../../api/adminApi";
import FormSheet from "./FormSheet";
import { Opt, RESOURCES, Row } from "./fields";

export interface ListResponse { rows: Row[]; page: number; pages: number; total: number }

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "حصل خطأ");

export function SdPager({ data, onPage }: { data: ListResponse | null; onPage: (p: number) => void }) {
    const { t } = useAdminLang();
    if (!data || data.pages < 2) return null;
    return (
        <div className="sd-actions">
            <button type="button" className="sd-btn" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{t("السابق")}</button>
            <span>{data.page} / {data.pages}</span>
            <button type="button" className="sd-btn" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>{t("التالي")}</button>
        </div>
    );
}

interface Props { storeId: number; name: string; roles: Opt[]; parent?: { fk: string; id: number; title: string }; onBack?: () => void }

export default function ResourcePanel({ storeId, name, roles, parent, onBack }: Props) {
    const { t } = useAdminLang();
    const res = RESOURCES[name];
    const base = `stores/${storeId}/r/${name}`;
    const [data, setData] = useState<ListResponse | null>(null);
    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const [error, setError] = useState("");
    const [edit, setEdit] = useState<{ row: Row | null } | null>(null);
    const [sub, setSub] = useState<Row | null>(null);
    const [removing, setRemoving] = useState<number | null>(null);
    const [lookups, setLookups] = useState<Record<string, Opt[]>>({ roles });

    const load = useCallback(async () => {
        setError("");
        try {
            const params = new URLSearchParams({ page: String(page), q });
            if (parent) params.set("parent", String(parent.id));
            setData(await adminApi(`${base}?${params}`) as ListResponse);
        } catch (e) { setError(errorText(e)); }
    }, [base, page, q, parent?.id]);

    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        const needed = res.fields.map((f) => f.from).filter((x): x is string => !!x && x !== "roles");
        needed.forEach(async (key) => {
            try {
                const list = await adminApi(`stores/${storeId}/r/${key}?per_page=500`) as ListResponse;
                setLookups((old) => ({ ...old, [key]: list.rows.map((r) => [r.id, r.product_name ? `${r.product_name}، ${r.name}` : r.name]) }));
            } catch (e) { setError(errorText(e)); }
        });
    }, [name, storeId]);

    const remove = async (id: number) => {
        setError("");
        try {
            await adminApi(`${base}/${id}`, "DELETE");
            await load();
        } catch (e) { setError(errorText(e)); }
        setRemoving(null);
    };

    if (sub && res.child)
        return <ResourcePanel key={sub.id} storeId={storeId} name={res.child.key} roles={roles} onBack={() => setSub(null)}
            parent={{ fk: res.child.fk, id: sub.id, title: sub.name }} />;

    if (edit)
        return <FormSheet title={res.title} groups={[["", res.fields]]} row={edit.row} lookups={lookups} onCancel={() => setEdit(null)}
            onSave={async (body) => {
                const full = parent ? { ...body, [parent.fk]: parent.id } : body;
                await adminApi(edit.row ? `${base}/${edit.row.id}` : base, edit.row ? "PATCH" : "POST", full);
                setEdit(null);
                await load();
            }} />;

    return (
        <section>
            <div className="sd-bar">
                {onBack && <button type="button" className="sd-btn" onClick={onBack}>{t("رجوع")}</button>}
                <h3>{parent ? `${t(res.title)}: ${parent.title}` : t(res.title)} {data && <small>{data.total}</small>}</h3>
                {res.search && <input type="search" placeholder={t("بحث")} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}
                {!res.noCreate && !res.readOnly && <button type="button" className="sd-btn primary" onClick={() => setEdit({ row: null })}>{t("إضافة")}</button>}
            </div>
            {error && <p className="sd-err">{error} <button type="button" className="sd-btn" onClick={load}>{t("إعادة المحاولة")}</button></p>}
            {!data && !error && <p>{t("جاري التحميل...")}</p>}
            {data?.rows.length === 0 && <p className="sd-empty">{t(res.noCreate || res.readOnly ? "لا توجد بيانات لسه" : "لا توجد بيانات. ابدأ بزر «إضافة»")}</p>}
            <ul className="sd-list">
                {data?.rows.map((r) => {
                    const [title, detail] = res.columns(r);
                    return (
                        <li key={r.id}>
                            {r.image_url && <img className="sd-thumb" src={r.image_url} alt="" />}
                            <div className="sd-main"><b>{title}</b><span>{detail}</span></div>
                            {res.child && <button type="button" className="sd-btn" onClick={() => setSub(r)}>{t(res.child.label)}</button>}
                            {!res.readOnly && <>
                                <button type="button" className="sd-btn" onClick={() => setEdit({ row: r })}>{t("تعديل")}</button>
                                {removing === r.id
                                    ? <button type="button" className="sd-btn danger" onClick={() => remove(r.id)} onBlur={() => setRemoving(null)}>{t("تأكيد الحذف")}</button>
                                    : <button type="button" className="sd-btn" onClick={() => setRemoving(r.id)}>{t("حذف")}</button>}
                            </>}
                        </li>
                    );
                })}
            </ul>
            <SdPager data={data} onPage={setPage} />
        </section>
    );
}
