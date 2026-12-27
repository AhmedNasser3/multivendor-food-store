import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    ChevronDown,
    Heart,
    LogIn,
    Menu,
    Moon,
    Search,
    ShoppingBag,
    Store,
    Sun,
} from "lucide-react";
import { Sprite } from "./Icon";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { ROUTES } from "../routes";
import { AUTH_ROUTES } from "../routes.auth";
import { useCounts } from "../shop/api";
import { useCart } from "../shop/cartStore";
import "../shop/ui.css";
import type { Portal } from "../types/auth";

interface Props {
    showSearch?: boolean;
    showCart?: boolean;
    /** متساب عشان الصفحات القديمة: العدد الحقيقي بييجي من السلة نفسها */
    cartCount?: number;
    portal?: Portal;
    query?: string;
    onQuery?: (v: string) => void;
    onMenu?: () => void;
}
const LOGIN: Record<Portal, string> = {
    customer: ROUTES.login,
    store: AUTH_ROUTES.storeLogin,
    admin: AUTH_ROUTES.adminLogin,
};

export default function Header({
    showSearch = true,
    showCart = true,
    portal = "customer",
    query,
    onQuery,
    onMenu,
}: Props) {
    const { t, tx, lang, theme, toggleLang, toggleTheme, busy } = useSettings();
    const { user, logout, loading } = useAuth();
    const [searchOpen, setSearchOpen] = useState(
        () => !window.matchMedia("(max-width: 900px)").matches,
    );
    const { pathname } = useLocation();
    const counts = useCounts(user?.email ?? user?.name);
    const { count: cart } = useCart(portal === "customer");
    const [open, setOpen] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => setOpen(false), [pathname]);
    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
    }, [theme]);

    const onLogout = async () => {
        try {
            await logout(portal);
            setOpen(false);
        } catch {
            setError(true);
        }
    };

    return (
        <>
            <Sprite />
            <header className={searchOpen ? "" : "nos"}>
                <div className="bar">
                    {onMenu && (
                        <button
                            type="button"
                            className="ib mob"
                            onClick={onMenu}
                            aria-label={tx({ ar: "القائمة", en: "Menu" })}
                        >
                            <Menu />
                        </button>
                    )}
                    <Link
                        className="logo"
                        to={ROUTES.home}
                        style={{ textDecoration: "none" }}
                    >
                        {t("brand")}
                    </Link>
                    {showSearch ? (
                        <label className="search">
                            <Search />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => onQuery?.(e.target.value)}
                                placeholder={t("searchPh")}
                            />
                        </label>
                    ) : (
                        <span style={{ flex: 1 }} />
                    )}
                    {showSearch && (
                        <button
                            type="button"
                            className="ib mob"
                            onClick={() => setSearchOpen(!searchOpen)}
                            aria-expanded={searchOpen}
                            aria-label={tx({ ar: "البحث", en: "Search" })}
                        >
                            <Search />
                        </button>
                    )}
                    <button
                        type="button"
                        className="ib en"
                        onClick={toggleLang}
                        disabled={busy}
                        aria-label={t("switchLang")}
                    >
                        {lang === "ar" ? "EN" : "ع"}
                    </button>
                    <button
                        type="button"
                        id="theme"
                        className="ib"
                        onClick={toggleTheme}
                        disabled={busy}
                        aria-label={
                            theme === "dark" ? t("toLight") : t("toDark")
                        }
                    >
                        {theme === "dark" ? <Sun /> : <Moon />}
                    </button>
                    {portal === "customer" && (
                        <Link
                            className="ib"
                            to="/wishlist"
                            aria-label={t("favorite")}
                        >
                            <Heart />
                            {counts.wishlist > 0 && (
                                <span className="badge en">
                                    {counts.wishlist}
                                </span>
                            )}
                        </Link>
                    )}
                    {showCart && (
                        <Link
                            className="ib"
                            to={ROUTES.cart}
                            aria-label={t("cart")}
                        >
                            <ShoppingBag />
                            {cart > 0 && (
                                <span className="badge en">{cart}</span>
                            )}
                        </Link>
                    )}
                    {loading ? (
                        <span className="ui-skel ui-dot" />
                    ) : !user ? (
                        <>
                            <Link className="ib" id="login" to={LOGIN[portal]}>
                                <LogIn />
                                <span>{t("loginTitle")}</span>
                            </Link>
                            <Link
                                className="btn reg"
                                to={AUTH_ROUTES.storeRegister}
                            >
                                <Store />
                                <span>
                                    {tx({
                                        ar: "سجّل متجرك",
                                        en: "Add your store",
                                    })}
                                </span>
                            </Link>
                        </>
                    ) : (
                        <div id="user" className={`drop ${open ? "open" : ""}`}>
                            <button
                                type="button"
                                className="ib"
                                onClick={() => setOpen(!open)}
                                aria-expanded={open}
                            >
                                <span className="ic en">
                                    {user.name?.charAt(0).toUpperCase()}
                                </span>
                                {user.name}
                                <ChevronDown />
                            </button>
                            <div className="menu">
                                <Link to={ROUTES.me}>
                                    {tx({ ar: "حسابي", en: "My account" })}
                                </Link>
                                <Link to={ROUTES.orders}>{t("navOrders")}</Link>
                                <Link to="/wishlist">{t("favorite")}</Link>
                                {user.stores.length > 0 && (
                                    <Link to={AUTH_ROUTES.storeDashboard}>
                                        {tx({
                                            ar: "لوحة المتجر",
                                            en: "Store dashboard",
                                        })}
                                    </Link>
                                )}
                                {user.is_admin && (
                                    <Link to={AUTH_ROUTES.adminDashboard}>
                                        {tx({
                                            ar: "لوحة الإدارة",
                                            en: "Admin dashboard",
                                        })}
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={onLogout}
                                    style={{ padding: 11, textAlign: "start" }}
                                >
                                    {tx({ ar: "تسجيل الخروج", en: "Sign out" })}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </header>
            {error && (
                <div
                    id="toast"
                    role="alert"
                    style={{ display: "block" }}
                    onClick={() => setError(false)}
                >
                    {tx({
                        ar: "تعذر تسجيل الخروج، حاول تاني",
                        en: "Sign out failed, try again",
                    })}
                </div>
            )}
        </>
    );
}
