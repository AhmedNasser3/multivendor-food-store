import { Route } from "react-router-dom";
import GuestOnly from "./components/auth/GuestOnly";
import RequirePortal from "./components/auth/RequirePortal";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRegister from "./pages/admin/AdminRegister";
import StoreDashboard from "./pages/store/StoreDashboard";
import StoreLogin from "./pages/store/StoreLogin";
import StoreRegister from "./pages/store/StoreRegister";
import { AUTH_ROUTES } from "./routes.auth";

/**
 * حطها جوه <Routes> في App.tsx:   {authRoutes}
 * صفحات الدخول والتسجيل ملفوفة بـ GuestOnly (مقفولة لو المستخدم مسجّل)،
 * واللوحات ملفوفة بـ RequirePortal (مقفولة لو مش مسجّل).
 */
export const authRoutes = [
    <Route
        key="store-login"
        path={AUTH_ROUTES.storeLogin}
        element={
            <GuestOnly portal="store">
                <StoreLogin />
            </GuestOnly>
        }
    />,
    <Route
        key="store-register"
        path={AUTH_ROUTES.storeRegister}
        element={
            <GuestOnly portal="store">
                <StoreRegister />
            </GuestOnly>
        }
    />,
    <Route
        key="store-dashboard"
        path={AUTH_ROUTES.storeDashboard}
        element={
            <RequirePortal portal="store">
                <StoreDashboard />
            </RequirePortal>
        }
    />,

    <Route
        key="admin-login"
        path={AUTH_ROUTES.adminLogin}
        element={
            <GuestOnly portal="admin">
                <AdminLogin />
            </GuestOnly>
        }
    />,
    <Route
        key="admin-register"
        path={AUTH_ROUTES.adminRegister}
        element={
            <GuestOnly portal="admin">
                <AdminRegister />
            </GuestOnly>
        }
    />,
    <Route
        key="admin-dashboard"
        path={AUTH_ROUTES.adminDashboard}
        element={
            <RequirePortal portal="admin">
                <AdminDashboard />
            </RequirePortal>
        }
    />,
];
