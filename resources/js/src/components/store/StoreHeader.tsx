import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";

const P = {
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
    headset:
        '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-5 2"/>',
    receipt:
        '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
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

const tint = (c: string) => ({ "--c": c }) as CSSProperties;

/* الترجمة للإنجليزية */
const EN: Record<string, string> = {
    "فتح القائمة": "Open menu",
    "تصغير القائمة": "Collapse menu",
    بحث: "Search",
    "بحث عام": "Global search",
    "ابحث عن منتج، طلب، عميل...": "Search products, orders, customers...",
    "إضافة سريعة": "Quick add",
    "منتج جديد": "New product",
    "كوبون جديد": "New coupon",
    "تذكرة جديدة": "New ticket",
    الإشعارات: "Notifications",
    "لا توجد إشعارات جديدة": "No new notifications",
    "طلبات جديدة": "new orders",
    "تقييمات جديدة": "new reviews",
    "ردود الدعم": "support replies",
    "تبديل الإضاءة": "Toggle theme",
    الحساب: "Account",
    "صاحب المتجر": "Store owner",
    "مدير المتجر": "Store manager",
    "الوضع الفاتح": "Light mode",
    "الوضع الداكن": "Dark mode",
    "إعدادات المتجر": "Store settings",
    "تسجيل الخروج": "Log out",
};

/* عدّل الـ ids حسب مسارات المتجر عندك */
const QUICK_ADD: {
    id: string;
    label: string;
    icon: IconName;
    color?: string;
}[] = [
    { id: "products", label: "منتج جديد", icon: "box" },
    { id: "coupons", label: "كوبون جديد", icon: "tag", color: "var(--vio)" },
    {
        id: "support",
        label: "تذكرة جديدة",
        icon: "headset",
        color: "var(--info)",
    },
];

const NOTIFS: { id: string; label: string; icon: IconName; color: string }[] = [
    {
        id: "orders",
        label: "طلبات جديدة",
        icon: "receipt",
        color: "var(--info)",
    },
    {
        id: "reviews",
        label: "تقييمات جديدة",
        icon: "star",
        color: "var(--warn)",
    },
    {
        id: "support",
        label: "ردود الدعم",
        icon: "headset",
        color: "var(--vio)",
    },
];

type MenuId = "quick" | "bell" | "profile";

interface Props {
    title: string;
    onDrawer: () => void;
    onCollapse: () => void;
    onLogout: () => void;
    counts?: Record<string, number>;
    user?: { name: string; role: string };
    href?: (id: string) => string;
}

export default function StoreHeader({
    title,
    onDrawer,
    onCollapse,
    onLogout,
    counts = {},
    user = { name: "صاحب المتجر", role: "مدير المتجر" },
    href = (id) => `/store/${id}`,
}: Props) {
    const { theme, lang, toggleTheme, toggleLang } = useSettings();
    const isEn = lang !== "ar";
    const t = (s: string) => (isEn ? (EN[s] ?? s) : s);
    const dark = theme === "dark";
    const rootRef = useRef<HTMLElement>(null);
    const [menu, setMenu] = useState<MenuId | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");

    // قفل القوائم عند الضغط برا الهيدر أو Esc
    useEffect(() => {
        const onDown = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node))
                setMenu(null);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, []);

    const toggleMenu = (id: MenuId) => setMenu((m) => (m === id ? null : id));
    const close = () => setMenu(null);
    const visibleNotifs = NOTIFS.filter((n) => counts[n.id]);
    const totalNotifs = visibleNotifs.reduce((s, n) => s + counts[n.id], 0);

    return (
        <header className={`tb ${searchOpen ? "s" : ""}`} id="tb" ref={rootRef}>
            <div className="in">
                <button
                    type="button"
                    className="ib"
                    id="mnu"
                    onClick={onDrawer}
                    aria-label={t("فتح القائمة")}
                >
                    <Icon name="menu" />
                </button>
                <button
                    type="button"
                    className="ib"
                    id="clp"
                    onClick={onCollapse}
                    aria-label={t("تصغير القائمة")}
                >
                    <Icon name="panel" />
                </button>

                <span id="ttl">{title}</span>

                <button
                    type="button"
                    className="ib"
                    id="sbtn"
                    onClick={() => setSearchOpen((v) => !v)}
                    aria-label={t("بحث")}
                >
                    <Icon name="search" />
                </button>

                <div className="gs" id="gsw">
                    <span className="sx">
                        <Icon name="search" />
                    </span>
                    <input
                        className="f"
                        id="gs"
                        type="search"
                        placeholder={t("ابحث عن منتج، طلب، عميل...")}
                        autoComplete="off"
                        aria-label={t("بحث عام")}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>

                <div className="ddw">
                    <button
                        type="button"
                        className="ib"
                        id="qc"
                        onClick={() => toggleMenu("quick")}
                        aria-label={t("إضافة سريعة")}
                    >
                        <Icon name="plus" />
                    </button>
                    {menu === "quick" && (
                        <div className="dd">
                            <div className="dh">{t("إضافة سريعة")}</div>
                            {QUICK_ADD.map((q) => (
                                <Link
                                    key={q.id}
                                    to={href(q.id)}
                                    onClick={close}
                                >
                                    <span
                                        className="ii"
                                        style={
                                            q.color ? tint(q.color) : undefined
                                        }
                                    >
                                        <Icon name={q.icon} />
                                    </span>
                                    {t(q.label)}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div className="ddw">
                    <button
                        type="button"
                        className="ib"
                        id="bl"
                        onClick={() => toggleMenu("bell")}
                        aria-label={t("الإشعارات")}
                    >
                        <Icon name="bell" />
                        {totalNotifs > 0 && (
                            <span className="dot">{totalNotifs}</span>
                        )}
                    </button>
                    {menu === "bell" && (
                        <div className="dd">
                            <div className="dh">{t("الإشعارات")}</div>
                            {visibleNotifs.length ? (
                                visibleNotifs.map((n) => (
                                    <Link
                                        key={n.id}
                                        to={href(n.id)}
                                        onClick={close}
                                    >
                                        <span
                                            className="ii"
                                            style={tint(n.color)}
                                        >
                                            <Icon name={n.icon} />
                                        </span>
                                        <span>
                                            <b>{counts[n.id]}</b> {t(n.label)}
                                        </span>
                                    </Link>
                                ))
                            ) : (
                                <p className="mu" style={{ padding: 12 }}>
                                    {t("لا توجد إشعارات جديدة")}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    className="ib"
                    id="lg"
                    onClick={toggleLang}
                    aria-label={
                        isEn ? "التبديل إلى العربية" : "Switch to English"
                    }
                >
                    {isEn ? "ع" : "EN"}
                </button>

                <button
                    type="button"
                    className="ib"
                    id="th"
                    onClick={toggleTheme}
                    aria-label={t("تبديل الإضاءة")}
                >
                    <Icon name={dark ? "sun" : "moon"} />
                </button>

                <div className="ddw">
                    <button
                        type="button"
                        className="ib"
                        id="pf"
                        onClick={() => toggleMenu("profile")}
                        aria-label={t("الحساب")}
                    >
                        <span
                            className="av"
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: "50%",
                                backgroundColor: "#8A3B12",
                                fontSize: 14,
                            }}
                        >
                            {t(user.name).trim()[0]}
                        </span>
                    </button>
                    {menu === "profile" && (
                        <div className="dd">
                            <div className="dh">
                                <span>
                                    {t(user.name)}
                                    <small>{t(user.role)}</small>
                                </span>
                            </div>
                            <button
                                type="button"
                                className="di"
                                onClick={toggleTheme}
                            >
                                <span className="ii" style={tint("var(--mu)")}>
                                    <Icon name={dark ? "sun" : "moon"} />
                                </span>
                                {t(dark ? "الوضع الفاتح" : "الوضع الداكن")}
                            </button>
                            <Link to={href("settings")} onClick={close}>
                                <span className="ii" style={tint("var(--mu)")}>
                                    <Icon name="gear" />
                                </span>
                                {t("إعدادات المتجر")}
                            </Link>
                            <button
                                type="button"
                                className="di"
                                onClick={onLogout}
                            >
                                <span className="ii" style={tint("var(--bad)")}>
                                    <Icon name="logout" />
                                </span>
                                {t("تسجيل الخروج")}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
