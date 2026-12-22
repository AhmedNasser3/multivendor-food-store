import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { AUTH_ROUTES } from "../../routes.auth";
import AdminSidebar, { NAV } from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import AdminBottomNav from "./AdminBottomNav";
import { idFromPath } from "./adminNav";
import { AdminLangProvider } from "../../i18n/AdminLang";

const COLLAPSE_KEY = "sfra-admin-collapsed";

/** أرقام تجريبية — اربطها بالـ API بعدين */
const BADGES = { stores: 2, orders: 5, support: 3, reviews: 1 };

/** الـ Provider برا عشان السايد بار والهيدر والصفحات كلها تستخدم اللغة. */
export default function AdminLayout() {
    return (
        <AdminLangProvider>
            <AdminShell />
        </AdminLangProvider>
    );
}

function AdminShell() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const [drawer, setDrawer] = useState(false);
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(COLLAPSE_KEY) === "1";
        } catch {
            return false;
        }
    });

    const active = idFromPath(pathname);
    const title =
        NAV.flatMap((g) => g.items).find((i) => i.id === active)?.label ?? "";

    // قفل الدروار عند التنقل أو Esc
    useEffect(() => setDrawer(false), [pathname]);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) =>
            e.key === "Escape" && setDrawer(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);

    const toggleCollapse = () =>
        setCollapsed((c) => {
            try {
                localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
            } catch {
                /* ignore */
            }
            return !c;
        });

    const signOut = async () => {
        await logout("admin");
        navigate(AUTH_ROUTES.adminLogin, { replace: true });
    };

    return (
        <>
            <div
                className={`app ${collapsed ? "col" : ""} ${drawer ? "dr" : ""}`}
                id="app"
            >
                <AdminSidebar
                    active={active}
                    badges={BADGES}
                    openStores={{ open: 5, total: 6 }}
                    onNavigate={() => setDrawer(false)}
                />
                <div className="ov" id="ov" onClick={() => setDrawer(false)} />
                <div className="mw">
                    <AdminHeader
                        title={title}
                        counts={BADGES}
                        user={{
                            name: user?.name ?? "مدير المنصة",
                            role: "مالك المنصة",
                        }}
                        onToggleDrawer={() => setDrawer((d) => !d)}
                        onToggleCollapse={toggleCollapse}
                        onLogout={signOut}
                    />
                    <main className="pg" id="main">
                        <Outlet />
                    </main>
                </div>
            </div>
            <AdminBottomNav badges={BADGES} onMore={() => setDrawer(true)} />
        </>
    );
}
