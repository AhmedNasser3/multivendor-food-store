import { useState } from "react";
import { useAdminLang } from "../../i18n/AdminLang";
import { adminApi } from "../api/adminApi";
import { ListState, Modal, Pager, Tabs, useAction, useList } from "../components/adminUi";

type Status = "pending" | "active" | "suspended" | "closed";

interface Store {
    id: number;
    name: string;
    status: Status;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    area?: string | null;
    address_line?: string | null;
    commission_rate?: number | string | null;
    suspension_reason?: string | null;
    created_at?: string;
    owner?: { name: string; email: string | null; phone: string | null };
    store_type?: { name: string } | null;
}

const LABEL: Record<Status, string> = {
    pending: "بانتظار الموافقة", active: "نشط", suspended: "موقوف", closed: "مغلق",
};

type Act = { label: string; to: Status | "delete"; danger?: boolean };

const approve: Act = { label: "قبول", to: "active" };
const activate: Act = { label: "تفعيل", to: "active" };
const suspend: Act = { label: "إيقاف", to: "suspended", danger: true };
const close: Act = { label: "إغلاق المتجر", to: "closed", danger: true };
const del: Act = { label: "حذف", to: "delete", danger: true };

const ACTIONS: Record<Status, Act[]> = {
    pending: [approve, { label: "رفض", to: "closed", danger: true }, del],
    active: [suspend, close, del],
    suspended: [activate, close, del],
    closed: [activate, del],
};

export default function StoresPage() {
    const { t } = useAdminLang();
    const [f, setF] = useState({ status: "", q: "", page: "1" });
    const { res, loading, error, reload } = useList<Store>("stores", f);
    const { run, busy, toastEl } = useAction(reload);
    const [view, setView] = useState<Store | null>(null);
    const [ask, setAsk] = useState<{ store: Store; act: Act } | null>(null);
    const [reason, setReason] = useState("");

    const needsReason = !!ask && (ask.act.to === "suspended" || ask.act.to === "closed");

    const confirm = async () => {
        if (!ask) return;
        const { store, act } = ask;
        const ok = await run(() =>
            act.to === "delete"
                ? adminApi(`stores/${store.id}`, "DELETE")
                : adminApi(`stores/${store.id}/status`, "PATCH", {
                      status: act.to,
                      reason: needsReason ? reason.trim() : null,
                  }),
        );
        if (ok) setAsk(null);
    };

    const actions = (s: Store) =>
        ACTIONS[s.status]?.map((a) => (
            <button key={a.label} className={`mini ${a.danger ? "d" : ""}`} disabled={busy}
                onClick={() => { setReason(""); setView(null); setAsk({ store: s, act: a }); }}>
                {t(a.label)}
            </button>
        ));

    const counts = res?.counts ?? {};
    const all = Object.values(counts).reduce((a, b) => a + Number(b), 0);
    const rows: [string, unknown][] = view ? [
        ["الحالة", t(LABEL[view.status])],
        ["النشاط", view.store_type?.name],
        ["مالك المتجر", view.owner?.name],
        ["جوال المالك", view.owner?.phone],
        ["بريد المالك", view.owner?.email],
        ["رقم الجوال", view.phone],
        ["البريد", view.email],
        ["العنوان", [view.city, view.area, view.address_line].filter(Boolean).join("، ")],
        ["العمولة (%)", view.commission_rate],
        ["التسجيل", view.created_at?.slice(0, 10)],
        ["سبب الإيقاف أو الرفض", view.suspension_reason],
    ] : [];

    return (
        <>
            <div className="ph">
                <h1>{t("المتاجر")}</h1>
                <p>{t("مراجعة طلبات التسجيل وإدارة حالة كل متجر.")}</p>
            </div>

            <Tabs value={f.status} onChange={(status) => setF({ ...f, status, page: "1" })}
                items={[
                    ["", "الكل", all],
                    ...(Object.keys(LABEL) as Status[]).map((s) => [s, LABEL[s], Number(counts[s] ?? 0)] as [string, string, number]),
                ]} />
            <input className="f" type="search" value={f.q} placeholder={t("ابحث بالاسم أو الجوال أو المدينة")}
                onChange={(e) => setF({ ...f, q: e.target.value, page: "1" })} />

            <ListState loading={loading} error={error} empty={!res?.data.length} reload={reload} />
            {!loading && !error && (
                <div className="g g3" style={{ marginTop: 12 }}>
                    {res?.data.map((s) => (
                        <div className="card" key={s.id}>
                            <b>{s.name}</b>
                            <div className="mu">{t(LABEL[s.status])}</div>
                            <div className="mu">{[s.owner?.name, s.city].filter(Boolean).join("، ")}</div>
                            <div className="rowa" style={{ justifyContent: "flex-start", flexWrap: "wrap", marginTop: 12 }}>
                                <button className="mini" onClick={() => setView(s)}>{t("عرض")}</button>
                                {actions(s)}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <Pager meta={res?.meta} onPage={(page) => setF({ ...f, page })} />

            {view && (
                <Modal title={view.name} onClose={() => setView(null)} footer={actions(view)}>
                    {rows.map(([k, v]) => v ? <p key={k}><span className="mu">{t(k)}: </span>{String(v)}</p> : null)}
                </Modal>
            )}

            {ask && (
                <Modal title={`${t(ask.act.label)}: ${ask.store.name}`} onClose={() => setAsk(null)}
                    footer={<>
                        <button className={`btn ${ask.act.danger ? "bad" : ""}`} onClick={confirm}
                            disabled={busy || (needsReason && !reason.trim())}>{t(ask.act.label)}</button>
                        <button className="btn o" onClick={() => setAsk(null)}>{t("إلغاء")}</button>
                    </>}>
                    {needsReason ? (
                        <label className="fl">{t("السبب")}
                            <input className="f" value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} />
                        </label>
                    ) : <p>{t(ask.act.to === "delete" ? "هيتم حذف المتجر من اللوحة. متأكد؟" : "متأكد من تنفيذ العملية؟")}</p>}
                </Modal>
            )}
            {toastEl}
        </>
    );
}
