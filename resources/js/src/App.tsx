import { useRef, type ReactNode } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";

import { SettingsProvider } from "./context/SettingsContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { authRoutes } from "./authRoutes";
import GuestOnly from "./components/auth/GuestOnly";
import { OverlayContext } from "./components/auth/overlay";

import StyleScope from "./admin/layout/StyleScope";
import { adminPanelRoutes } from "./admin/adminRoutes";

import SafraApp from "./pages/SafraApp";
import PublicStorePage from "./pages/PublicStorePage";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import StoreLogin from "./pages/store/StoreLogin";
import StoreRegister from "./pages/store/StoreRegister";
import { shopRoutes } from "./shop/pages";
import "./shop/site-header.css";
import type { Portal } from "./types/auth";

/** المسارات اللي بتفتح كدرج فوق الصفحة الحالية */
const SHEET = /^\/(store\/)?(login|register)\/?$/i;

/** المتجر والمنتج والعرض: شريط جانبي فوق الصفحة الحالية */
const STORE = /^\/s\/[^/]+(\/(p|o)\/[^/]+)?\/?$/i;

/** الصفحات اللي بتاخد هيدر الرئيسية نفسه */
const SHARED_HEADER = /^\/(cart|checkout|orders|wishlist)(\/|$)/i;

const portalOf = (pathname: string): Portal =>
    /^\/admin(\/|$)/i.test(pathname)
        ? "admin"
        : /^\/store(\/|$)/i.test(pathname)
          ? "store"
          : "customer";

/** رقم الخطوة الحالية في history */
const step = (): number => window.history.state?.idx ?? 0;

/** الفورم فوق الصفحة، وبـ AuthProvider خاص بيه بس لو بوابته مختلفة */
function AuthSheet({ back, base }: { back: string; base: Portal }) {
    const { pathname } = useLocation();
    const { user, logout } = useAuth();
    const portal = portalOf(pathname);
    const nested = portal !== base;

    const routes: ReactNode = (
        <OverlayContext.Provider
            value={{
                back,
                outer: nested ? { user, logout, portal: base } : null,
            }}
        >
            <Routes>
                <Route
                    path="/login"
                    element={
                        <GuestOnly portal="customer">
                            <Login />
                        </GuestOnly>
                    }
                />
                <Route
                    path="/register"
                    element={
                        <GuestOnly portal="customer">
                            <Register />
                        </GuestOnly>
                    }
                />
                <Route
                    path="/store/login"
                    element={
                        <GuestOnly portal="store">
                            <StoreLogin />
                        </GuestOnly>
                    }
                />
                <Route
                    path="/store/register"
                    element={
                        <GuestOnly portal="store">
                            <StoreRegister />
                        </GuestOnly>
                    }
                />
            </Routes>
        </OverlayContext.Provider>
    );

    return nested ? (
        <AuthProvider key={portal} portal={portal}>
            {routes}
        </AuthProvider>
    ) : (
        <>{routes}</>
    );
}

function Pages() {
    const location = useLocation();
    const navigate = useNavigate();
    const sheet = SHEET.test(location.pathname);
    const drawer = STORE.test(location.pathname);
    const overlay = sheet || drawer;
    // آخر صفحة عادية: بتفضل مفتوحة ورا الشريط من غير ما تتعمل من جديد
    const last = useRef(
        overlay
            ? { ...location, pathname: "/", search: "", hash: "", state: null }
            : location,
    );
    const lastStep = useRef<number | null>(overlay ? null : step());
    if (!overlay) {
        last.current = location;
        lastStep.current = step();
    }
    const page = last.current;
    const portal = portalOf(page.pathname);
    const home = page.pathname === "/";
    const shared = SHARED_HEADER.test(page.pathname);

    /** قفل الشريط كله: يرجع للصفحة اللي وراه */
    const closeDrawer = () => {
        const steps = lastStep.current === null ? 0 : step() - lastStep.current;
        if (steps > 0) navigate(-steps);
        else navigate(page.pathname + page.search, { replace: true });
    };
    const store = <PublicStorePage onClose={closeDrawer} />;

    return (
        // key: مستخدم بوابة ما يظهرش في التانية
        <AuthProvider key={portal} portal={portal}>
            <StyleScope>
                {/* نسخة واحدة: الرئيسية كاملة، وباقي الصفحات الهيدر بس */}
                {(home || shared) && (
                    <div className={home ? undefined : "only-header"}>
                        <SafraApp />
                    </div>
                )}
                <Routes location={page}>
                    <Route path="/" element={null} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    {shopRoutes}
                    {authRoutes}
                    {adminPanelRoutes}
                </Routes>
                {drawer && (
                    <Routes>
                        <Route path="/s/:slug" element={store} />
                        <Route path="/s/:slug/p/:product" element={store} />
                        <Route path="/s/:slug/o/:offer" element={store} />
                    </Routes>
                )}
                {sheet && (
                    <AuthSheet
                        back={page.pathname + page.search}
                        base={portal}
                    />
                )}
            </StyleScope>
        </AuthProvider>
    );
}

export default function App() {
    return (
        <SettingsProvider>
            <Pages />
        </SettingsProvider>
    );
}
