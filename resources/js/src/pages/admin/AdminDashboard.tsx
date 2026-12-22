import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import { useSettings } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { useAdminStores, type StoreFilter } from "../../hooks/useAdminStores";
import { useAuthText, type AuthKey } from "../../i18n/authText";
import { AUTH_ROUTES } from "../../routes.auth";

const FILTERS: { value: StoreFilter; key: AuthKey }[] = [
    { value: "pending", key: "statusPending" },
    { value: "active", key: "statusActive" },
    { value: "suspended", key: "statusSuspended" },
    { value: "", key: "filterAll" },
];

const STATUS_KEY: Record<string, AuthKey> = {
    pending: "statusPending",
    active: "statusActive",
    suspended: "statusSuspended",
    closed: "statusClosed",
};

/** لوحة بسيطة: مراجعة المتاجر الجديدة (موافقة / إيقاف). هتتوسع بالمستخدمين والتقارير بعدين. */
export default function AdminDashboard() {
    const a = useAuthText();
    const { tx } = useSettings();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const [status, setStatus] = useState<StoreFilter>("pending");
    const [page, setPage] = useState(1);
    const [suspendingId, setSuspendingId] = useState<number | null>(null);
    const [reason, setReason] = useState("");

    const { items, meta, loading, error, busyId, approve, suspend } = useAdminStores(status, page);

    const canManage = user?.platform_permissions.includes("platform.stores.manage") ?? false;

    const changeFilter = (v: StoreFilter) => {
        setStatus(v);
        setPage(1);
        setSuspendingId(null);
    };

    const confirmSuspend = async (id: number) => {
        const ok = await suspend(id, reason.trim() || undefined);
        if (ok) {
            setSuspendingId(null);
            setReason("");
        }
    };

    const signOut = async () => {
        await logout("admin");
        navigate(AUTH_ROUTES.adminLogin, { replace: true });
    };

    return (
        <>
            <Header showSearch={false} showCart={false} />

            <main className="w" style={{ maxWidth: 860, paddingTop: 24 }}>
                <div className="hero" style={{ marginTop: 0 }}>
                    <div>
                        <h2>
                            {a("welcome")} {user?.name}
                        </h2>
                        <p>
                            {a("adminDashTitle")} · {a("platformRoles")}: {user?.platform_roles.join(", ")}
                        </p>
                    </div>
                </div>

                <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                    {FILTERS.map((f) => (
                        <button
                            key={f.value || "all"}
                            className="btn"
                            onClick={() => changeFilter(f.value)}
                            aria-pressed={status === f.value}
                            style={{ opacity: status === f.value ? 1 : 0.55 }}
                        >
                            {a(f.key)}
                        </button>
                    ))}
                </nav>

                {error && (
                    <p role="alert" style={{ color: "#D62A18", marginTop: 10 }}>
                        {a("errGeneric")}
                    </p>
                )}
                {loading && <p style={{ color: "var(--mu)", marginTop: 10 }}>{a("loading")}</p>}
                {!loading && items.length === 0 && !error && (
                    <p style={{ color: "var(--mu)", marginTop: 10 }}>{a("noResults")}</p>
                )}

                {items.map((s) => (
                    <div className="box" key={s.id} style={{ marginTop: 12 }}>
                        <h3 style={{ margin: 0 }}>
                            {s.name}{" "}
                            <small style={{ color: "var(--mu)", fontWeight: 500 }}>
                                · {a(STATUS_KEY[s.status] ?? "statusPending")}
                            </small>
                        </h3>
                        <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--mu)" }}>
                            {[s.city, s.area].filter(Boolean).join(" - ")}
                        </p>
                        {s.store_type && (
                            <p style={{ margin: "6px 0 0", fontSize: 13.5 }}>
                                {a("storeType")}:{" "}
                                {tx({ ar: s.store_type.name, en: s.store_type.name_en || s.store_type.name })}
                            </p>
                        )}
                        {s.owner && (
                            <p style={{ margin: "6px 0 0", fontSize: 13.5 }}>
                                {a("owner")}: {s.owner.name} ·{" "}
                                <span dir="ltr">{s.owner.phone ?? s.owner.email}</span>
                            </p>
                        )}
                        {s.suspension_reason && (
                            <p style={{ margin: "6px 0 0", fontSize: 13, color: "#D62A18" }}>
                                {a("reason")}: {s.suspension_reason}
                            </p>
                        )}

                        {canManage && (
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                                {s.status !== "active" && (
                                    <button
                                        className="btn"
                                        disabled={busyId === s.id}
                                        onClick={() => approve(s.id)}
                                    >
                                        {a("approve")}
                                    </button>
                                )}
                                {s.status !== "suspended" && suspendingId !== s.id && (
                                    <button
                                        className="btn"
                                        style={{ background: "#D62A18" }}
                                        disabled={busyId === s.id}
                                        onClick={() => {
                                            setSuspendingId(s.id);
                                            setReason("");
                                        }}
                                    >
                                        {a("suspend")}
                                    </button>
                                )}
                            </div>
                        )}

                        {suspendingId === s.id && (
                            <div style={{ marginTop: 10 }}>
                                <input
                                    className="f"
                                    placeholder={a("suspendReasonPh")}
                                    value={reason}
                                    maxLength={255}
                                    onChange={(e) => setReason(e.target.value)}
                                />
                                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                                    <button
                                        className="btn"
                                        style={{ background: "#D62A18" }}
                                        disabled={busyId === s.id}
                                        onClick={() => confirmSuspend(s.id)}
                                    >
                                        {a("confirm")}
                                    </button>
                                    <button className="btn" onClick={() => setSuspendingId(null)}>
                                        {a("cancel")}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}

                {meta.last_page > 1 && (
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            gap: 12,
                            marginTop: 16,
                        }}
                    >
                        <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                            {a("prev")}
                        </button>
                        <span>
                            {a("page")} {meta.current_page} / {meta.last_page}
                        </span>
                        <button
                            className="btn"
                            disabled={page >= meta.last_page}
                            onClick={() => setPage((p) => p + 1)}
                        >
                            {a("next")}
                        </button>
                    </div>
                )}

                <button className="btn w100" style={{ marginTop: 20 }} onClick={signOut}>
                    {a("logout")}
                </button>
            </main>
        </>
    );
}
