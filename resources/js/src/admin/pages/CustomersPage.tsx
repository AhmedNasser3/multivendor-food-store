import { useState } from "react";
import { useAdminLang } from "../../i18n/AdminLang";
import { adminApi, type AdminUser } from "../api/adminApi";
import { ListState, Modal, Pager, useAction, useList } from "../components/adminUi";

export default function CustomersPage() {
    const { t } = useAdminLang();
    const [f, setF] = useState({ type: "customers", q: "", page: "1" });
    const { res, loading, error, reload } = useList<AdminUser>("users", f);
    const { run, busy, toastEl } = useAction(reload);
    const [target, setTarget] = useState<AdminUser | null>(null);

    return (
        <>
            <div className="ph">
                <h1>{t("العملاء")}{res ? ` (${res.meta.total})` : ""}</h1>
                <p>{t("حسابات العملاء الذين يطلبون من المتاجر.")}</p>
            </div>
            <input className="f" type="search" value={f.q} placeholder={t("ابحث بالاسم أو الجوال أو البريد")}
                onChange={(e) => setF({ ...f, q: e.target.value, page: "1" })} />

            <ListState loading={loading} error={error} empty={!res?.data.length} reload={reload} />
            {!loading && !error && (
                <div className="g g3" style={{ marginTop: 12 }}>
                    {res?.data.map((u) => (
                        <div className="card" key={u.id}>
                            <b>{u.name}</b>
                            <div className="mu" dir="ltr">{u.phone}</div>
                            <div className="mu">{u.email}</div>
                            <div className="rowa" style={{ justifyContent: "space-between", marginTop: 12 }}>
                                <span>{t(u.is_active ? "نشط" : "محظور")}</span>
                                <button className={`mini ${u.is_active ? "d" : ""}`} onClick={() => setTarget(u)}>
                                    {t(u.is_active ? "حظر" : "رفع الحظر")}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <Pager meta={res?.meta} onPage={(page) => setF({ ...f, page })} />

            {target && (
                <Modal title={`${t(target.is_active ? "حظر" : "رفع الحظر")}: ${target.name}`} onClose={() => setTarget(null)}
                    footer={<>
                        <button className={`btn ${target.is_active ? "bad" : ""}`} disabled={busy}
                            onClick={async () => {
                                await run(() => adminApi(`users/${target.id}/active`, "PATCH", { is_active: !target.is_active }));
                                setTarget(null);
                            }}>{t("تأكيد")}</button>
                        <button className="btn o" onClick={() => setTarget(null)}>{t("إلغاء")}</button>
                    </>}>
                    <p>{t(target.is_active ? "العميل هيخرج من حسابه ومش هيقدر يدخل تاني." : "العميل هيقدر يدخل حسابه تاني.")}</p>
                </Modal>
            )}
            {toastEl}
        </>
    );
}
