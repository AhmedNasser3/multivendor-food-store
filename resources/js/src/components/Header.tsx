import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Icon, Sprite } from "./Icon";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { ROUTES } from "../routes";
import { AUTH_ROUTES } from "../routes.auth";
import { useCounts } from "../shop/api";
import type { Portal } from "../types/auth";

interface HeaderProps {
    showSearch?: boolean;
    showCart?: boolean;
    cartCount?: number;
    portal?: Portal;
}

const LOGIN: Record<Portal, string> = {
    customer: ROUTES.login,
    store: AUTH_ROUTES.storeLogin,
    admin: AUTH_ROUTES.adminLogin,
};

const PATHS = {
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
    store: "M3 9l2-5h14l2 5ZM5 9v11h14V9M10 20v-6h4v6",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z",
    globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19",
    moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z",
    login: "M14 4h5v16h-5M3 12h11M10 8l4 4-4 4",
    logout: "M10 4H5v16h5M9 12h11M16 8l4 4-4 4",
    heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11Z",
    orders: "M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6",
};

const Svg = ({ d }: { d: string }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={d} />
    </svg>
);

export default function Header({ showSearch = true, showCart = true, cartCount = 0, portal = "customer" }: HeaderProps) {
    const { t, lang, theme, toggleLang, toggleTheme, busy } = useSettings();
    const { user, loading, logout } = useAuth();
    const { pathname } = useLocation();
    const counts = useCounts(user?.email ?? user?.name);
    const [open, setOpen] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [error, setError] = useState(false);

    const tx = (ar: string, en: string) => (lang === "ar" ? ar : en);
    const themeLabel = theme === "dark" ? t("toLight") : t("toDark");
    const close = () => setOpen(false);
    const cart = cartCount || counts.cart;
    const initial = user?.name?.charAt(0).toUpperCase();

    useEffect(() => setOpen(false), [pathname]);
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    const onLogout = async () => {
        setLeaving(true);
        setError(false);
        try {
            await logout(portal);
            close();
        } catch {
            setError(true);
        } finally {
            setLeaving(false);
        }
    };

    const item = (to: string, icon: string, label: string, count = 0) => (
        <Link className="pm-it" to={to} onClick={close}>
            <i className="pm-ic"><Svg d={icon} /></i>
            <span>{label}</span>
            {count > 0 && <small>{count}</small>}
        </Link>
    );

    return (
        <>
            <Sprite />
            <header className="top">
                <div className="w row">
                    <Link className="logo" to={ROUTES.home}><i><Icon n="utensils" /></i>{t("brand")}</Link>

                    {showSearch ? (
                        <label className="sb">
                            <Icon n="search" />
                            <input type="search" placeholder={t("searchPh")} autoComplete="off" />
                        </label>
                    ) : (
                        <span style={{ flex: 1 }} />
                    )}

                    <button className="ib lg hide-sm" type="button" onClick={toggleLang} disabled={busy} aria-label={t("switchLang")} title={t("switchLang")}>
                        {lang === "ar" ? "EN" : "ع"}
                    </button>
                    <button className="ib hide-sm" type="button" onClick={toggleTheme} disabled={busy} aria-label={themeLabel} title={themeLabel}>
                        <Icon n={theme === "dark" ? "sun" : "moon"} />
                    </button>

                    {portal === "customer" && (
                        <Link className="ib" to="/wishlist" aria-label={tx("المفضلة", "Wishlist")} title={tx("المفضلة", "Wishlist")}>
                            <svg className="i" viewBox="0 0 24 24" aria-hidden="true" style={{ fill: "none", stroke: "currentColor", strokeWidth: 2 }}><path d={PATHS.heart} /></svg>
                            {counts.wishlist > 0 && <b>{counts.wishlist}</b>}
                        </Link>
                    )}
                    {showCart && (
                        <Link className="ib" to={ROUTES.cart} aria-label={t("cart")}>
                            <Icon n="cart" />
                            {cart > 0 && <b>{cart}</b>}
                        </Link>
                    )}

                    <div className="pm">
                        <button className="pm-btn" type="button" onClick={() => setOpen((v) => !v)} disabled={loading} aria-expanded={open} aria-label={tx("حسابي", "My account")}>
                            <span className="pm-av">
                                {user ? initial : (
                                    <span className="pm-ic" style={{ background: "none", color: "#fff" }}><Svg d={PATHS.user} /></span>
                                )}
                            </span>
                            <span className="pm-nm">{user ? user.name : tx("حسابي", "Account")}</span>
                            <svg className="pm-cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                        </button>

                        {open && (
                            <>
                                <div className="pm-bd" onClick={close} />
                                <div className="pm-menu">
                                    <div className="pm-hd">
                                        <span className="pm-av lg">{user ? initial : "؟"}</span>
                                        <div>
                                            <b>{user ? user.name : tx("أهلاً بيك", "Welcome")}</b>
                                            <small>{user ? user.email : tx("سجّل دخولك للمتابعة", "Sign in to continue")}</small>
                                            {user?.is_admin && <em>{tx("أدمن", "Admin")}</em>}
                                        </div>
                                    </div>
                                    <div className="pm-ls">
                                        {!user && item(LOGIN[portal], PATHS.login, tx("تسجيل الدخول", "Sign in"))}
                                        {user && item("/orders", PATHS.orders, tx("طلباتي", "My orders"))}
                                        {user && item(ROUTES.cart, PATHS.orders, tx("السلة", "Cart"), cart)}
                                        {user && item("/wishlist", PATHS.heart, tx("المفضلة", "Wishlist"), counts.wishlist)}
                                        {user && user.stores.length > 0 && item(AUTH_ROUTES.storeDashboard, PATHS.store, tx("لوحة المتجر", "Store dashboard"))}
                                        {user?.is_admin && item(AUTH_ROUTES.adminDashboard, PATHS.shield, tx("لوحة الإدارة", "Admin dashboard"))}

                                        <div className="pm-sm">
                                            <div className="pm-sep" />
                                            <button className="pm-it" type="button" onClick={toggleLang} disabled={busy}>
                                                <i className="pm-ic"><Svg d={PATHS.globe} /></i>
                                                <span>{t("switchLang")}</span>
                                                <small>{lang === "ar" ? "EN" : "ع"}</small>
                                            </button>
                                            <button className="pm-it" type="button" onClick={toggleTheme} disabled={busy}>
                                                <i className="pm-ic"><Svg d={theme === "dark" ? PATHS.sun : PATHS.moon} /></i>
                                                <span>{themeLabel}</span>
                                            </button>
                                        </div>

                                        {user && (
                                            <>
                                                <div className="pm-sep" />
                                                <button className="pm-it pm-out" type="button" onClick={onLogout} disabled={leaving}>
                                                    <i className="pm-ic"><Svg d={PATHS.logout} /></i>
                                                    <span>{leaving ? tx("جاري الخروج...", "Signing out...") : tx("تسجيل الخروج", "Sign out")}</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {error && (
                <div className="toast" role="alert" onAnimationEnd={() => setError(false)}>
                    {tx("تعذر تسجيل الخروج، حاول تاني", "Sign out failed, try again")}
                </div>
            )}
        </>
    );
}
