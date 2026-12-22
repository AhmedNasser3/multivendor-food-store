import { useEffect, useState } from "react";
import { useAdminLang } from "../../i18n/AdminLang";
import { adminApi, type AdminUser } from "../api/adminApi";
import { ListState, Modal, Pager, Tabs, useAction, useList } from "../components/adminUi";

interface Role { id: number; name: string; scope: "platform" | "store"; permissions: { id: number; name: string }[] }
interface Options { roles: Role[]; stores: { id: number; name: string }[] }

export default function UsersRolesPage() {
    const { t } = useAdminLang();
    const [f, setF] = useState({ type: "", q: "", page: "1" });
    const { res, loading, error, reload } = useList<AdminUser>("users", f);
    const { run, busy, toastEl } = useAction(reload);
    const [opts, setOpts] = useState<Options>({ roles: [], stores: [] });
    const [optsError, setOptsError] = useState("");
    const [openId, setOpenId] = useState<number | null>(null);
    const [snapshot, setSnapshot] = useState<AdminUser | null>(null);
    const [storeId, setStoreId] = useState("");
    const [roleId, setRoleId] = useState("");

    useEffect(() => {
        adminApi<Options>("users/options").then(setOpts).catch((e) => setOptsError(e.message));
    }, []);

    // النسخة المعروضة في المودال، بتتحدث بعد كل تغيير ناجح
    const user = snapshot;
    const platformRoles = opts.roles.filter((r) => r.scope === "platform");
    const storeRoles = opts.roles.filter((r) => r.scope === "store");

    const perms = (id: number | null) => {
        const list = opts.roles.find((r) => r.id === id)?.permissions ?? [];
        return list.length ? <p className="mu">{t("الصلاحيات")}: {list.map((p) => p.name).join("، ")}</p> : null;
    };

    const open = (u: AdminUser) => { setOpenId(u.id); setSnapshot(u); setStoreId(""); setRoleId(""); };
    const shut = () => { setOpenId(null); setSnapshot(null); };

    /** ينفذ التغيير ويحدّث النسخة المعروضة في المودال فوراً */
    const change = (job: () => Promise<unknown>, patch: (u: AdminUser) => AdminUser) =>
        run(async () => {
            await job();
            const next = patch(user!);
            setSnapshot(next);
        });

    return (
        <>
            <div className="ph">
                <h1>{t("الفريق والصلاحيات")}</h1>
                <p>{t("أدوار المستخدمين على المنصة وداخل المتاجر.")}</p>
            </div>
            <Tabs value={f.type} onChange={(type) => setF({ ...f, type, page: "1" })}
                items={[["", "الكل"], ["admins", "إدارة المنصة"], ["staff", "فريق المتاجر"], ["customers", "العملاء"]]} />
            <input className="f" type="search" value={f.q} placeholder={t("ابحث بالاسم أو الجوال أو البريد")}
                onChange={(e) => setF({ ...f, q: e.target.value, page: "1" })} />
            {optsError && <p role="alert" style={{ color: "var(--bad)" }}>{t(optsError)}</p>}

            <ListState loading={loading} error={error} empty={!res?.data.length} reload={reload} />
            {!loading && !error && (
                <div className="g g3" style={{ marginTop: 12 }}>
                    {res?.data.map((u) => (
                        <div className="card" key={u.id}>
                            <b>{u.name}</b>
                            <div className="mu">{u.email || u.phone}</div>
                            <p>{u.platform_role ?? (u.stores.length ? "" : t("عميل"))}</p>
                            {u.stores.map((s) => <div key={s.store_id}>{s.role}: {s.store}</div>)}
                            <div className="rowa" style={{ justifyContent: "flex-start", marginTop: 12 }}>
                                <button className="mini" onClick={() => open(u)}>{t("إدارة")}</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <Pager meta={res?.meta} onPage={(page) => setF({ ...f, page })} />

            {openId !== null && user && (
                <Modal title={user.name} onClose={shut}>
                    <label className="fl">{t("الحساب نشط")}
                        <input type="checkbox" checked={user.is_active} disabled={busy}
                            onChange={(e) => {
                                const is_active = e.target.checked;
                                change(() => adminApi(`users/${user.id}/active`, "PATCH", { is_active }), (u) => ({ ...u, is_active }));
                            }} />
                    </label>

                    <label className="fl">{t("دور المنصة")}
                        <select className="f" value={user.platform_role_id ?? ""} disabled={busy}
                            onChange={(e) => {
                                const id = e.target.value ? Number(e.target.value) : null;
                                change(
                                    () => adminApi(`users/${user.id}/platform-role`, "PUT", { role_id: id }),
                                    (u) => ({ ...u, platform_role_id: id, platform_role: platformRoles.find((r) => r.id === id)?.name ?? null }),
                                );
                            }}>
                            <option value="">{t("بدون دور")}</option>
                            {platformRoles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                    </label>
                    {perms(user.platform_role_id)}

                    <h3>{t("المتاجر")}</h3>
                    {user.stores.map((s) => (
                        <div key={s.store_id} className="rowa" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                            <span>{s.store}: {s.role}</span>
                            {!s.is_primary_owner ? (
                                <button className="mini d" disabled={busy}
                                    onClick={() => change(
                                        () => adminApi(`users/${user.id}/stores/${s.store_id}`, "DELETE"),
                                        (u) => ({ ...u, stores: u.stores.filter((x) => x.store_id !== s.store_id) }),
                                    )}>{t("إزالة")}</button>
                            ) : <span className="mu">{t("المالك الأساسي")}</span>}
                        </div>
                    ))}

                    <label className="fl">{t("إضافة أو تغيير دور في متجر")}
                        <select className="f" value={storeId} onChange={(e) => setStoreId(e.target.value)}>
                            <option value="">{t("اختر المتجر")}</option>
                            {opts.stores
                                .filter((s) => !user.stores.some((m) => m.store_id === s.id && m.is_primary_owner))
                                .map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <select className="f" value={roleId} aria-label={t("الدور")} onChange={(e) => setRoleId(e.target.value)}>
                            <option value="">{t("اختر الدور")}</option>
                            {storeRoles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                    </label>
                    {perms(Number(roleId))}
                    <button className="btn" disabled={busy || !storeId || !roleId}
                        onClick={() => {
                            const sid = Number(storeId), rid = Number(roleId);
                            change(
                                () => adminApi(`users/${user.id}/stores/${sid}`, "PUT", { role_id: rid }),
                                (u) => ({
                                    ...u,
                                    stores: [...u.stores.filter((x) => x.store_id !== sid), {
                                        store_id: sid, role_id: rid, is_primary_owner: false,
                                        store: opts.stores.find((s) => s.id === sid)!.name,
                                        role: storeRoles.find((r) => r.id === rid)!.name,
                                    }],
                                }),
                            );
                        }}>{t("حفظ الدور")}</button>
                </Modal>
            )}
            {toastEl}
        </>
    );
}
