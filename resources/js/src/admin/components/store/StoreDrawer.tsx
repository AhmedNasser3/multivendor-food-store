import { ReactNode, useCallback, useEffect, useState } from "react";
import { useAdminLang } from "../../../i18n/AdminLang";
import { adminApi } from "../../api/adminApi";
import FormSheet from "./FormSheet";
import OrdersPanel from "./OrdersPanel";
import ResourcePanel, { errorText } from "./ResourcePanel";
import { money, Opt, RESOURCES, Row, storeFields } from "./fields";
import "./store.css";

const TABS = ["overview", "edit", "orders", "products", "categories", "option_groups", "members", "invitations",
    "hours", "tables", "offers", "coupons", "reviews", "payouts", "images", "logs"];
const OWN: Record<string, string> = { overview: "نظرة عامة", edit: "بيانات المتجر", orders: "الطلبات" };

interface Props { storeId: number; actions?: ReactNode; onClose: () => void; onChanged: () => void; version: number }

export default function StoreDrawer({ storeId, actions, onClose, onChanged, version }: Props) {
    const { t } = useAdminLang();
    const [tab, setTab] = useState("overview");
    const [info, setInfo] = useState<Row | null>(null);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setError("");
        try { setInfo(await adminApi(`stores/${storeId}/manage`) as Row); }
        catch (e) { setError(errorText(e)); }
    }, [storeId]);

    useEffect(() => { load(); }, [load, tab, version]);

    useEffect(() => {
        const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        const before = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", key);
        return () => { window.removeEventListener("keydown", key); document.body.style.overflow = before; };
    }, [onClose]);

    const s = info?.store;
    const opts = (list: Row[]): Opt[] => list.map((x) => [x.id, x.name]);

    return (
        <div className="sd-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <aside className="sd" role="dialog" aria-modal="true" aria-label={s?.name ?? t("المتجر")}>
                <header className="sd-head" style={s?.cover_url ? { backgroundImage: `linear-gradient(#10302bcc, #10302bee), url("${s.cover_url}")` } : undefined}>
                    {s?.logo_url && <img src={s.logo_url} alt="" />}
                    <div className="sd-main">
                        <h2>{s?.name ?? t("جاري التحميل...")}</h2>
                        <span>{[s?.city, info?.owner?.name, info?.owner?.phone].filter(Boolean).join("، ")}</span>
                    </div>
                    <button type="button" className="sd-btn" onClick={onClose}>{t("إغلاق")}</button>
                    <div className="sd-status">{actions}</div>
                </header>
                <div className="sd-content">
                <nav className="sd-tabs">
                    {TABS.map((k) => (
                        <button type="button" key={k} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>
                            {t(OWN[k] ?? RESOURCES[k].title)}
                        </button>
                    ))}
                </nav>
                <div className="sd-body">
                    {error && <p className="sd-err">{error} <button type="button" className="sd-btn" onClick={load}>{t("إعادة المحاولة")}</button></p>}
                    {info && tab === "overview" && (
                        <dl className="sd-totals">
                            {([["الطلبات", info.stats.orders], ["مبيعات الطلبات المكتملة", money(info.stats.sales)], ["المنتجات", info.stats.products],
                                ["الأصناف", info.stats.categories], ["العمال", info.stats.staff], ["التقييم", info.stats.rating],
                                ["جوال المتجر", s.phone], ["واتساب", s.whatsapp], ["البريد", s.email],
                                ["العنوان", [s.city, s.area, s.address_line].filter(Boolean).join("، ") || null],
                                ["العمولة (%)", s.commission_rate], ["التسجيل", s.created_at?.slice(0, 10)], ["سبب الإيقاف أو الرفض", s.suspension_reason]] as [string, unknown][])
                                .filter(([, v]) => v !== null && v !== undefined)
                                .map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{String(v)}</dd></div>)}
                        </dl>
                    )}
                    {info && tab === "edit" && (
                        <FormSheet key={s.id} title="بيانات المتجر" groups={storeFields(opts(info.types))} row={s}
                            onSave={async (body) => {
                                await adminApi(`stores/${storeId}/manage`, "PATCH", body);
                                await load();
                                onChanged();
                            }} />
                    )}
                    {tab === "orders" && <OrdersPanel storeId={storeId} />}
                    {info && RESOURCES[tab] && <ResourcePanel key={tab} storeId={storeId} name={tab} roles={opts(info.roles)} />}
                </div>
                </div>
            </aside>
        </div>
    );
}
