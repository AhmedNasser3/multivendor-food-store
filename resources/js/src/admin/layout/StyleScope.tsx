import { useLayoutEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AUTH_ROUTES } from "../../routes.auth";
import { ADMIN_BASE } from "./adminNav";

// ?inline = الـ CSS بيرجع كنص (من غير ما يتحقن تلقائي)، فنتحكم إحنا في تحميله.
import mainCss from "../../assets/customer.css?inline";
import adminCss from "../../assets/admin.css?inline";

/** لوحة الأدمن = كل مسار تحت /admin ما عدا صفحة دخول الأدمن (دي بتستخدم Main.css). */
export const isAdminPanel = (pathname: string) =>
    (pathname === ADMIN_BASE || pathname.startsWith(ADMIN_BASE + "/")) &&
    pathname !== AUTH_ROUTES.adminLogin;

/** لوحة المتجر بتستخدم نفس ستايل الأدمن. صفحات دخول وتسجيل المتجر لأ. */
const isStorePanel = (pathname: string) =>
    pathname.replace(/\/+$/, "") === AUTH_ROUTES.storeDashboard;

function useInjectedStyle(css: string, id: string, enabled: boolean) {
    // useLayoutEffect: الستايل بيتبدّل قبل ما المتصفح يرسم، فمفيش وميض.
    useLayoutEffect(() => {
        if (!enabled) return;
        const el = document.createElement("style");
        el.id = id;
        el.textContent = css;
        document.head.appendChild(el);
        return () => el.remove();
    }, [css, id, enabled]);
}

/** بيحمّل admin.css على لوحتي الأدمن والمتجر، و Main.css على باقي الصفحات. */
export default function StyleScope({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const panel = isAdminPanel(pathname) || isStorePanel(pathname);

    useInjectedStyle(mainCss, "css-main", !panel);
    useInjectedStyle(adminCss, "css-admin", panel);

    return <>{children}</>;
}
