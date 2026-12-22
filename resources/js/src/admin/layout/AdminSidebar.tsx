import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { adminPath } from "./adminNav";
import { useAdminLang } from "../../i18n/AdminLang";

/* ---------- أيقونات السايد بار (نفس مسارات ملف الـ HTML) ---------- */
const P = {
    utensils:
        '<path d="M3 2v7c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V2M6 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    store: '<path d="M3 9l1.5-5h15L21 9M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 13v8h14v-8M10 21v-5h4v5"/>',
    receipt:
        '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.2.6 3.5 2.5 3.5 5.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/>',
    headset:
        '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-5 2"/>',
    chart: '<path d="M3 3v18h18M7 15v3M12 10v8M17 6v12"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
} as const;

type IconName = keyof typeof P;

const Icon = ({ name }: { name: IconName }) => (
    <svg
        className="ic"
        viewBox="0 0 24 24"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: P[name] }}
    />
);

/* ---------- القائمة (نفس NAV في ملف الـ HTML) ---------- */
interface NavItem {
    id: string; // نفس الـ hash/المسار: dash, stores, cats ...
    label: string;
    icon: IconName;
}

export const NAV: { title: string; items: NavItem[] }[] = [
    {
        title: "عام",
        items: [
            { id: "dash", label: "الرئيسية", icon: "home" },
            { id: "stores", label: "المتاجر", icon: "store" },
            { id: "orders", label: "الطلبات", icon: "receipt" },
            { id: "users", label: "العملاء", icon: "users" },
        ],
    },
    {
        title: "التسويق والمحتوى",
        items: [
            { id: "cats", label: "الأقسام", icon: "grid" },
            { id: "promos", label: "الكوبونات", icon: "tag" },
            { id: "reviews", label: "التقييمات", icon: "star" },
        ],
    },
    {
        title: "الدعم والمالية",
        items: [
            { id: "support", label: "الدعم الفني", icon: "headset" },
            { id: "reports", label: "التقارير", icon: "chart" },
            { id: "plans", label: "الباقات والعمولات", icon: "card" },
        ],
    },
    {
        title: "النظام",
        items: [
            { id: "team", label: "الفريق والصلاحيات", icon: "shield" },
            { id: "config", label: "إعدادات المنصة", icon: "gear" },
            { id: "log", label: "سجل النشاط", icon: "clock" },
            { id: "backup", label: "النسخ والبيانات", icon: "db" },
        ],
    },
];

interface SidebarProps {
    /** id الصفحة الحالية، مثلاً 'cats' */
    active?: string;
    /** شارات الأرقام: { stores: 2, orders: 5 } */
    badges?: Record<string, number>;
    /** يتنادى عند الضغط على أي رابط (لقفل الدروار على الموبايل) */
    onNavigate?: (id: string) => void;
    openStores?: { open: number; total: number };
}

export default function AdminSidebar({
    active,
    badges = {},
    onNavigate,
    openStores = { open: 0, total: 0 },
}: SidebarProps) {
    const { t } = useAdminLang();
    return (
        <aside className="sb" id="sb" aria-label={t("القائمة الرئيسية")}>
            <Link
                className="brand"
                to={adminPath("dash")}
                onClick={() => onNavigate?.("dash")}
            >
                <span className="lg">
                    <Icon name="utensils" />
                </span>
                <span className="bn">
                    <b>{t("سفرة")}</b>
                    <small>{t("لوحة الإدارة")}</small>
                </span>
            </Link>

            {NAV.map((group) => (
                <FragmentGroup key={group.title} title={t(group.title)}>
                    {group.items.map((item) => (
                        <Link
                            key={item.id}
                            className={`sl ${active === item.id ? "on" : ""}`}
                            to={adminPath(item.id)}
                            title={t(item.label)}
                            aria-current={
                                active === item.id ? "page" : undefined
                            }
                            onClick={() => onNavigate?.(item.id)}
                        >
                            <Icon name={item.icon} />
                            <span className="nl">{t(item.label)}</span>
                            {badges[item.id] ? (
                                <span className="bg">{badges[item.id]}</span>
                            ) : null}
                        </Link>
                    ))}
                </FragmentGroup>
            ))}

            <div className="sbf2">
                <div>
                    <b>
                        {openStores.open} / {openStores.total}
                    </b>
                    {t("متجر مفتوح الآن")}
                </div>
            </div>
        </aside>
    );
}

function FragmentGroup({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <>
            <div className="sgt">{title}</div>
            {children}
        </>
    );
}
