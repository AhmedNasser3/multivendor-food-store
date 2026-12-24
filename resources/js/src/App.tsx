import type { ReactNode } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import { SettingsProvider } from "./context/SettingsContext";
import { AuthProvider } from "./context/AuthContext";
import { authRoutes } from "./authRoutes";
import GuestOnly from "./components/auth/GuestOnly";

import StyleScope from "./admin/layout/StyleScope";
import { adminPanelRoutes } from "./admin/adminRoutes";

import SafraApp from "./pages/SafraApp";
import PublicStorePage from "./pages/PublicStorePage";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import { shopRoutes } from "./shop/pages";
import type { Portal } from "./types/auth";

/** بيحدد البوابة من المسار ويمررها لـ AuthProvider */
function PortalAuthProvider({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();

    const portal: Portal = /^\/admin(\/|$)/i.test(pathname)
        ? "admin"
        : /^\/store(\/|$)/i.test(pathname)
          ? "store"
          : "customer";

    // key: لما البوابة تتغير نبدأ من جديد، عشان مستخدم بوابة ما يظهرش في التانية
    return (
        <AuthProvider key={portal} portal={portal}>
            {children}
        </AuthProvider>
    );
}

export default function App() {
    return (
        <SettingsProvider>
            <PortalAuthProvider>
                {/* Main.css على كل الصفحات ما عدا لوحة الأدمن، و admin.css على لوحة الأدمن بس */}
                <StyleScope>
                    <Routes>
                        <Route path="/" element={<SafraApp />} />
                        <Route path="/dashboard" element={<Dashboard />} />

                        {/* صفحة المتجر للعميل، ورابط لكل منتج وعرض */}
                        <Route path="/s/:slug" element={<PublicStorePage />} />
                        <Route
                            path="/s/:slug/p/:product"
                            element={<PublicStorePage />}
                        />
                        <Route
                            path="/s/:slug/o/:offer"
                            element={<PublicStorePage />}
                        />

                        {/* السلة، إتمام الطلب، طلباتي، المفضلة */}
                        {shopRoutes}

                        {/* دخول وتسجيل العميل: مقفولين لو مسجّل دخول */}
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

                        {/* المتجر والأدمن (دخول / تسجيل) */}
                        {authRoutes}

                        {/* لوحة الأدمن (سايد بار + هيدر + صفحات) */}
                        {adminPanelRoutes}
                    </Routes>
                </StyleScope>
            </PortalAuthProvider>
        </SettingsProvider>
    );
}
